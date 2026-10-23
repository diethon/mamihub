import { createHash, randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException, HttpException, NotFoundException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { Prisma, type PrismaClient, type PurchaseRequest } from '../../generated/prisma/client.js';
import type { AuthUser } from '../../common/auth.js';
import { assertNoCoupon } from '../../common/transaction-policy.js';
import { PrivateContactStore } from '../private-contact/private-contact.store.js';
import { CONTACT_POLICY_VERSION } from '../private-contact/consent-policy.js';
import type { CreatePurchaseRequestDto } from './purchase-requests.dto.js';
import type { ContactPayload } from '../private-contact/contact-crypto.js';

export interface PurchaseCapturePolicy { assertAvailable(version: string): Promise<void> }
/** No live/candidate environment switch. The isolated test factory supplies its own guarded policy. */
export class UnpublishedPurchasePolicy implements PurchaseCapturePolicy {
  async assertAvailable(): Promise<void> { throw new ServiceUnavailableException('Transaction policy is not active'); }
}
type Tx = Prisma.TransactionClient;
export async function purchaseRequestTransaction<T>(db: PrismaClient, operation: (tx: Tx) => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try { return await db.$transaction(operation, { isolationLevel: 'Serializable' }); }
    catch (error) {
      if (retryablePurchaseConflict(error)) continue;
      if (error instanceof HttpException) throw error;
      throw new ConflictException('Purchase request could not be committed');
    }
  }
  throw new ConflictException('Data changed; retry the same request key');
}
export function retryablePurchaseConflict(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return false;
  if (error.code === 'P2034') return true;
  if (error.code !== 'P2010') return false;
  if (error.meta?.code === '40001') return true;
  const adapter = error.meta?.driverAdapterError;
  if (!adapter || typeof adapter !== 'object' || !('cause' in adapter)) return false;
  const cause = adapter.cause;
  return Boolean(cause && typeof cause === 'object' && 'originalCode' in cause && cause.originalCode === '40001');
}
const intentKeys = ['listingId', 'quantity', 'requestKey', 'selectionId', 'selectionVersion', 'recipientKind', 'selfDeclared', 'consentGiven', 'policyVersion', 'deliveryAddressId'];
export function intentFingerprint(input: CreatePurchaseRequestDto): string {
  return createHash('sha256').update(JSON.stringify(['mamihub-purchase-intent-v1', input.listingId, input.quantity, input.selectionId, input.selectionVersion,
    input.recipientKind, input.selfDeclared, input.consentGiven, input.policyVersion, input.deliveryAddressId ?? null])).digest('hex');
}
export function purchaseRequestView(row: PurchaseRequest, now: Date) {
  const status = row.status === 'PENDING' && row.expiresAt <= now ? 'EXPIRED' : row.status;
  return { id: row.id, product: { id: row.listingId, name: row.productName, image: row.image }, quantity: row.quantity,
    unitPrice: row.unitPrice, status, createdAt: row.createdAt, expiresAt: row.expiresAt, effectiveExpired: status === 'EXPIRED',
    quoteRevision: row.quoteRevision, confirmationRequired: status === 'PENDING' && row.quoteRevision > 0 && row.buyerConfirmedRevision !== row.quoteRevision,
    deliveryArea: { provinceCode: row.deliveryProvinceCode, wardCode: row.deliveryWardCode }, actions: { cancel: status === 'PENDING' } };
}
/** Not registered in production. All principals must come from SessionVerifier, not from the DTO. */
export class PurchaseRequestsService {
  private readonly schema: Prisma.Sql;
  constructor(private readonly db: PrismaClient, private readonly store: PrivateContactStore,
    private readonly policy: PurchaseCapturePolicy = new UnpublishedPurchasePolicy(), schema = 'public') {
    if (!/^(public|order_test_[a-f0-9]{32})$/.test(schema)) throw new Error('Unsupported database schema');
    this.schema = Prisma.raw(`"${schema}"`);
  }
  private table(name: 'User' | 'Category' | 'Listing' | 'PurchaseRequest' | 'Address') { return Prisma.sql`${this.schema}.${Prisma.raw(`"${name}"`)}`; }
  private async clock(tx: Tx): Promise<Date> {
    const [row] = await tx.$queryRaw<{ now: Date }[]>`SELECT timezone('UTC', clock_timestamp())::timestamp(3) AS now`;
    return row.now;
  }
  private async actor(tx: Tx, user: AuthUser) {
    if (!await tx.user.findFirst({ where: { id: user.id, suspendedAt: null }, select: { id: true } })) throw new UnauthorizedException();
  }
  private async transaction<T>(operation: (tx: Tx) => Promise<T>): Promise<T> {
    return purchaseRequestTransaction(this.db, operation);
  }
  private validate(input: CreatePurchaseRequestDto) {
    assertNoCoupon(input);
    if (Object.keys(input).some(key => !intentKeys.includes(key)) || !Number.isInteger(input.quantity) || input.quantity < 1 || input.quantity > 99
      || !Number.isInteger(input.selectionVersion) || input.selectionVersion < 1 || input.recipientKind !== 'SELF'
      || input.selfDeclared !== true || input.consentGiven !== true || input.policyVersion !== CONTACT_POLICY_VERSION
      || typeof input.requestKey !== 'string' || !/^[A-Za-z0-9_-]{8,128}$/.test(input.requestKey)
      || ![input.listingId, input.selectionId].every(id => typeof id === 'string' && id.length > 0)
      || (input.deliveryAddressId !== undefined && typeof input.deliveryAddressId !== 'string')) throw new BadRequestException('Invalid SELF purchase intent');
  }
  /** Internal staging adapter; no HTTP route. Caller retains this immutable reference across create retries. */
  async stageBuyerSelection(user: AuthUser, payload: ContactPayload, addressId?: string) {
    await this.policy.assertAvailable(CONTACT_POLICY_VERSION);
    return this.transaction(async tx => {
      await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('User')} WHERE id=${user.id} FOR SHARE`);
      await this.actor(tx, user);
      let contact: ContactPayload = payload;
      if (addressId) {
        await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('Address')} WHERE id=${addressId} AND "userId"=${user.id} FOR SHARE`);
        const address = await tx.address.findFirst({ where: { id: addressId, userId: user.id, deletedAt: null } });
        if (!address) throw new NotFoundException('Delivery address not found');
        contact = { name: address.recipientName, phone: address.phone, requiresDeliveryAddress: true,
          deliveryAddress: address.formattedAddress || address.address, ...(address.instructions ? { instructions: address.instructions } : {}) };
      } else if (payload.requiresDeliveryAddress !== false) throw new BadRequestException('Owned delivery address required');
      return this.store.createSelection(tx, user, 'BUYER_DELIVERY', 1, contact);
    });
  }
  async create(user: AuthUser, input: CreatePurchaseRequestDto) {
    this.validate(input); await this.policy.assertAvailable(input.policyVersion);
    const fingerprint = intentFingerprint(input);
    return this.transaction(async tx => {
      await this.actor(tx, user);
      const replay = await tx.purchaseRequest.findUnique({ where: { buyerId_requestKey: { buyerId: user.id, requestKey: input.requestKey } } });
      if (replay) {
        if (replay.creationFingerprint !== fingerprint) throw new ConflictException('Request key already represents a different intent');
        return purchaseRequestView(replay, await this.clock(tx));
      }
      const initial = await tx.listing.findUnique({ where: { id: input.listingId }, select: { sellerId: true, categoryId: true } });
      if (!initial) throw new NotFoundException('Listing unavailable');
      for (const id of [...new Set([user.id, initial.sellerId])].sort()) {
        await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('User')} WHERE id=${id} FOR SHARE`);
      }
      await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('Category')} WHERE id=${initial.categoryId} FOR SHARE`);
      await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('Listing')} WHERE id=${input.listingId} FOR UPDATE`);
      await this.actor(tx, user);
      const listing = await tx.listing.findUnique({ where: { id: input.listingId }, include: { seller: { select: { suspendedAt: true } }, category: { select: { hidden: true } }, images: { orderBy: { sortOrder: 'asc' }, take: 1 } } });
      if (!listing || listing.sellerId !== initial.sellerId || listing.categoryId !== initial.categoryId || listing.deletedAt || listing.status !== 'ACTIVE'
        || listing.listingType !== 'SALE' || listing.category.hidden || listing.seller.suspendedAt || !listing.allowCod) throw new ConflictException('Listing unavailable');
      if (listing.sellerId === user.id) throw new BadRequestException('Cannot request your own listing');
      if (listing.stock < input.quantity || listing.price <= 0 || BigInt(listing.price) * BigInt(input.quantity) > 2147483647n) throw new ConflictException('Requested quantity unavailable');
      const now = await this.clock(tx);
      await tx.purchaseRequest.updateMany({ where: { buyerId: user.id, listingId: listing.id, status: 'PENDING', expiresAt: { lte: now } },
        data: { status: 'EXPIRED', resolvedAt: now, version: { increment: 1 } } });
      const pending = await tx.purchaseRequest.findFirst({ where: { buyerId: user.id, listingId: listing.id, status: 'PENDING' }, select: { id: true } });
      if (pending) throw new ConflictException({ message: 'An active request already exists', requestId: pending.id });
      if (await tx.orderItem.count({ where: { productId: listing.id, order: { userId: user.id }, status: { notIn: ['CANCELLED', 'DELIVERED'] } } })) throw new ConflictException('An allocated order already exists');
      const selection = await tx.privateContactSelection.findFirst({ where: { id: input.selectionId, ownerId: user.id, kind: 'BUYER_DELIVERY', version: input.selectionVersion } });
      if (!selection) throw new NotFoundException('Private selection not found');
      if (selection.boundRequestId) throw new ConflictException('Selection already claimed');
      const contact = await this.store.readOwnSelection(tx, user, selection.id);
      if (input.deliveryAddressId) await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('Address')} WHERE id=${input.deliveryAddressId} AND "userId"=${user.id} FOR SHARE`);
      const address = input.deliveryAddressId ? await tx.address.findFirst({ where: { id: input.deliveryAddressId, userId: user.id, deletedAt: null } }) : null;
      if (contact.requiresDeliveryAddress) {
        if (!address || contact.name !== address.recipientName || contact.phone !== address.phone || contact.deliveryAddress !== (address.formattedAddress || address.address)
          || (contact.instructions ?? '') !== address.instructions) throw new ConflictException('Delivery selection no longer matches the owned address');
      } else if (input.deliveryAddressId) throw new BadRequestException('Meeting selection must not reference a home address');
      // Time is taken after all potential waits, never from browser or transaction-start defaults.
      const createdAt = await this.clock(tx);
      const row = await tx.purchaseRequest.create({ data: { id: randomUUID(), buyerId: user.id, sellerId: listing.sellerId, listingId: listing.id,
        quantity: input.quantity, requestKey: input.requestKey, creationFingerprint: fingerprint, unitPrice: listing.price,
        productName: listing.name, image: listing.images[0]?.url ?? '', createdAt, expiresAt: new Date(createdAt.getTime() + 48 * 60 * 60 * 1000),
        deliveryAddressId: address?.id, deliveryProvinceCode: address?.provinceCode, deliveryWardCode: address?.wardCode } });
      await this.store.claimSelection(tx, user, selection.id, row.id);
      await this.store.recordConsent(tx, user, row.id, selection.id, 'BUYER_REQUEST');
      return purchaseRequestView(row, createdAt);
    });
  }
  async list(user: AuthUser, page = 1, limit = 24) {
    if (!Number.isInteger(page) || page < 1 || page > 100000 || !Number.isInteger(limit) || limit < 1 || limit > 100) throw new BadRequestException('Invalid pagination');
    return this.transaction(async tx => {
      await this.actor(tx, user);
      const now = await this.clock(tx);
      const where = { buyerId: user.id };
      const [rows, total] = await Promise.all([tx.purchaseRequest.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * limit, take: limit }), tx.purchaseRequest.count({ where })]);
      return { items: rows.map(row => purchaseRequestView(row, now)), total, page, limit };
    });
  }
  async detail(user: AuthUser, id: string) {
    return this.transaction(async tx => {
      await this.actor(tx, user);
      const row = await tx.purchaseRequest.findFirst({ where: { id, buyerId: user.id } });
      if (!row) throw new NotFoundException('Purchase request not found');
      return purchaseRequestView(row, await this.clock(tx));
    });
  }
  async cancel(user: AuthUser, id: string) {
    return this.transaction(async tx => {
      await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('User')} WHERE id=${user.id} FOR SHARE`);
      await this.actor(tx, user);
      // Request-only mutation: never acquire Listing after this lock.
      await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('PurchaseRequest')} WHERE id=${id} AND "buyerId"=${user.id} FOR UPDATE`);
      const row = await tx.purchaseRequest.findFirst({ where: { id, buyerId: user.id } });
      if (!row) throw new NotFoundException('Purchase request not found');
      const now = await this.clock(tx);
      if (row.status === 'PENDING') {
        await tx.purchaseRequest.updateMany({ where: { id, buyerId: user.id, status: 'PENDING', version: row.version },
          data: { status: row.expiresAt <= now ? 'EXPIRED' : 'CANCELLED', resolvedAt: now, version: { increment: 1 } } });
      } else if (!['CANCELLED', 'EXPIRED'].includes(row.status)) throw new ConflictException('Request cannot be cancelled');
      return purchaseRequestView(await tx.purchaseRequest.findUniqueOrThrow({ where: { id } }), await this.clock(tx));
    });
  }
}
