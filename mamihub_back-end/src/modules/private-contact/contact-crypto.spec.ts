import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { ContactCrypto, ContactCryptoError, validateContact } from './contact-crypto.js';
import { CONTACT_POLICY_VERSION, CONSENT_COPY, consentDigest } from './consent-policy.js';

const identity = { id: 'synthetic-selection', ownerId: 'synthetic-owner', kind: 'BUYER_DELIVERY' as const, version: 1 };
const payload = { name: 'Synthetic owner', phone: '0900000000', requiresDeliveryAddress: true, deliveryAddress: 'Synthetic street' };
const key = randomBytes(32), newKey = randomBytes(32);
const reader = () => new ContactCrypto(new Map([['test-v1', key], ['test-v2', newKey]]), 'test-v1');
describe('Private contact authenticated encryption - injected synthetic keys only', () => {
  it('round trips a validated minimal payload without serializing keys or plaintext in metadata', () => {
    const crypto = reader(), envelope = crypto.encrypt(identity, payload);
    expect(crypto.decrypt(identity, envelope)).toEqual(payload);
    expect(JSON.stringify(envelope).includes(payload.phone)).toBe(false);
    expect(JSON.stringify(envelope).includes(payload.deliveryAddress)).toBe(false);
    expect(JSON.stringify(crypto)).toBe('{}');
  });
  it('uses fresh nonce and ciphertext for repeated encryption', () => {
    const crypto = reader(), first = crypto.encrypt(identity, payload), second = crypto.encrypt(identity, payload);
    expect(Buffer.from(first.nonce).equals(second.nonce)).toBe(false);
    expect(Buffer.from(first.ciphertext).equals(second.ciphertext)).toBe(false);
    expect(first.nonce.length).toBe(12); expect(first.authTag.length).toBe(16);
  });
  it.each(['ciphertext', 'nonce', 'authTag'] as const)('denies tampered %s without exposing values', field => {
    const crypto = reader(), envelope = crypto.encrypt(identity, payload);
    const changed = Buffer.from(envelope[field]); changed[0] ^= 1;
    expect(() => crypto.decrypt(identity, { ...envelope, [field]: changed })).toThrow(ContactCryptoError);
  });
  it.each([{ id: 'another-selection' }, { ownerId: 'another-owner' }, { kind: 'SELLER_HANDOVER' as const }, { version: 2 }])('binds all immutable AAD identity fields', patch => {
    const crypto = reader(), envelope = crypto.encrypt(identity, payload);
    expect(() => crypto.decrypt({ ...identity, ...patch }, envelope)).toThrow(ContactCryptoError);
  });
  it('denies wrong/missing keys, key-reference substitution and format mismatch', () => {
    const envelope = reader().encrypt(identity, payload);
    for (const crypto of [new ContactCrypto(new Map([['test-v1', newKey]]), 'test-v1'), new ContactCrypto(new Map([['test-v2', newKey]]), 'test-v2')]) {
      expect(() => crypto.decrypt(identity, envelope)).toThrow(ContactCryptoError);
    }
    expect(() => reader().decrypt(identity, { ...envelope, keyId: 'test-v2' })).toThrow(ContactCryptoError);
    expect(() => reader().decrypt(identity, { ...envelope, formatVersion: 2 })).toThrow(ContactCryptoError);
  });
  it('reads old key and generates rotation candidate without mutating the original record', () => {
    const envelope = reader().encrypt(identity, payload);
    const digest = Buffer.from(envelope.ciphertext).toString('hex');
    const next = new ContactCrypto(new Map([['test-v1', key], ['test-v2', newKey]]), 'test-v2');
    expect(next.decrypt(identity, envelope)).toEqual(payload);
    const candidate = next.reencryptCandidate(identity, envelope);
    expect(candidate.keyId).toBe('test-v2'); expect(next.decrypt(identity, candidate)).toEqual(payload);
    expect(Buffer.from(envelope.ciphertext).toString('hex') === digest).toBe(true);
  });
  it.each([[], {}, { ...payload, email: 'not-stored@example.test' }, { ...payload, recipientKind: 'THIRD_PARTY' },
    { ...payload, phone: 'invalid' }, { ...payload, requiresDeliveryAddress: false }, { ...payload, name: '' },
    { ...payload, coordinates: [1, 2] }, { ...payload, instructions: 'x'.repeat(301) }])('rejects invalid/extra private payload fields', value => {
    expect(() => validateContact('BUYER_DELIVERY', value)).toThrow('Invalid private contact input');
  });
  it('permits meeting without home address and forbids seller home address', () => {
    expect(validateContact('BUYER_DELIVERY', { name: 'Synthetic', phone: '0900000000', requiresDeliveryAddress: false })).not.toHaveProperty('deliveryAddress');
    expect(() => validateContact('SELLER_HANDOVER', payload)).toThrow();
    expect(validateContact('SELLER_HANDOVER', { name: 'Synthetic', phone: '0900000000' })).toEqual({ name: 'Synthetic', phone: '0900000000' });
  });
  it('fails closed on invalid key configuration with static errors', () => {
    for (const create of [() => new ContactCrypto(new Map(), 'missing'), () => new ContactCrypto(new Map([['test', randomBytes(31)]]), 'test')]) {
      expect(create).toThrow('Private contact cryptography unavailable');
    }
  });
  it('preserves exact three owner-approved copies and stable content version', () => {
    const copies = [...readFileSync('../docs/PRODUCT_DECISIONS.md', 'utf8').matchAll(/^> (.+)$/gm)].slice(0, 3).map(match => match[1]);
    expect([CONSENT_COPY.BUYER_REQUEST, CONSENT_COPY.BUYER_CONFIRMATION, CONSENT_COPY.SELLER_HANDOVER]).toEqual(copies);
    expect(CONTACT_POLICY_VERSION).toBe('mamihub-transaction-contact-v1');
    expect(consentDigest('BUYER_REQUEST')).toMatch(/^[a-f0-9]{64}$/);
  });
  it('does not register a runtime module, controller or encryption env fallback', () => {
    const app = readFileSync('src/app.module.ts', 'utf8');
    expect(app.includes('private-contact')).toBe(false);
    expect(readFileSync('src/modules/private-contact/contact-crypto.ts', 'utf8').includes('process.env')).toBe(false);
  });
});
