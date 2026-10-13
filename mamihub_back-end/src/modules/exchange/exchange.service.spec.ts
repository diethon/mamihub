import { assertExchangeTransition, ExchangeService } from './exchange.service.js';
import type { PrismaService } from '../../database/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
describe('exchange transitions', () => {
  it('allows owner acceptance and completion and requester cancellation', () => {
    expect(() => assertExchangeTransition('PENDING', 'ACCEPTED', 'owner', 'requester', 'owner')).not.toThrow();
    expect(() => assertExchangeTransition('ACCEPTED', 'COMPLETED', 'owner', 'requester', 'owner')).not.toThrow();
    expect(() => assertExchangeTransition('PENDING', 'CANCELLED', 'requester', 'requester', 'owner')).not.toThrow();
  });
  it('rejects unauthorized transitions and final-state changes', () => {
    expect(() => assertExchangeTransition('PENDING', 'ACCEPTED', 'requester', 'requester', 'owner')).toThrow();
    expect(() => assertExchangeTransition('PENDING', 'CANCELLED', 'owner', 'requester', 'owner')).toThrow();
    expect(() => assertExchangeTransition('PENDING', 'COMPLETED', 'owner', 'requester', 'owner')).toThrow();
    expect(() => assertExchangeTransition('COMPLETED', 'ACCEPTED', 'owner', 'requester', 'owner')).toThrow();
  });
});

describe('ExchangeService transaction guards', () => {
  function fixture(type = 'FREE_EXCHANGE', status = 'PENDING') {
    const row = { id: 'request', productId: 'product', requesterId: 'requester', status,
      product: { id: 'product', sellerId: 'owner', listingType: type, status: 'ACTIVE', stock: 3, deletedAt: null, seller: { suspendedAt: null }, category: { hidden: false } }, requester: { suspendedAt: null } };
    const tx = { exchangeRequest: { findUnique: vi.fn().mockResolvedValue(row), count: vi.fn().mockResolvedValue(0), updateMany: vi.fn().mockResolvedValue({ count: 1 }), findUniqueOrThrow: vi.fn().mockResolvedValue({ id: 'request' }) },
      listing: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) } };
    const db = { $transaction: vi.fn(async (operation: (value: typeof tx) => Promise<unknown>) => operation(tx)) };
    return { row, tx, db, service: new ExchangeService(db as unknown as PrismaService) };
  }
  it.each(['PENDING', 'ACCEPTED'])('refuses SALE %s without a request or stock write', async status => {
    const f = fixture('SALE', status);
    await expect(f.service.transition('owner', 'request', status === 'PENDING' ? 'ACCEPTED' : 'COMPLETED')).rejects.toMatchObject({ status: 409 });
    expect(f.tx.listing.updateMany).not.toHaveBeenCalled(); expect(f.tx.exchangeRequest.updateMany).not.toHaveBeenCalled();
  });
  it('uses free-type/stock CAS before committing completion', async () => {
    const f = fixture('FREE_EXCHANGE', 'ACCEPTED'); await f.service.transition('owner', 'request', 'COMPLETED');
    expect(f.tx.listing.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ id: 'product', listingType: 'FREE_EXCHANGE', stock: 3, status: 'ACTIVE', deletedAt: null }), data: { status: 'SOLD', stock: 0 } }));
    expect(f.db.$transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: 'Serializable' });
  });
  it('fails closed when listing CAS loses, before request mutation', async () => {
    const f = fixture(); f.tx.listing.updateMany.mockResolvedValue({ count: 0 });
    await expect(f.service.transition('owner', 'request', 'ACCEPTED')).rejects.toMatchObject({ status: 409 });
    expect(f.tx.exchangeRequest.updateMany).not.toHaveBeenCalled();
  });
  it.each(['P2002', 'P2034', 'P2025'])('maps %s to safe conflict without replaying a mutation', async code => {
    const f = fixture(); f.tx.listing.updateMany.mockRejectedValue(new Prisma.PrismaClientKnownRequestError('private database details', { code, clientVersion: 'test' }));
    await expect(f.service.transition('owner', 'request', 'ACCEPTED')).rejects.toThrow('Exchange changed; reload before retrying');
    expect(f.db.$transaction).toHaveBeenCalledTimes(1);
  });
});
