import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import type { PrivateContactKind } from '../../generated/prisma/enums.js';

export interface SelectionIdentity { id: string; ownerId: string; kind: PrivateContactKind; version: number }
export interface ContactPayload { name: string; phone: string; requiresDeliveryAddress?: boolean; deliveryAddress?: string; instructions?: string; meetingInformation?: string }
export interface ContactEnvelope { ciphertext: Uint8Array; nonce: Uint8Array; authTag: Uint8Array; keyId: string; formatVersion: number }
export class ContactCryptoError extends Error { constructor() { super('Private contact cryptography unavailable'); } }
export function validateContact(kind: PrivateContactKind, value: unknown): ContactPayload {
  const invalid = () => { throw new TypeError('Invalid private contact input'); };
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid();
  const allowed = new Set(['name', 'phone', 'requiresDeliveryAddress', 'deliveryAddress', 'instructions', 'meetingInformation']);
  if (Object.keys(value).some(key => !allowed.has(key)) || !('name' in value) || !('phone' in value)
    || typeof value.name !== 'string' || !value.name.trim() || value.name.length > 100
    || typeof value.phone !== 'string' || !/^\+?[0-9]{7,15}$/.test(value.phone)) return invalid();
  const out: ContactPayload = { name: value.name.trim(), phone: value.phone };
  for (const field of ['instructions', 'meetingInformation', 'deliveryAddress'] as const) {
    if (field in value) {
      const input: unknown = Reflect.get(value, field);
      if (typeof input !== 'string' || !input.trim() || input.length > (field === 'deliveryAddress' ? 500 : 300)) return invalid();
      out[field] = input.trim();
    }
  }
  if (kind === 'BUYER_DELIVERY') {
    if (!('requiresDeliveryAddress' in value) || typeof value.requiresDeliveryAddress !== 'boolean') return invalid();
    out.requiresDeliveryAddress = value.requiresDeliveryAddress;
    if (out.requiresDeliveryAddress ? (!out.deliveryAddress || out.meetingInformation !== undefined) : out.deliveryAddress !== undefined) return invalid();
  } else if (kind === 'SELLER_HANDOVER') {
    if ('requiresDeliveryAddress' in value || out.deliveryAddress !== undefined) return invalid();
  } else return invalid();
  return out;
}
function aad(identity: SelectionIdentity, envelope: Pick<ContactEnvelope, 'keyId' | 'formatVersion'>): Buffer {
  if (!identity.id || !identity.ownerId || !['BUYER_DELIVERY', 'SELLER_HANDOVER'].includes(identity.kind)
    || !Number.isSafeInteger(identity.version) || identity.version < 1 || envelope.formatVersion !== 1
    || !/^[A-Za-z0-9._-]{1,64}$/.test(envelope.keyId)) throw new ContactCryptoError();
  // Bound request and database timestamps are intentionally absent: staged claim does not mutate cryptographic identity.
  return Buffer.from(JSON.stringify(['mamihub-private-contact', 1, identity.id, identity.ownerId, identity.kind, identity.version, envelope.keyId]), 'utf8');
}
/** Cryptography is not read authorization. No env defaults, DI registration, HTTP endpoint or production key loading. */
export class ContactCrypto {
  #keys: Map<string, Buffer>;
  #activeKeyId: string;
  constructor(keys: ReadonlyMap<string, Uint8Array>, activeKeyId: string) {
    this.#keys = new Map();
    for (const [id, value] of keys) {
      if (!/^[A-Za-z0-9._-]{1,64}$/.test(id) || value.length !== 32) throw new ContactCryptoError();
      this.#keys.set(id, Buffer.from(value));
    }
    if (!this.#keys.has(activeKeyId)) throw new ContactCryptoError();
    this.#activeKeyId = activeKeyId;
  }
  encrypt(identity: SelectionIdentity, input: unknown): ContactEnvelope {
    const payload = validateContact(identity.kind, input);
    const keyId = this.#activeKeyId;
    const nonce = randomBytes(12);
    try {
      const key = this.#keys.get(keyId); if (!key) throw new ContactCryptoError();
      const cipher = createCipheriv('aes-256-gcm', key, nonce);
      cipher.setAAD(aad(identity, { keyId, formatVersion: 1 }));
      const ciphertext = Buffer.concat([cipher.update(JSON.stringify(payload), 'utf8'), cipher.final()]);
      return { ciphertext, nonce, authTag: cipher.getAuthTag(), keyId, formatVersion: 1 };
    } catch { throw new ContactCryptoError(); }
  }
  decrypt(identity: SelectionIdentity, envelope: ContactEnvelope): ContactPayload {
    try {
      const key = this.#keys.get(envelope.keyId);
      if (!key || envelope.nonce.length !== 12 || envelope.authTag.length !== 16 || envelope.ciphertext.length < 1 || envelope.ciphertext.length > 8192) throw new ContactCryptoError();
      const decipher = createDecipheriv('aes-256-gcm', key, envelope.nonce);
      decipher.setAAD(aad(identity, envelope)); decipher.setAuthTag(Buffer.from(envelope.authTag));
      const plain = Buffer.concat([decipher.update(envelope.ciphertext), decipher.final()]);
      try { return validateContact(identity.kind, JSON.parse(plain.toString('utf8'))); } finally { plain.fill(0); }
    } catch { throw new ContactCryptoError(); }
  }
  /** Candidate only: immutable stored envelopes cannot be rewritten by this foundation. */
  reencryptCandidate(identity: SelectionIdentity, envelope: ContactEnvelope): ContactEnvelope { return this.encrypt(identity, this.decrypt(identity, envelope)); }
}
