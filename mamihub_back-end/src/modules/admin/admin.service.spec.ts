import { AdminService, adminDateRange } from './admin.service.js';
import type { PrismaService } from '../../database/prisma.service.js';

function fixture() {
  const db = {
    user: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0), findUnique: vi.fn(), update: vi.fn() },
    listing: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0), findFirst: vi.fn(), groupBy: vi.fn().mockResolvedValue([]), update: vi.fn() },
    report: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0), updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    order: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0), findUnique: vi.fn() },
    coupon: { findMany: vi.fn().mockResolvedValue([]) },
    session: { updateMany: vi.fn() },
    adminAuditLog: { create: vi.fn().mockResolvedValue({}) },
    exchangeRequest: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    $transaction: vi.fn(),
  };
  db.$transaction.mockImplementation((operation: Promise<unknown>[] | ((tx: typeof db) => unknown)) => Array.isArray(operation) ? Promise.all(operation) : operation(db));
  return { db, service: new AdminService(db as unknown as PrismaService) };
}
describe('admin portal data and business rules', () => {
  it('filters dates inclusively and rejects invalid/reversed dates', () => {
    expect(adminDateRange({ from: '2026-10-01', to: '2026-10-07' })).toEqual({ gte: new Date('2026-10-01T00:00:00Z'), lte: new Date('2026-10-07T23:59:59.999Z') });
    expect(() => adminDateRange({ from: 'bad' })).toThrow();
    expect(() => adminDateRange({ from: '2026-10-08', to: '2026-10-07' })).toThrow();
  });
  it('applies listing filters before pagination and includes seller/category data', async () => {
    const { service, db } = fixture();
    await service.listings({ page: 2, limit: 20, search: 'Spectra', status: 'PENDING', categoryId: 'pumps', sellerId: 'seller', listingType: 'SALE' });
    expect(db.listing.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 20, take: 20, where: expect.objectContaining({ deletedAt: null, status: 'PENDING', categoryId: 'pumps', sellerId: 'seller', listingType: 'SALE', name: { contains: 'Spectra', mode: 'insensitive' } }), include: { images: true, seller: true, category: true } }));
  });
  it('applies user role, account status and registration filters server-side', async () => {
    const { service, db } = fixture();
    await service.users({ page: 1, limit: 20, role: 'USER', accountStatus: 'SUSPENDED', search: 'test', from: '2026-10-01' });
    expect(db.user.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ role: 'USER', suspendedAt: { not: null }, joinedAt: { gte: new Date('2026-10-01') }, OR: expect.any(Array) }) }));
  });
  it('never returns account secrets in detail responses', async () => {
    const { service, db } = fixture();
    db.user.findUnique.mockResolvedValue({ id: 'u', name: 'User', email: 'u@example.test', role: 'USER', avatar: null, location: null, joinedAt: new Date(), passwordHash: 'secret', googleId: 'private', _count: { listings: 2, orders: 3, receivedReports: 1 } });
    const result = await service.user('u');
    expect(result).toMatchObject({ listingCount: 2, orderCount: 3, reportCount: 1 });
    expect(result).not.toHaveProperty('passwordHash'); expect(result).not.toHaveProperty('googleId');
  });
  it('protects current admin and other admins from suspension', async () => {
    const { service, db } = fixture();
    await expect(service.suspend('self', 'self', true)).rejects.toThrow('own admin');
    expect(db.$transaction).not.toHaveBeenCalled();
    db.user.findUnique.mockResolvedValue({ role: 'ADMIN' });
    await expect(service.suspend('self', 'another', true)).rejects.toThrow('Admin account');
    expect(db.user.update).not.toHaveBeenCalled();
  });
  it('revokes active sessions when locking a user', async () => {
    const { service, db } = fixture(); db.user.findUnique.mockResolvedValue({ role: 'USER', name: 'Test' });
    expect(await service.suspend('admin', 'target', true)).toEqual({ id: 'target', suspended: true });
    expect(db.session.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 'target' } }));
  });
  it('moves open reports to processing/resolved and prevents changes to closed reports', async () => {
    const { service, db } = fixture();
    await service.reviewReport('r', 'PROCESSING');
    expect(db.report.updateMany).toHaveBeenCalledWith({ where: { id: 'r', status: { in: ['PENDING', 'PROCESSING'] } }, data: { status: 'PROCESSING' } });
    db.report.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.reviewReport('r', 'REVIEWED')).rejects.toThrow();
  });
  it('fills chart zero days from real records without invented activity', async () => {
    const { service } = fixture(); const result = await service.dashboard(7);
    expect(result.listingTimeline).toHaveLength(7);
    expect(result.listingTimeline.every(item => item.count === 0)).toBe(true);
    expect(result.activities).toEqual([]);
  });
  it('requires rejection reason and rejects approval of a non-pending listing', async () => {
    const { service, db } = fixture();
    await expect(service.moderate('p', { status: 'REJECTED', reason: ' ' })).rejects.toThrow();
    db.listing.findFirst.mockResolvedValue({ status: 'HIDDEN', stock: 1, category: { hidden: false }, seller: { suspendedAt: null }, images: [{}] });
    await expect(service.moderate('p', { status: 'ACTIVE' })).rejects.toThrow();
    expect(db.listing.update).not.toHaveBeenCalled();
  });
  it('hides an already approved listing without changing exchange commitments', async () => {
    const { service, db } = fixture();
    const product = { id: 'p', status: 'ACTIVE', createdAt: new Date(), images: [] };
    db.listing.findFirst.mockResolvedValue(product);
    db.listing.update.mockResolvedValue({ ...product, status: 'HIDDEN' });
    expect(await service.moderate('p', { status: 'HIDDEN' })).toMatchObject({ id: 'p', status: 'HIDDEN' });
    expect(db.exchangeRequest.updateMany).not.toHaveBeenCalled();
  });
});
