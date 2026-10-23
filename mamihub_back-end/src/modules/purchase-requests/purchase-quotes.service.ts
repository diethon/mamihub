import { createHash, randomUUID } from 'node:crypto';
import { BadRequestException, ConflictException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Prisma, type PrismaClient, type PurchaseRequest } from '../../generated/prisma/client.js';
import type { AuthUser } from '../../common/auth.js';
import { assertNoCoupon } from '../../common/transaction-policy.js';
import { PrivateContactStore } from '../private-contact/private-contact.store.js';
import { CONTACT_POLICY_VERSION } from '../private-contact/consent-policy.js';
import type { ContactPayload } from '../private-contact/contact-crypto.js';
import { purchaseRequestTransaction, purchaseRequestView, UnpublishedPurchasePolicy, type PurchaseCapturePolicy } from './purchase-requests.service.js';
import { BuyerConfirmDto, BuyerSelectionDto, RevisionDto, SellerQuoteDto, WithdrawConsentDto } from './purchase-quotes.dto.js';

type Tx = Prisma.TransactionClient;
type Side = 'buyer' | 'seller' | 'participant';
class PendingDeadlineReached extends Error {}
const eventInclude = { selection: { select: { id: true, version: true, kind: true, ownerId: true, boundRequestId: true } }, successors: { where: { type: 'WITHDRAWAL' as const }, select: { id: true } } };
type Event = Prisma.TransactionConsentEventGetPayload<{ include: typeof eventInclude }>;
export function quoteMoney(unitPrice: number, quantity: number, shippingFee: number) {
  if (![unitPrice, quantity, shippingFee].every(Number.isSafeInteger) || unitPrice <= 0 || quantity < 1 || quantity > 99 || shippingFee < 0) throw new BadRequestException('Invalid financial terms');
  const total = BigInt(unitPrice) * BigInt(quantity) + BigInt(shippingFee);
  if (total > 2147483647n) throw new BadRequestException('Financial terms exceed supported range');
  return { subtotal: unitPrice * quantity, discountAmount: 0, total: Number(total) };
}
export function quoteCollection(dto: SellerQuoteDto) {
  const c = dto.collectionTerms;
  if (dto.deliveryMethod === 'MANUAL_CARRIER' ? !dto.requiresDeliveryAddress || c.collector !== 'CARRIER' || c.carrierCodSupportedDeclared !== true
    : c.collector !== 'SELLER' || c.carrierCodSupportedDeclared === true) throw new BadRequestException('Invalid delivery collection mapping');
  return { collector: c.collector, sellerAdvancesShipping: true, buyerPaysConfirmedTotal: true, carrierCodSupportedDeclared: c.carrierCodSupportedDeclared ?? false };
}
function collectionView(value: Prisma.JsonValue | null) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return { collector: value.collector, sellerAdvancesShipping: value.sellerAdvancesShipping,
    buyerPaysConfirmedTotal: value.buyerPaysConfirmedTotal, carrierCodSupportedDeclared: value.carrierCodSupportedDeclared ?? false };
}
export function quoteFingerprint(row: PurchaseRequest, buyer: Pick<Event, 'id' | 'selection'>, seller: { id: string; version: number }, sellerConsentId: string) {
  return createHash('sha256').update(JSON.stringify(['mamihub-quote-v1', row.id, row.unitPrice, row.quantity, row.deliveryMethod,
    row.requiresDeliveryAddress, row.shippingFee, collectionView(row.collectionTerms), row.deliveryProvinceCode, row.deliveryWardCode,
    row.deliveryAddressId, buyer.selection.id, buyer.selection.version, buyer.id, seller.id, seller.version, sellerConsentId, CONTACT_POLICY_VERSION])).digest('hex');
}
export function commercialView(row: PurchaseRequest, now: Date) {
  const base = purchaseRequestView(row, now);
  return { ...base, version: row.version, quoteFingerprint: row.quoteFingerprint,
    quote: row.quoteRevision ? { deliveryMethod: row.deliveryMethod, requiresDeliveryAddress: row.requiresDeliveryAddress,
      shippingFee: row.shippingFee, collectionTerms: collectionView(row.collectionTerms), ...quoteMoney(row.unitPrice, row.quantity, row.shippingFee ?? 0) } : null,
    buyerConfirmed: base.status === 'PENDING' && row.buyerConfirmedRevision === row.quoteRevision && row.confirmedAt !== null };
}
/** Internal quote layer, mounted only by the guarded test module. No Order/stock/contact-read capability. */
export class PurchaseQuotesService {
  private readonly schema: Prisma.Sql;
  constructor(private readonly db: PrismaClient, private readonly store: PrivateContactStore,
    private readonly policy: PurchaseCapturePolicy = new UnpublishedPurchasePolicy(), schema = 'public') {
    if (!/^(public|order_test_[a-f0-9]{32})$/.test(schema)) throw new Error('Unsupported database schema');
    this.schema = Prisma.raw(`"${schema}"`);
  }
  private table(name: 'User' | 'Category' | 'Listing' | 'PurchaseRequest' | 'Address' | 'PrivateContactSelection') { return Prisma.sql`${this.schema}.${Prisma.raw(`"${name}"`)}`; }
  private async clock(tx: Tx) { return (await tx.$queryRaw<{ now: Date }[]>`SELECT timezone('UTC',clock_timestamp())::timestamp(3) AS now`)[0].now; }
  private async fresh(tx: Tx, row: PurchaseRequest) {
    const now = await this.clock(tx); if (now >= row.expiresAt) throw new PendingDeadlineReached(); return now;
  }
  private async actor(tx: Tx, actor: AuthUser) {
    if (!await tx.user.findFirst({ where: { id: actor.id, suspendedAt: null }, select: { id: true } })) throw new UnauthorizedException();
  }
  private async input<T extends object>(dto: T, ctor: new () => T) {
    assertNoCoupon(dto);
    const result = await validate(plainToInstance(ctor, dto), { whitelist: true, forbidNonWhitelisted: true });
    if (result.length) throw new BadRequestException('Invalid quote or consent input');
  }
  private owned(actor: AuthUser, side: Side): Prisma.PurchaseRequestWhereInput {
    const seller = { sellerId: actor.id, listing: { sellerId: actor.id } };
    return side === 'buyer' ? { buyerId: actor.id } : side === 'seller' ? seller : { OR: [{ buyerId: actor.id }, seller] };
  }
  private expected(row: PurchaseRequest, dto: RevisionDto) {
    if (row.version !== dto.expectedVersion || row.quoteRevision !== dto.expectedQuoteRevision) throw new ConflictException('Request revision changed');
  }
  private async active<T>(actor: AuthUser, id: string, side: Side, action: (tx: Tx, row: PurchaseRequest) => Promise<T>, rejectReplay = false,
    inputs?: { addressId?: string; selectionId?: string }): Promise<T> {
    const outcome = await purchaseRequestTransaction(this.db, async tx => {
      await this.actor(tx, actor);
      const initial = await tx.purchaseRequest.findFirst({ where: { id, ...this.owned(actor, side) }, include: { listing: { select: { categoryId: true, sellerId: true } } } });
      if (!initial) throw new NotFoundException('Purchase request not found');
      for (const userId of [initial.buyerId, initial.sellerId].sort()) await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('User')} WHERE id=${userId} FOR SHARE`);
      await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('Category')} WHERE id=${initial.listing.categoryId} FOR SHARE`);
      await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('Listing')} WHERE id=${initial.listingId} FOR UPDATE`);
      await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('PurchaseRequest')} WHERE id=${id} FOR UPDATE`);
      await this.actor(tx, actor);
      const row = await tx.purchaseRequest.findFirst({ where: { id, ...this.owned(actor, side) } });
      const listing = await tx.listing.findUnique({ where: { id: initial.listingId }, select: { categoryId: true, sellerId: true } });
      if (!row || !listing || listing.sellerId !== initial.sellerId) throw new NotFoundException('Purchase request not found');
      if (listing.categoryId !== initial.listing.categoryId) throw new ConflictException('Listing changed');
      for (const addressId of [...new Set([row.deliveryAddressId, inputs?.addressId].filter((v): v is string => typeof v === 'string'))].sort()) {
        await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('Address')} WHERE id=${addressId} AND "userId"=${row.buyerId} FOR SHARE`);
      }
      if (inputs?.selectionId) await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('PrivateContactSelection')} WHERE id=${inputs.selectionId} AND "ownerId"=${actor.id} FOR UPDATE`);
      if (row.status === 'PENDING' && row.expiresAt <= await this.clock(tx)) {
        await tx.purchaseRequest.updateMany({ where: { id, status: 'PENDING', version: row.version }, data: { status: 'EXPIRED', resolvedAt: await this.clock(tx), version: { increment: 1 } } });
        return { expired: true as const };
      }
      if (row.status !== 'PENDING' && !(rejectReplay && row.status === 'REJECTED')) throw new ConflictException('Request is not pending');
      try { return { value: await action(tx, row) }; }
      catch (error) {
        if (!(error instanceof PendingDeadlineReached)) throw error;
        await tx.purchaseRequest.updateMany({ where: { id, status: 'PENDING', version: row.version }, data: { status: 'EXPIRED', resolvedAt: await this.clock(tx), version: { increment: 1 } } });
        return { expired: true as const };
      }
    });
    if ('expired' in outcome) throw new ConflictException('Request expired');
    return outcome.value;
  }
  private async eligible(tx: Tx, row: PurchaseRequest) {
    const listing = await tx.listing.findUnique({ where: { id: row.listingId }, include: { seller: { select: { suspendedAt: true } }, category: { select: { hidden: true } } } });
    const buyer = await tx.user.findUnique({ where: { id: row.buyerId }, select: { suspendedAt: true } });
    if (!listing || listing.sellerId !== row.sellerId || listing.status !== 'ACTIVE' || listing.listingType !== 'SALE' || listing.deletedAt
      || listing.category.hidden || listing.seller.suspendedAt || !buyer || buyer.suspendedAt || !listing.allowCod || listing.stock < row.quantity) throw new ConflictException('Listing or participants unavailable');
    if (listing.price !== row.unitPrice || listing.name !== row.productName) throw new ConflictException('Listing commitment changed; a new intent is required');
  }
  private async latest(tx: Tx, row: PurchaseRequest, type: 'BUYER_REQUEST' | 'SELLER_HANDOVER') {
    return tx.transactionConsentEvent.findFirst({ where: { purchaseRequestId: row.id, type }, include: eventInclude,
      orderBy: type === 'BUYER_REQUEST' ? [{ selection: { version: 'desc' } }, { createdAt: 'desc' }, { id: 'desc' }]
        : [{ quoteRevision: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }] });
  }
  private valid(event: Event | null) { return event !== null && event.successors.length === 0 && event.policyVersion === CONTACT_POLICY_VERSION; }
  private async buyerAddress(tx: Tx, actor: AuthUser, selectionId: string, addressId?: string | null) {
    const contact = await this.store.readOwnSelection(tx, actor, selectionId);
    // User locking alone does not refresh a Serializable snapshot of a different Address row.
    if (addressId) await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('Address')} WHERE id=${addressId} AND "userId"=${actor.id} FOR SHARE`);
    const address = addressId ? await tx.address.findFirst({ where: { id: addressId, userId: actor.id, deletedAt: null } }) : null;
    if (contact.requiresDeliveryAddress) {
      if (!address || contact.name !== address.recipientName || contact.phone !== address.phone || contact.deliveryAddress !== (address.formattedAddress || address.address)
        || (contact.instructions ?? '') !== address.instructions) throw new ConflictException('Owned delivery selection changed');
    } else if (addressId) throw new BadRequestException('Meeting does not require a home address');
    return { contact, address };
  }
  /** Internal staging, immutable server-assigned next version; no public contact capture route. */
  async stageSelection(actor: AuthUser, id: string, side: 'buyer' | 'seller', payload: ContactPayload, addressId?: string) {
    await this.policy.assertAvailable(CONTACT_POLICY_VERSION);
    return this.active(actor, id, side, async (tx, row) => {
      let contact = payload;
      if (side === 'buyer' && addressId) {
        await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('Address')} WHERE id=${addressId} AND "userId"=${actor.id} FOR SHARE`);
        const a = await tx.address.findFirst({ where: { id: addressId, userId: actor.id, deletedAt: null } });
        if (!a) throw new NotFoundException('Delivery address not found');
        contact = { name: a.recipientName, phone: a.phone, requiresDeliveryAddress: true, deliveryAddress: a.formattedAddress || a.address, ...(a.instructions ? { instructions: a.instructions } : {}) };
      } else if (side === 'buyer' && payload.requiresDeliveryAddress !== false) throw new BadRequestException('Owned delivery address required');
      if (side === 'seller' && addressId) throw new BadRequestException('Seller handover must not copy recipient address');
      const kind = side === 'buyer' ? 'BUYER_DELIVERY' : 'SELLER_HANDOVER';
      const latest = await tx.privateContactSelection.findFirst({ where: { boundRequestId: row.id, kind }, orderBy: { version: 'desc' }, select: { version: true } });
      return this.store.createSelection(tx, actor, kind, (latest?.version ?? 0) + 1, contact);
    }, false, { addressId });
  }
  async sellerList(actor: AuthUser, page = 1, limit = 24) {
    if (!Number.isInteger(page) || page < 1 || page > 100000 || !Number.isInteger(limit) || limit < 1 || limit > 100) throw new BadRequestException('Invalid pagination');
    return purchaseRequestTransaction(this.db, async tx => {
      await this.actor(tx, actor); const where = this.owned(actor, 'seller'); const now = await this.clock(tx);
      const [rows, total] = await Promise.all([tx.purchaseRequest.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * limit, take: limit }), tx.purchaseRequest.count({ where })]);
      return { items: rows.map(r => this.view(r, now, 'seller')), total, page, limit };
    });
  }
  async detail(actor: AuthUser, id: string, side: 'buyer' | 'seller') {
    return purchaseRequestTransaction(this.db, async tx => {
      await this.actor(tx, actor); const row = await tx.purchaseRequest.findFirst({ where: { id, ...this.owned(actor, side) } });
      if (!row) throw new NotFoundException('Purchase request not found'); return this.view(row, await this.clock(tx), side);
    });
  }
  private view(row: PurchaseRequest, now: Date, side: 'buyer' | 'seller') {
    const v = commercialView(row, now);
    return { ...v, actions: side === 'seller' ? { reject: v.status === 'PENDING', quote: v.status === 'PENDING' } : { cancel: v.status === 'PENDING', confirm: v.status === 'PENDING' && row.quoteRevision > 0 } };
  }
  async reject(actor: AuthUser, id: string, dto: RevisionDto) {
    await this.input(dto, RevisionDto);
    return this.active(actor, id, 'seller', async (tx, row) => {
      if (row.status === 'REJECTED') return this.view(row, await this.clock(tx), 'seller');
      this.expected(row, dto);
      const saved = await tx.purchaseRequest.update({ where: { id, version: row.version, status: 'PENDING' }, data: { status: 'REJECTED', resolvedAt: await this.fresh(tx, row), version: { increment: 1 } } });
      return this.view(saved, await this.clock(tx), 'seller');
    }, true);
  }
  async quote(actor: AuthUser, id: string, dto: SellerQuoteDto) {
    await this.input(dto, SellerQuoteDto); await this.policy.assertAvailable(dto.policyVersion);
    const collection = quoteCollection(dto);
    return this.active(actor, id, 'seller', async (tx, row) => {
      await this.eligible(tx, row); quoteMoney(row.unitPrice, row.quantity, dto.shippingFee);
      const buyer = await this.latest(tx, row, 'BUYER_REQUEST'); const previous = await this.latest(tx, row, 'SELLER_HANDOVER');
      if (!this.valid(buyer) || !buyer) throw new ConflictException('Buyer consent unavailable');
      const selection = await tx.privateContactSelection.findFirst({ where: { id: dto.selectionId, ownerId: actor.id, kind: 'SELLER_HANDOVER', version: dto.selectionVersion } });
      if (!selection) throw new NotFoundException('Handover selection not found');
      if (selection.boundRequestId && selection.boundRequestId !== id) throw new ConflictException('Selection already claimed');
      await this.store.readOwnSelection(tx, actor, selection.id);
      const proposed = { ...row, deliveryMethod: dto.deliveryMethod, requiresDeliveryAddress: dto.requiresDeliveryAddress, shippingFee: dto.shippingFee,
        collectionTerms: collection, deliveryAddressId: dto.requiresDeliveryAddress ? row.deliveryAddressId : null };
      if (previous && this.valid(previous) && previous.quoteRevision === row.quoteRevision && previous.selection.id === selection.id
        && quoteFingerprint(proposed, buyer, selection, previous.id) === row.quoteFingerprint) return this.view(row, await this.clock(tx), 'seller');
      this.expected(row, dto);
      if (previous && selection.id !== previous.selection.id && selection.version <= previous.selection.version) throw new ConflictException('Handover selection version must increase');
      await this.fresh(tx, row);
      const eventId = randomUUID(); const nextRevision = row.quoteRevision + 1;
      const saved = await tx.purchaseRequest.update({ where: { id, version: row.version, status: 'PENDING' }, data: { deliveryMethod: dto.deliveryMethod,
        requiresDeliveryAddress: dto.requiresDeliveryAddress, shippingFee: dto.shippingFee, collectionTerms: collection,
        deliveryAddressId: proposed.deliveryAddressId, quoteRevision: nextRevision, quoteFingerprint: quoteFingerprint(proposed, buyer, selection, eventId),
        buyerConfirmedRevision: null, confirmedAt: null, version: { increment: 1 } } });
      await this.store.claimSelection(tx, actor, selection.id, id);
      await this.store.recordConsent(tx, actor, id, selection.id, 'SELLER_HANDOVER', undefined, eventId);
      return this.view(saved, await this.clock(tx), 'seller');
    }, false, { selectionId: dto.selectionId });
  }
  private async quoteEvidence(tx: Tx, row: PurchaseRequest) {
    const buyer = await this.latest(tx, row, 'BUYER_REQUEST'); const seller = await this.latest(tx, row, 'SELLER_HANDOVER');
    if (!buyer || !seller || !this.valid(buyer) || !this.valid(seller) || seller.quoteRevision !== row.quoteRevision || seller.termsFingerprint !== row.quoteFingerprint
      || quoteFingerprint(row, buyer, seller.selection, seller.id) !== row.quoteFingerprint) throw new ConflictException('Current consent or quote unavailable');
    return { buyer, seller };
  }
  /** Read-only consent preconditions after future caller's ordered locks. Not seller authorization/stock allocation. */
  async confirmationEvidence(tx: Tx, row: PurchaseRequest) {
    if (row.status !== 'PENDING' || row.expiresAt <= await this.clock(tx) || row.buyerConfirmedRevision !== row.quoteRevision || !row.confirmedAt) throw new ConflictException('Confirmation unavailable');
    const evidence = await this.quoteEvidence(tx, row);
    const confirmation = await tx.transactionConsentEvent.findFirst({ where: { purchaseRequestId: row.id, actorId: row.buyerId, type: 'BUYER_CONFIRMATION',
      quoteRevision: row.quoteRevision, termsFingerprint: row.quoteFingerprint, predecessorId: evidence.buyer.id, createdAt: row.confirmedAt,
      policyVersion: CONTACT_POLICY_VERSION, successors: { none: { type: 'WITHDRAWAL' } } } });
    if (!confirmation) throw new ConflictException('Confirmation unavailable');
    return { ...evidence, confirmation };
  }
  async confirm(actor: AuthUser, id: string, dto: BuyerConfirmDto) {
    await this.input(dto, BuyerConfirmDto); await this.policy.assertAvailable(dto.policyVersion);
    return this.active(actor, id, 'buyer', async (tx, row) => {
      await this.eligible(tx, row);
      if (!row.quoteRevision || dto.expectedQuoteRevision !== row.quoteRevision || dto.expectedQuoteFingerprint !== row.quoteFingerprint) throw new ConflictException('Quote changed');
      const { buyer } = await this.quoteEvidence(tx, row);
      if (buyer.selection.id !== dto.expectedSelectionId || buyer.selection.version !== dto.expectedSelectionVersion) throw new ConflictException('Delivery selection changed');
      const { contact } = await this.buyerAddress(tx, actor, buyer.selection.id, row.deliveryAddressId);
      if (contact.requiresDeliveryAddress !== row.requiresDeliveryAddress) throw new ConflictException('Delivery mode requires a new own selection');
      const existing = row.confirmedAt ? await tx.transactionConsentEvent.findFirst({ where: { purchaseRequestId: id, type: 'BUYER_CONFIRMATION', predecessorId: buyer.id,
        quoteRevision: row.quoteRevision, termsFingerprint: row.quoteFingerprint, createdAt: row.confirmedAt, successors: { none: { type: 'WITHDRAWAL' } } } }) : null;
      if (existing && row.buyerConfirmedRevision === row.quoteRevision) return this.view(row, await this.clock(tx), 'buyer');
      this.expected(row, dto);
      await this.fresh(tx, row);
      const event = await this.store.recordConsent(tx, actor, id, buyer.selection.id, 'BUYER_CONFIRMATION', buyer.id);
      const saved = await tx.purchaseRequest.update({ where: { id, version: row.version, status: 'PENDING' }, data: { buyerConfirmedRevision: row.quoteRevision, confirmedAt: event.createdAt, version: { increment: 1 } } });
      return this.view(saved, await this.clock(tx), 'buyer');
    });
  }
  async replaceBuyerSelection(actor: AuthUser, id: string, dto: BuyerSelectionDto) {
    await this.input(dto, BuyerSelectionDto); await this.policy.assertAvailable(dto.policyVersion);
    return this.active(actor, id, 'buyer', async (tx, row) => {
      await this.eligible(tx, row); const old = await this.latest(tx, row, 'BUYER_REQUEST'); const seller = await this.latest(tx, row, 'SELLER_HANDOVER');
      if (!old) throw new ConflictException('Buyer selection unavailable');
      if (old.selection.id === dto.selectionId && old.selection.version === dto.selectionVersion && this.valid(old)
        && (dto.deliveryAddressId ?? null) === row.deliveryAddressId) return this.view(row, await this.clock(tx), 'buyer');
      this.expected(row, dto);
      const selection = await tx.privateContactSelection.findFirst({ where: { id: dto.selectionId, version: dto.selectionVersion, ownerId: actor.id, kind: 'BUYER_DELIVERY', boundRequestId: null } });
      if (!selection) throw new NotFoundException('Own delivery selection not found');
      if (selection.version <= old.selection.version) throw new ConflictException('Selection version must increase');
      const { contact, address } = await this.buyerAddress(tx, actor, selection.id, dto.deliveryAddressId);
      if (row.quoteRevision && contact.requiresDeliveryAddress !== row.requiresDeliveryAddress) throw new ConflictException('Request a seller delivery-mode proposal first');
      const eventId = randomUUID(); const proposed = { ...row, deliveryAddressId: address?.id ?? null, deliveryProvinceCode: address?.provinceCode ?? null, deliveryWardCode: address?.wardCode ?? null };
      const fingerprint = row.quoteRevision && seller ? quoteFingerprint(proposed, { id: eventId, selection }, seller.selection, seller.id) : null;
      await this.fresh(tx, row);
      const saved = await tx.purchaseRequest.update({ where: { id, version: row.version, status: 'PENDING' }, data: { deliveryAddressId: proposed.deliveryAddressId,
        deliveryProvinceCode: proposed.deliveryProvinceCode, deliveryWardCode: proposed.deliveryWardCode, quoteRevision: row.quoteRevision ? row.quoteRevision + 1 : 0,
        quoteFingerprint: fingerprint, buyerConfirmedRevision: null, confirmedAt: null, version: { increment: 1 } } });
      await this.store.claimSelection(tx, actor, selection.id, id);
      await this.store.recordConsent(tx, actor, id, selection.id, 'BUYER_REQUEST', undefined, eventId);
      return this.view(saved, await this.clock(tx), 'buyer');
    }, false, { addressId: dto.deliveryAddressId, selectionId: dto.selectionId });
  }
  async withdraw(actor: AuthUser, id: string, dto: WithdrawConsentDto) {
    await this.input(dto, WithdrawConsentDto);
    return this.active(actor, id, 'participant', async (tx, row) => {
      const buyer = row.buyerId === actor.id;
      if (!buyer && dto.target === 'CONFIRMATION') throw new BadRequestException('Only buyer can withdraw own confirmation');
      let event: Event | null;
      if (dto.target === 'CONTACT') event = await this.latest(tx, row, buyer ? 'BUYER_REQUEST' : 'SELLER_HANDOVER');
      else event = await tx.transactionConsentEvent.findFirst({ where: { purchaseRequestId: id, actorId: actor.id, type: 'BUYER_CONFIRMATION',
        ...(row.confirmedAt ? { createdAt: row.confirmedAt, successors: { none: { type: 'WITHDRAWAL' } } } : {}) }, include: eventInclude, orderBy: [{ quoteRevision: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }] });
      if (!event) throw new ConflictException('Consent not available');
      if (event.successors.length) return this.view(row, await this.clock(tx), buyer ? 'buyer' : 'seller');
      this.expected(row, dto);
      await this.fresh(tx, row);
      await this.store.recordConsent(tx, actor, id, event.selectionId, 'WITHDRAWAL', event.id);
      const saved = await tx.purchaseRequest.update({ where: { id, version: row.version, status: 'PENDING' }, data: { buyerConfirmedRevision: null, confirmedAt: null, version: { increment: 1 } } });
      return this.view(saved, await this.clock(tx), buyer ? 'buyer' : 'seller');
    });
  }
}
