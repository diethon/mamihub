import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SellerAcceptDto } from './purchase-acceptance.dto.js';

describe('Final acceptance strict authority boundary', () => {
  const body = { expectedVersion: 3, expectedQuoteRevision: 1, expectedQuoteFingerprint: 'a'.repeat(64) };
  const errors = (value: object) => validate(plainToInstance(SellerAcceptDto, value), { whitelist: true, forbidNonWhitelisted: true });
  it('requires only server revision preconditions', async () => { expect(await errors(body)).toEqual([]); });
  it.each(['actorId', 'buyerId', 'sellerId', 'status', 'quantity', 'price', 'unitPrice', 'shippingFee', 'total', 'discountAmount', 'couponCode', 'phone', 'orderId', 'consentedAt'])('rejects client override %s', async field => {
    expect((await errors({ ...body, [field]: null })).length).toBeGreaterThan(0);
  });
  it.each([{ expectedVersion: 0 }, { expectedVersion: '3' }, { expectedQuoteRevision: -1 }, { expectedQuoteFingerprint: 'A'.repeat(64) }, { expectedQuoteFingerprint: null }, { expectedQuoteFingerprint: 'a'.repeat(63) }])('denies malformed precondition %j', async patch => {
    expect((await errors({ ...body, ...patch })).length).toBeGreaterThan(0);
  });
});
