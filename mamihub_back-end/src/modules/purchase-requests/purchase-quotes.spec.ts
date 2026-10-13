import { randomUUID } from 'node:crypto';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { BuyerConfirmDto, BuyerSelectionDto, SellerQuoteDto, WithdrawConsentDto } from './purchase-quotes.dto.js';
import { commercialView, quoteCollection, quoteFingerprint, quoteMoney, PurchaseQuotesService } from './purchase-quotes.service.js';
import { CONTACT_POLICY_VERSION } from '../private-contact/consent-policy.js';
import type { PrismaClient, PurchaseRequest } from '../../generated/prisma/client.js';
import type { PrivateContactStore } from '../private-contact/private-contact.store.js';

const quote = () => ({ expectedVersion: 1, expectedQuoteRevision: 0, deliveryMethod: 'SELLER_DELIVERY' as const, requiresDeliveryAddress: false, shippingFee: 0,
  collectionTerms: { collector: 'SELLER' as const, sellerAdvancesShipping: true as const, buyerPaysConfirmedTotal: true as const },
  selectionId: randomUUID(), selectionVersion: 1, consentGiven: true as const, policyVersion: CONTACT_POLICY_VERSION });
const invalid = (body: object) => validate(plainToInstance(SellerQuoteDto, body), { whitelist: true, forbidNonWhitelisted: true });
const base = (): PurchaseRequest => ({ id: 'request', buyerId: 'buyer', sellerId: 'seller', listingId: 'listing', quantity: 1, status: 'PENDING',
  createdAt: new Date(0), updatedAt: new Date(0), expiresAt: new Date(100), resolvedAt: null, resolutionReason: null, version: 1,
  requestKey: 'synthetic-key', creationFingerprint: 'a'.repeat(64), unitPrice: 100, productName: 'Synthetic', image: '',
  quoteRevision: 0, quoteFingerprint: null, buyerConfirmedRevision: null, confirmedAt: null, deliveryMethod: null,
  requiresDeliveryAddress: null, shippingFee: null, collectionTerms: null, deliveryProvinceCode: null, deliveryWardCode: null, deliveryAddressId: null });
