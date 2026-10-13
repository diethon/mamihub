import { randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException, HttpException, NotFoundException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import type { Prisma, PrismaClient, PrivateContactSelection, TransactionConsentType } from '../../generated/prisma/client.js';
import type { AuthUser } from '../../common/auth.js';
import { ContactCrypto, ContactCryptoError, type ContactPayload } from './contact-crypto.js';
import { CONTACT_POLICY_VERSION, consentDigest } from './consent-policy.js';

type Tx = Prisma.TransactionClient;
type BindingInput = Pick<Prisma.TransactionContactBindingUncheckedCreateInput, 'purchaseRequestId' | 'orderId' | 'buyerSelectionId' | 'sellerSelectionId' | 'buyerConsentId' | 'sellerConsentId' | 'confirmationId' | 'quoteRevision'>;
const reference = (s: PrivateContactSelection) => ({ id: s.id, kind: s.kind, version: s.version, boundRequestId: s.boundRequestId });
async function sanitized<T>(operation: () => Promise<T>): Promise<T> {
  try { return await operation(); }
  catch (error) {
    if (error instanceof HttpException) throw error;
    if (error instanceof ContactCryptoError) throw new ServiceUnavailableException('Private contact storage unavailable');
    if (error instanceof TypeError) throw new BadRequestException('Invalid private contact input');
    throw new ConflictException('Private contact operation conflicted');
  }
}
/** Includes deferred constraint failures at COMMIT. Future adapters must use this boundary, not expose raw transaction errors. */
export function privateContactTransaction<T>(db: PrismaClient, operation: (tx: Tx) => Promise<T>): Promise<T> {
  return sanitized(() => db.$transaction(operation, { isolationLevel: 'Serializable' }));
}
/** Internal transaction-bound primitives. Caller must supply an authenticated principal, not a REST DTO actorId. Not mounted in AppModule. */
export class PrivateContactStore {
  constructor(private readonly crypto: ContactCrypto) {}
  private async safe<T>(operation: () => Promise<T>): Promise<T> {
    return sanitized(operation);
  }
  private async actor(tx: Tx, actor: AuthUser): Promise<void> {
    if (!await tx.user.findFirst({ where: { id: actor.id, suspendedAt: null }, select: { id: true } })) throw new UnauthorizedException();
  }
  createSelection(tx: Tx, actor: AuthUser, kind: PrivateContactSelection['kind'], version: number, payload: unknown) {
    return this.safe(async () => {
      await this.actor(tx, actor);
      const identity = { id: randomUUID(), ownerId: actor.id, kind, version };
      const envelope = this.crypto.encrypt(identity, payload);
      return reference(await tx.privateContactSelection.create({ data: { ...identity, ...envelope,
        ciphertext: new Uint8Array(envelope.ciphertext), nonce: new Uint8Array(envelope.nonce), authTag: new Uint8Array(envelope.authTag) } }));
    });
  }
  readOwnSelection(tx: Tx, actor: AuthUser, id: string): Promise<ContactPayload> {
    return this.safe(async () => {
      await this.actor(tx, actor);
      const row = await tx.privateContactSelection.findFirst({ where: { id, ownerId: actor.id } });
      if (!row) throw new NotFoundException('Private selection not found');
      return this.crypto.decrypt(row, row);
    });
  }
  claimSelection(tx: Tx, actor: AuthUser, id: string, requestId: string) {
    return this.safe(async () => {
      await this.actor(tx, actor);
      const row = await tx.privateContactSelection.findFirst({ where: { id, ownerId: actor.id } });
      if (!row) throw new NotFoundException('Private selection not found');
      const request = await tx.purchaseRequest.findUnique({ where: { id: requestId } });
      const owner = row.kind === 'BUYER_DELIVERY' ? request?.buyerId : request?.sellerId;
      if (!request || owner !== actor.id) throw new NotFoundException('Purchase request not found');
      if (row.boundRequestId === requestId) return reference(row);
      if (request.status !== 'PENDING' || row.boundRequestId) throw new ConflictException('Selection cannot be claimed');
      const changed = await tx.privateContactSelection.updateMany({ where: { id, ownerId: actor.id, boundRequestId: null }, data: { boundRequestId: requestId } });
      if (changed.count !== 1) throw new ConflictException('Selection claim conflicted');
      return reference(await tx.privateContactSelection.findUniqueOrThrow({ where: { id } }));
    });
  }
  // Optional ID is reserved by the internal transaction adapter for non-PII fingerprint binding; never a REST-supplied ID.
  recordConsent(tx: Tx, actor: AuthUser, requestId: string, selectionId: string, type: TransactionConsentType, predecessorId?: string, eventId = randomUUID()) {
    return this.safe(async () => {
      await this.actor(tx, actor);
      const selection = await tx.privateContactSelection.findFirst({ where: { id: selectionId, ownerId: actor.id, boundRequestId: requestId } });
      const request = await tx.purchaseRequest.findUnique({ where: { id: requestId } });
      if (!selection || !request || (selection.kind === 'BUYER_DELIVERY' ? request.buyerId : request.sellerId) !== actor.id) throw new NotFoundException('Consent subject not found');
      if (request.status !== 'PENDING') throw new ConflictException('Consent subject not pending');
      const withdrawal = type === 'WITHDRAWAL';
      return tx.transactionConsentEvent.create({ data: { id: eventId, actorId: actor.id, purchaseRequestId: requestId, selectionId,
        type, predecessorId, quoteRevision: request.quoteRevision, termsFingerprint: request.quoteFingerprint,
        policyVersion: withdrawal ? null : CONTACT_POLICY_VERSION, contentDigest: withdrawal ? null : consentDigest(type),
        recipientKind: type === 'BUYER_REQUEST' || type === 'BUYER_CONFIRMATION' ? 'SELF' : null,
      } });
    });
  }
  persistBinding(tx: Tx, actor: AuthUser, input: BindingInput) {
    return this.safe(async () => {
      await this.actor(tx, actor);
      const request = await tx.purchaseRequest.findFirst({ where: { id: input.purchaseRequestId, sellerId: actor.id, status: 'ACCEPTED' } });
      const order = await tx.order.findFirst({ where: { id: input.orderId, purchaseRequestId: input.purchaseRequestId }, include: { items: true } });
      if (!request || !order) throw new NotFoundException('Committed transaction not found');
      const item = order.items[0];
      if (order.userId !== request.buyerId || order.items.length !== 1 || !item || item.sellerId !== request.sellerId || item.productId !== request.listingId
        || item.quantity !== request.quantity || item.unitPrice !== request.unitPrice || order.subtotal !== item.quantity * item.unitPrice
        || order.shipping !== request.shippingFee || order.discountAmount !== 0 || order.total !== order.subtotal + order.shipping
        || request.quoteRevision !== input.quoteRevision) throw new ConflictException('Transaction shape mismatch');
      return tx.transactionContactBinding.create({ data: { id: randomUUID(), purchaseRequestId: input.purchaseRequestId, orderId: input.orderId,
        buyerSelectionId: input.buyerSelectionId, sellerSelectionId: input.sellerSelectionId,
        buyerConsentId: input.buyerConsentId, sellerConsentId: input.sellerConsentId, confirmationId: input.confirmationId, quoteRevision: request.quoteRevision } });
    });
  }
}
