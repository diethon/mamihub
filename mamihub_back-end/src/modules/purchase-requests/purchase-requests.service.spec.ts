import { randomUUID, randomBytes } from 'node:crypto';
import { ConflictException } from '@nestjs/common';
import { PurchaseRequestsService } from './purchase-requests.service.js';
import { ContactCrypto } from '../private-contact/contact-crypto.js';
import { PrivateContactStore } from '../private-contact/private-contact.store.js';
import { CONTACT_POLICY_VERSION } from '../private-contact/consent-policy.js';
import type { Prisma, PrismaClient, TransactionConsentEvent } from '../../generated/prisma/client.js';

function fixture() {
  const actor = { id: randomUUID(), role: 'USER' as const };
  const input = { listingId: randomUUID(), quantity: 2, requestKey: randomUUID(), selectionId: randomUUID(), selectionVersion: 1,
    recipientKind: 'SELF' as const, selfDeclared: true as const, consentGiven: true as const, policyVersion: CONTACT_POLICY_VERSION };
  const now = new Date('2026-10-13T00:00:00.000Z');
  const listing = { id: input.listingId, sellerId: randomUUID(), categoryId: randomUUID(), deletedAt: null, status: 'ACTIVE', listingType: 'SALE',
    price: 123000, stock: 3, allowCod: true, name: 'Server product', images: [{ url: 'synthetic-image' }], seller: { suspendedAt: null }, category: { hidden: false } };
  const tx = { $queryRaw: vi.fn().mockResolvedValue([{ now }]), user: { findFirst: vi.fn().mockResolvedValue({ id: actor.id }) },
    listing: { findUnique: vi.fn().mockResolvedValue(listing) }, orderItem: { count: vi.fn().mockResolvedValue(0) },
    purchaseRequest: { findUnique: vi.fn().mockResolvedValue(null), findFirst: vi.fn().mockResolvedValue(null), updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      create: vi.fn(async ({ data }: { data: Prisma.PurchaseRequestUncheckedCreateInput }) => ({ ...data, status: 'PENDING', quoteRevision: 0,
        buyerConfirmedRevision: null, deliveryProvinceCode: null, deliveryWardCode: null })) },
    privateContactSelection: { findFirst: vi.fn().mockResolvedValue({ id: input.selectionId, boundRequestId: null }) } };
  const db = { $transaction: vi.fn(async (operation: (client: Prisma.TransactionClient) => Promise<unknown>) => operation(tx as unknown as Prisma.TransactionClient)) };
  const store = new PrivateContactStore(new ContactCrypto(new Map([['synthetic', randomBytes(32)]]), 'synthetic'));
  vi.spyOn(store, 'readOwnSelection').mockResolvedValue({ name: 'Declared self', phone: '0900000000', requiresDeliveryAddress: false });
  const claim = vi.spyOn(store, 'claimSelection').mockResolvedValue({ id: input.selectionId, version: 1, kind: 'BUYER_DELIVERY', boundRequestId: null });
  const consent = vi.spyOn(store, 'recordConsent').mockResolvedValue({ id: 'synthetic' } as TransactionConsentEvent);
  const policy = { assertAvailable: vi.fn().mockResolvedValue(undefined) };
  return { actor, input, listing, tx, db, store, claim, consent, now, service: new PurchaseRequestsService(db as unknown as PrismaClient, store, policy), policy };
}
describe('Buyer PurchaseRequest service unit', () => {
  it('uses server product/time/participants, commits claim/evidence and has no allocation or cart dependency', async () => {
    const f = fixture(); const row = await f.service.create(f.actor, f.input);
    expect(row).toMatchObject({ unitPrice: 123000, quantity: 2, product: { name: 'Server product' }, status: 'PENDING' });
    expect(f.tx.purchaseRequest.create.mock.calls[0][0].data).toMatchObject({ buyerId: f.actor.id, sellerId: f.listing.sellerId, createdAt: f.now,
      expiresAt: new Date(f.now.getTime() + 48 * 3600000) });
    expect(f.claim).toHaveBeenCalledOnce(); expect(f.consent).toHaveBeenCalledWith(expect.anything(), f.actor, row.id, f.input.selectionId, 'BUYER_REQUEST');
  });
  it.each([{ quantity: 0 }, { quantity: 100 }, { selfDeclared: false }, { consentGiven: false }, { policyVersion: 'unknown' },
    { recipientKind: 'THIRD_PARTY' }, { couponCode: null }])('invalid intent %j denied before transaction', async patch => {
    const f = fixture(); await expect(f.service.create(f.actor, { ...f.input, ...patch } as typeof f.input)).rejects.toBeDefined(); expect(f.db.$transaction).not.toHaveBeenCalled();
  });
  it('missing unpublished policy fails closed before capture', async () => {
    const f = fixture(); const service = new PurchaseRequestsService(f.db as unknown as PrismaClient, f.store);
    await expect(service.create(f.actor, f.input)).rejects.toMatchObject({ status: 503 }); expect(f.db.$transaction).not.toHaveBeenCalled();
  });
  it.each(['stock', 'type', 'category', 'seller', 'self', 'cod'] as const)('ineligible %s has no create/claim', async reason => {
    const f = fixture();
    if (reason === 'stock') f.listing.stock = 0;
    if (reason === 'type') f.listing.listingType = 'FREE_EXCHANGE';
    if (reason === 'category') f.listing.category.hidden = true;
    if (reason === 'seller') Object.assign(f.listing.seller, { suspendedAt: new Date() });
    if (reason === 'self') f.listing.sellerId = f.actor.id;
    if (reason === 'cod') f.listing.allowCod = false;
    await expect(f.service.create(f.actor, f.input)).rejects.toBeDefined(); expect(f.tx.purchaseRequest.create).not.toHaveBeenCalled(); expect(f.claim).not.toHaveBeenCalled();
  });
  it('unsafe persistence failure maps to static 409, not raw private/DB message', async () => {
    const f = fixture(); f.tx.purchaseRequest.create.mockRejectedValueOnce(new Error('synthetic private database error'));
    await expect(f.service.create(f.actor, f.input)).rejects.toThrow('could not be committed'); expect(f.claim).not.toHaveBeenCalled();
  });
  it('semantic conflict is not retried', async () => {
    const f = fixture(); f.tx.purchaseRequest.findFirst.mockRejectedValueOnce(new ConflictException('Pending conflict'));
    await expect(f.service.create(f.actor, f.input)).rejects.toThrow('Pending conflict'); expect(f.db.$transaction).toHaveBeenCalledOnce();
  });
  it.each(['ACCEPTED', 'REJECTED'])('buyer cancel cannot rewrite a terminal %s request', async status => {
    const f = fixture(); f.tx.purchaseRequest.findFirst.mockResolvedValueOnce({ id: 'synthetic-request', buyerId: f.actor.id, status });
    await expect(f.service.cancel(f.actor, 'synthetic-request')).rejects.toMatchObject({ status: 409 });
    expect(f.tx.purchaseRequest.updateMany).not.toHaveBeenCalled(); expect(f.claim).not.toHaveBeenCalled(); expect(f.consent).not.toHaveBeenCalled();
  });
});