describe('Structured quote / consent DTO and arithmetic', () => {
  it('valid seller quote; confirmed meeting maps to existing enum and zero negotiated fee', async () => {
    const q = quote(); expect(await invalid(q)).toHaveLength(0); expect(quoteCollection(q)).toMatchObject({ collector: 'SELLER', carrierCodSupportedDeclared: false });
    expect(quoteMoney(123000, 2, 0)).toEqual({ subtotal: 246000, discountAmount: 0, total: 246000 });
  });
  it('carrier supported declaration is required, not payment evidence', () => {
    const q = { ...quote(), deliveryMethod: 'MANUAL_CARRIER' as const, requiresDeliveryAddress: true,
      collectionTerms: { collector: 'CARRIER' as const, sellerAdvancesShipping: true as const, buyerPaysConfirmedTotal: true as const, carrierCodSupportedDeclared: true } };
    expect(quoteCollection(q).collector).toBe('CARRIER');
    expect(() => quoteCollection({ ...q, requiresDeliveryAddress: false })).toThrow();
    expect(() => quoteCollection({ ...q, collectionTerms: { ...q.collectionTerms, carrierCodSupportedDeclared: false } })).toThrow();
    expect(() => quoteCollection({ ...quote(), collectionTerms: q.collectionTerms })).toThrow();
  });
  it.each(['price', 'unitPrice', 'quantity', 'total', 'status', 'phone', 'actorId', 'digest', 'consentedAt', 'consentText', 'couponCode'])('rejects authoritative/unsupported %s', async field => {
    expect((await invalid({ ...quote(), [field]: null })).length).toBeGreaterThan(0);
  });
  it.each([{ shippingFee: -1 }, { shippingFee: 0.5 }, { shippingFee: '1000' }, { shippingFee: 2147483648 }, { deliveryMethod: 'PICKUP' },
    { consentGiven: false }, { policyVersion: 'unknown' }, { requiresDeliveryAddress: null }, { selectionVersion: 0 }])('rejects invalid quote %j', async patch => expect((await invalid({ ...quote(), ...patch })).length).toBeGreaterThan(0));
  it('rejects nested collection extras and false declarations', async () => {
    expect((await invalid({ ...quote(), collectionTerms: { ...quote().collectionTerms, phone: 'forbidden' } })).length).toBeGreaterThan(0);
    expect((await invalid({ ...quote(), collectionTerms: { ...quote().collectionTerms, buyerPaysConfirmedTotal: false } })).length).toBeGreaterThan(0);
  });
  it.each([[0, 1, 0], [1, 100, 0], [1, 1, -1], [100, 1, 0.5], [2147483647, 2, 0], [2147483647, 1, 1]])('integer-safe arithmetic denies %j', (...args) => expect(() => quoteMoney(...args as [number, number, number])).toThrow());
  it('confirm and replacement require affirmative SELF/copy/preconditions, withdrawal has no caller actor/time/digest', async () => {
    for (const [ctor, body] of [[BuyerConfirmDto, { expectedVersion: 2, expectedQuoteRevision: 1, expectedQuoteFingerprint: 'a'.repeat(64), expectedSelectionId: randomUUID(), expectedSelectionVersion: 1, confirmationGiven: false, policyVersion: CONTACT_POLICY_VERSION }],
      [BuyerSelectionDto, { ...quote(), recipientKind: 'THIRD_PARTY', selfDeclared: true }], [WithdrawConsentDto, { expectedVersion: 1, expectedQuoteRevision: 0, target: 'CONTACT', actorId: randomUUID() }]] as const) {
      expect((await validate(plainToInstance(ctor as new () => object, body), { whitelist: true, forbidNonWhitelisted: true })).length).toBeGreaterThan(0);
    }
  });
  it('canonical fingerprint is key-order independent; binds terms and opaque selection/consent refs, not plaintext', () => {
    const row: PurchaseRequest = { ...base(), deliveryMethod: 'SELLER_DELIVERY', requiresDeliveryAddress: false, shippingFee: 10, collectionTerms: quoteCollection(quote()) };
    const buyer = { id: 'buyer-consent', selection: { id: 'own', version: 1, kind: 'BUYER_DELIVERY' as const, ownerId: 'buyer', boundRequestId: 'request' } };
    const seller = { id: 'handover', version: 1 };
    const original = quoteFingerprint(row, buyer, seller, 'seller-consent');
    expect(original).toHaveLength(64);
    for (const changed of [{ ...row, shippingFee: 11 }, { ...row, requiresDeliveryAddress: true }]) expect(quoteFingerprint(changed, buyer, seller, 'seller-consent')).not.toBe(original);
    expect(quoteFingerprint(row, buyer, { ...seller, version: 2 }, 'seller-consent')).not.toBe(original);
    expect(quoteFingerprint(row, { ...buyer, id: 'new-consent' }, seller, 'seller-consent')).not.toBe(original);
    const reordered = { ...row, collectionTerms: { carrierCodSupportedDeclared: false, buyerPaysConfirmedTotal: true, sellerAdvancesShipping: true, collector: 'SELLER' } };
    expect(quoteFingerprint(reordered, buyer, seller, 'seller-consent')).toBe(original);
  });
  it('safe commercial projection does not spread private fields', () => {
    const row: PurchaseRequest = { ...base(), id: 'safe', version: 2, expiresAt: new Date(1), quoteRevision: 1,
      buyerConfirmedRevision: 1, confirmedAt: new Date(0), shippingFee: 10, collectionTerms: quoteCollection(quote()) };
    expect(commercialView(row, new Date(2))).toMatchObject({ status: 'EXPIRED', buyerConfirmed: false, quote: { total: 110, discountAmount: 0 } });
    expect(commercialView(row, new Date(0))).not.toHaveProperty('selectionId');
  });
  it('default unpublished policy denies quote before database access', async () => {
    const db = { $transaction: vi.fn() };
    const service = new PurchaseQuotesService(db as unknown as PrismaClient, {} as PrivateContactStore);
    await expect(service.quote({ id: randomUUID(), role: 'USER' }, randomUUID(), quote())).rejects.toMatchObject({ status: 503 }); expect(db.$transaction).not.toHaveBeenCalled();
  });
});
