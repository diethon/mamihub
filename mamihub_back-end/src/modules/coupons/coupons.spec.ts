import { CouponsService, couponStatus, couponDiscount, serializable } from './coupons.service.js';
import type { Coupon, Prisma } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../database/prisma.service.js';
const coupon: Coupon = { id: 'c', code: 'MAMI20', name: 'Ưu đãi', sourceType: 'PLATFORM', discountType: 'PERCENTAGE', discountValue: 20, maxDiscountAmount: 100000, minOrderAmount: 300000, usageLimit: 100, usageLimitPerUser: 1, usedCount: 0, targetType: 'ALL_USERS', status: 'ACTIVE', startAt: new Date('2026-10-01'), endAt: new Date('2026-11-01'), createdAt: new Date(), updatedAt: new Date() };
function fixture(value = coupon) {
  const db = { coupon: { findUnique: vi.fn().mockResolvedValue(value), findMany: vi.fn().mockResolvedValue([value]), count: vi.fn().mockResolvedValue(1), create: vi.fn().mockResolvedValue(value), update: vi.fn().mockResolvedValue(value) }, couponRedemption: { count: vi.fn().mockResolvedValue(0) }, order: { count: vi.fn().mockResolvedValue(0) }, user: { findUnique: vi.fn().mockResolvedValue({ name: 'Admin' }) }, adminAuditLog: { create: vi.fn() }, $transaction: vi.fn() };
  db.$transaction.mockImplementation((fn: Promise<unknown>[] | ((tx: typeof db) => unknown)) => Array.isArray(fn) ? Promise.all(fn) : fn(db));
  return { db, service: new CouponsService(db as unknown as PrismaService), tx: db as unknown as Prisma.TransactionClient };
}
describe('platform coupon policy, quotas and immutable order pricing', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-10-07')); });
  afterEach(() => vi.useRealTimers());
  it.each([['ACTIVE', 'ACTIVE'], ['DRAFT', 'DRAFT'], ['DISABLED', 'DISABLED']] as const)('preserves configured %s status', (status, expected) => expect(couponStatus({ ...coupon, status })).toBe(expected));
  it('derives scheduled/expired from server clock without a job', () => {
    expect(couponStatus({ ...coupon, startAt: new Date('2026-10-08') })).toBe('SCHEDULED');
    expect(couponStatus({ ...coupon, endAt: new Date('2026-10-07') })).toBe('EXPIRED');
  });
  it('calculates percentage caps, fixed discount, integer rounding and prevents negative totals', () => {
    expect(couponDiscount(coupon, 300000)).toBe(60000);
    expect(couponDiscount(coupon, 1000000)).toBe(100000);
    expect(couponDiscount({ ...coupon, discountType: 'FIXED_AMOUNT', discountValue: 500000, maxDiscountAmount: null }, 300000)).toBe(300000);
    expect(couponDiscount({ ...coupon, discountValue: 1 }, 301)).toBe(3);
  });
  it.each([['expired', { endAt: new Date('2026-10-01') }], ['disabled', { status: 'DISABLED' }], ['seller', { sourceType: 'SELLER' }], ['quota', { usedCount: 100 }]] as const)('rejects %s coupon during checkout', async (_name, change) => {
    const { service, tx } = fixture({ ...coupon, ...change }); await expect(service.eligible(tx, 'buyer', 'mami20', 500000)).rejects.toThrow();
  });
  it('rejects insufficient order amount and per-user usage limit', async () => {
    const { service, db, tx } = fixture(); await expect(service.eligible(tx, 'buyer', 'MAMI20', 100000)).rejects.toThrow('tối thiểu');
    db.couponRedemption.count.mockResolvedValue(1); await expect(service.eligible(tx, 'buyer', 'MAMI20', 500000)).rejects.toThrow('hết lượt');
  });
  it('does not consume usage when integer rounding creates no discount', async () => {
    const { service, tx } = fixture({ ...coupon, discountValue: 1, minOrderAmount: 0 });
    await expect(service.eligible(tx, 'buyer', 'MAMI20', 1)).rejects.toThrow('không tạo giá trị giảm');
  });
  it('restricts NEW_USERS to buyers without non-cancelled orders', async () => {
    const { service, db, tx } = fixture({ ...coupon, targetType: 'NEW_USERS' });
    await expect(service.eligible(tx, 'buyer', 'MAMI20', 500000)).resolves.toMatchObject({ discountAmount: 100000 });
    db.order.count.mockResolvedValue(1); await expect(service.eligible(tx, 'buyer', 'MAMI20', 500000)).rejects.toThrow('chưa có đơn');
    expect(db.order.count).toHaveBeenCalledWith({ where: { userId: 'buyer', status: { not: 'CANCELLED' } } });
  });
  it('protects financial terms and eligibility once redeemed, but allows safe metadata', async () => {
    const { service, db } = fixture({ ...coupon, usedCount: 1 });
    for (const change of [{ discountValue: 99 }, { minOrderAmount: 1 }, { code: 'CHANGED' }, { targetType: 'NEW_USERS' as const }, { usageLimit: 200 }]) await expect(service.update('actor', 'c', change)).rejects.toThrow('chỉ được sửa');
    expect(db.coupon.update).not.toHaveBeenCalled();
    await service.update('actor', 'c', { name: 'Tên mới', status: 'DISABLED' });
    expect(db.adminAuditLog.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ action: 'DISABLE_COUPON', actorId: 'actor' }) }));
  });
  it('rejects bad dates/percentages and null required update values', async () => {
    const { service } = fixture();
    expect(() => service.validate({ ...coupon, discountValue: 101 })).toThrow();
    expect(() => service.validate({ ...coupon, maxDiscountAmount: null })).toThrow();
    expect(() => service.validate({ ...coupon, endAt: coupon.startAt })).toThrow();
    await expect(service.update('actor', 'c', { discountValue: null } as unknown as Parameters<typeof service.update>[2])).rejects.toThrow('bắt buộc');
  });
  it('filters effective status and intervals before pagination', async () => {
    const { service, db } = fixture(); await service.list({ page: 2, limit: 20, status: 'SCHEDULED', search: 'mami', from: '2026-10-01' });
    expect(db.coupon.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 20, where: expect.objectContaining({ status: 'ACTIVE', startAt: { gt: expect.any(Date) }, sourceType: 'PLATFORM', OR: expect.any(Array) }) }));
  });
  it('retries serialization conflicts and never swallows ordinary failures', async () => {
    const db = { $transaction: vi.fn().mockRejectedValueOnce({ code: 'P2034' }).mockResolvedValueOnce('ok') };
    expect(await serializable(db as unknown as PrismaService, async () => 'value')).toBe('ok');
    expect(db.$transaction).toHaveBeenCalledTimes(2);
    db.$transaction.mockRejectedValue(new Error('failure')); await expect(serializable(db as unknown as PrismaService, async () => 'value')).rejects.toThrow('failure');
  });
});
