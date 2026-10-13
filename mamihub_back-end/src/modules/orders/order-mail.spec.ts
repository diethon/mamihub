import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import type { PrismaService } from '../../database/prisma.service.js';
import type { MailService } from '../mail/mail.service.js';
import type { CartService } from '../cart/cart.service.js';
import { OrdersService } from './orders.service.js';
import { OrderMailService } from './order-mail.service.js';

describe('committed order notifications (mock DB and mail)', () => {
  afterEach(() => vi.restoreAllMocks());
  const items = [{ sellerId: 'seller-a', productName: 'Xe đẩy', quantity: 1, unitPrice: 200000, status: 'PROCESSING', inspection: null, productId: 'a' },
    { sellerId: 'seller-b', productName: 'Ghế ăn', quantity: 2, unitPrice: 50000, status: 'PROCESSING', inspection: null, productId: 'b' }];
  function fixture() {
    const order = { id: 'order', createdAt: new Date('2026-10-08T08:00:00Z'), user: { name: 'Người mua', email: 'buyer@example.test' }, paymentMethod: 'COD', items,
      subtotal: 300000, shipping: 30000, discountAmount: 30000, total: 300000 };
    const db = { order: { findUnique: vi.fn().mockResolvedValue(order) }, user: { findMany: vi.fn().mockResolvedValue([
      { id: 'seller-a', name: 'Mẹ A', email: 'a@example.test' }, { id: 'seller-b', name: 'Mẹ B', email: 'b@example.test' },
    ]) } };
    const mail = { sendOrderConfirmation: vi.fn().mockResolvedValue(undefined), sendSellerOrderNotification: vi.fn().mockResolvedValue(undefined) };
    const service = new OrderMailService(db as unknown as PrismaService, mail as unknown as MailService, new ConfigService({ FRONTEND_URL: 'https://mamihub.example' }));
    return { db, mail, service };
  }
  it('sends one buyer confirmation and one scoped notification per seller from database identities', async () => {
    const f = fixture(); await f.service.orderCreated('order');
    expect(f.mail.sendOrderConfirmation).toHaveBeenCalledExactlyOnceWith('buyer@example.test', expect.objectContaining({ total: 300000, items, url: 'https://mamihub.example/orders/order' }));
    expect(f.mail.sendSellerOrderNotification).toHaveBeenCalledTimes(2);
    expect(f.mail.sendSellerOrderNotification).toHaveBeenCalledWith('a@example.test', expect.objectContaining({ items: [items[0]], subtotal: 200000, shipping: 15000, discountAmount: 20000, total: 195000, url: 'https://mamihub.example/profile?tab=orders' }));
    expect(f.mail.sendSellerOrderNotification).toHaveBeenCalledWith('b@example.test', expect.objectContaining({ items: [items[1]], subtotal: 100000, shipping: 15000, discountAmount: 10000, total: 105000 }));
  });
  it('continues other deliveries after SMTP failure without logging recipients or raw errors', async () => {
    const warning = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    const f = fixture(); f.mail.sendOrderConfirmation.mockRejectedValue(new Error('password, private buyer@example.test'));
    await expect(f.service.orderCreated('order')).resolves.toBeUndefined();
    expect(f.mail.sendSellerOrderNotification).toHaveBeenCalledTimes(2);
    expect(warning).toHaveBeenCalledWith({ event: 'order_email_failed', role: 'BUYER' });
    expect(JSON.stringify(warning.mock.calls)).not.toMatch(/password|example.test/);
  });
  it('does not send for missing orders or leak another seller group when a recipient is missing', async () => {
    const f = fixture(); f.db.order.findUnique.mockResolvedValueOnce(null);
    await f.service.orderCreated('missing'); expect(f.mail.sendOrderConfirmation).not.toHaveBeenCalled();
    f.db.user.findMany.mockResolvedValue([]); await f.service.orderCreated('order');
    expect(f.mail.sendSellerOrderNotification).not.toHaveBeenCalled(); expect(f.mail.sendOrderConfirmation).toHaveBeenCalledOnce();
  });
  function checkoutFixture() {
    let committed = false;
    const saved = { id: 'order', items: [], createdAt: new Date(), subtotal: 0, total: 0, shipping: 0, discountAmount: 0, status: 'PROCESSING', addressSnapshot: {}, paymentMethod: 'COD' };
    const tx = { address: { findFirst: vi.fn().mockResolvedValue({ id: 'address' }) }, order: { create: vi.fn().mockResolvedValue(saved) }, cartItem: { deleteMany: vi.fn().mockResolvedValue({ count: 1 }) } };
    const db = { $transaction: vi.fn(async (operation: (client: unknown) => Promise<unknown>) => { const result = await operation(tx); committed = true; return result; }) };
    const cart = { loadSelected: vi.fn().mockResolvedValue([]) };
    const mail = { orderCreated: vi.fn().mockImplementation(async () => { expect(committed).toBe(true); }) };
    const service = new OrdersService(db as unknown as PrismaService, cart as unknown as CartService, undefined, mail as unknown as OrderMailService);
    return { db, mail, service };
  }
  it('dispatches only after commit, never during transaction retries', async () => {
    const f = checkoutFixture();
    f.db.$transaction.mockRejectedValueOnce({ code: 'P2034' });
    await f.service.create('buyer', { addressId: 'address', productIds: ['a'], paymentMethod: 'COD' });
    expect(f.db.$transaction).toHaveBeenCalledTimes(2); expect(f.mail.orderCreated).toHaveBeenCalledExactlyOnceWith('order');
  });
  it('does not send on a failed checkout and does not block checkout on notification failure', async () => {
    const f = checkoutFixture(); f.db.$transaction.mockRejectedValueOnce(new Error('rollback'));
    await expect(f.service.create('buyer', { addressId: 'address', productIds: ['a'], paymentMethod: 'COD' })).rejects.toThrow('rollback');
    expect(f.mail.orderCreated).not.toHaveBeenCalled();
    f.mail.orderCreated.mockRejectedValue(new Error('SMTP unavailable'));
    await expect(f.service.create('buyer', { addressId: 'address', productIds: ['a'], paymentMethod: 'COD' })).resolves.toMatchObject({ id: 'order' });
  });
});
