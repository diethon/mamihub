import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { randomUUID } from 'node:crypto';
import { CreatePurchaseRequestDto, CancelPurchaseRequestDto } from './purchase-requests.dto.js';
import { intentFingerprint, purchaseRequestView, retryablePurchaseConflict, UnpublishedPurchasePolicy } from './purchase-requests.service.js';
import { CONTACT_POLICY_VERSION } from '../private-contact/consent-policy.js';
import { Prisma, type PurchaseRequest } from '../../generated/prisma/client.js';

const body = () => ({ listingId: randomUUID(), quantity: 1, requestKey: randomUUID(), selectionId: randomUUID(), selectionVersion: 1,
  recipientKind: 'SELF' as const, selfDeclared: true as const, consentGiven: true as const, policyVersion: CONTACT_POLICY_VERSION });
const invalid = async (value: object) => validate(plainToInstance(CreatePurchaseRequestDto, value), { whitelist: true, forbidNonWhitelisted: true });
describe('Buyer request DTO / projection / policy', () => {
  it('accepts the exact SELF intent', async () => expect(await invalid(body())).toHaveLength(0));
  it.each(['buyerId', 'sellerId', 'status', 'createdAt', 'expiresAt', 'resolvedAt', 'price', 'stock', 'total', 'phone', 'address', 'recipientName', 'thirdParty', 'digest', 'actorId', 'consentedAt'])('rejects unsupported %s', async field => {
    expect((await invalid({ ...body(), [field]: 'untrusted' })).length).toBeGreaterThan(0);
  });
  it.each(['', null, 'MAMI'])('rejects couponCode even %s', async couponCode => expect((await invalid({ ...body(), couponCode })).length).toBeGreaterThan(0));
  it.each([{ quantity: 0 }, { quantity: 100 }, { quantity: 1.5 }, { quantity: '1' }, { recipientKind: 'THIRD_PARTY' }, { selfDeclared: false },
    { consentGiven: false }, { consentGiven: 'true' }, { policyVersion: 'unknown' }, { deliveryAddressId: null }, { selectionVersion: 0 }])('rejects invalid intent %j', async patch => {
    expect((await invalid({ ...body(), ...patch })).length).toBeGreaterThan(0);
  });
  it('does not accept status in cancel', async () => expect((await validate(plainToInstance(CancelPurchaseRequestDto, { status: 'ACCEPTED' }), { whitelist: true, forbidNonWhitelisted: true })).length).toBeGreaterThan(0));
  it('stable fingerprint depends on immutable intent, excludes key and property insertion order', () => {
    const dto = body(); expect(intentFingerprint(dto)).toBe(intentFingerprint({ ...dto, requestKey: randomUUID() }));
    expect(intentFingerprint(dto)).not.toBe(intentFingerprint({ ...dto, quantity: 2 }));
    expect(intentFingerprint(dto)).not.toBe(intentFingerprint({ ...dto, selectionId: randomUUID() }));
  });
  it('production policy is fail closed', async () => await expect(new UnpublishedPurchasePolicy().assertAvailable()).rejects.toThrow('not active'));
  it('retries only recognized serialization conflicts, including Prisma7 raw-query adapter shape', () => {
    const error = (code: string, meta?: Record<string, unknown>) => new Prisma.PrismaClientKnownRequestError('synthetic', { code, meta, clientVersion: '7' });
    expect(retryablePurchaseConflict(error('P2034'))).toBe(true);
    expect(retryablePurchaseConflict(error('P2010', { driverAdapterError: { cause: { originalCode: '40001' } } }))).toBe(true);
    for (const code of ['P2002', 'P2003', 'P2025', 'P2010']) expect(retryablePurchaseConflict(error(code))).toBe(false);
    expect(retryablePurchaseConflict(error('P2010', { driverAdapterError: { cause: { originalCode: '23514' } } }))).toBe(false);
    expect(retryablePurchaseConflict(new Error('40001'))).toBe(false);
  });
  it('explicit projection does not disclose request internals or private data; expired read is nonmutating', () => {
    const row = { id: 'safe', listingId: 'listing', productName: 'Synthetic', image: '', quantity: 1, unitPrice: 2, status: 'PENDING',
      createdAt: new Date(0), expiresAt: new Date(1), quoteRevision: 0, buyerConfirmedRevision: null,
      deliveryProvinceCode: null, deliveryWardCode: null, deliveryAddressId: 'private', requestKey: 'private' } as PurchaseRequest;
    const result = purchaseRequestView(row, new Date(2)); expect(result).toMatchObject({ status: 'EXPIRED', actions: { cancel: false } });
    expect(Object.keys(result)).not.toContain('deliveryAddressId'); expect(Object.keys(result)).not.toContain('requestKey'); expect(row.status).toBe('PENDING');
  });
});
