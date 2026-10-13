import { BadRequestException, ConflictException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Prisma, type PrismaClient, type PurchaseRequest } from '../../generated/prisma/client.js';
import type { AuthUser } from '../../common/auth.js';
import { PrivateContactStore } from '../private-contact/private-contact.store.js';
import { CONTACT_POLICY_VERSION, consentDigest } from '../private-contact/consent-policy.js';
import { PurchaseQuotesService, quoteMoney } from './purchase-quotes.service.js';
import { purchaseRequestTransaction, UnpublishedPurchasePolicy, type PurchaseCapturePolicy } from './purchase-requests.service.js';
import { SellerAcceptDto } from './purchase-acceptance.dto.js';

type Tx = Prisma.TransactionClient;
type SavedOrder = Prisma.OrderGetPayload<{ include: { items: true; contactBinding: true } }>;
function acceptedView(row: PurchaseRequest, order: SavedOrder) {
  return { requestId: row.id, order: { id: order.id, status: order.status, paymentMethod: order.paymentMethod,
    subtotal: order.subtotal, shipping: order.shipping, discountAmount: order.discountAmount, total: order.total,
    items: order.items.map(i => ({ id: i.id, productId: i.productId, sellerId: i.sellerId, productName: i.productName,
      image: i.image, quantity: i.quantity, unitPrice: i.unitPrice, status: i.status })) } };
}
/** Sandbox-only writer. Binding and financial commitment share the allocation transaction. */
export class PurchaseAcceptanceService {
  private readonly schema: Prisma.Sql;
  constructor(private readonly db: PrismaClient, private readonly store: PrivateContactStore,
    private readonly quotes: PurchaseQuotesService, private readonly policy: PurchaseCapturePolicy = new UnpublishedPurchasePolicy(), schema = 'public') {
    if (!/^(public|order_test_[a-f0-9]{32})$/.test(schema)) throw new Error('Unsupported database schema');
    this.schema = Prisma.raw(`"${schema}"`);
  }
  private table(name: 'User' | 'Category' | 'Listing' | 'PurchaseRequest' | 'Address' | 'PrivateContactSelection' | 'TransactionConsentEvent') {
    return Prisma.sql`${this.schema}.${Prisma.raw(`"${name}"`)}`;
  }
  private async clock(tx: Tx) { return (await tx.$queryRaw<{ now: Date }[]>`SELECT timezone('UTC',clock_timestamp())::timestamp(3) AS now`)[0].now; }
  private async actor(tx: Tx, actor: AuthUser) {
    if (!await tx.user.findFirst({ where: { id: actor.id, suspendedAt: null }, select: { id: true } })) throw new UnauthorizedException();
  }
  private async resource(tx: Tx, row: PurchaseRequest) {
    // Reads only: never invert legacy Order -> Listing mutation lock order on replay.
    const order = await tx.order.findUnique({ where: { purchaseRequestId: row.id }, include: { items: true, contactBinding: true } });
    const item = order?.items[0], binding = order?.contactBinding;
    if (!order || !item || !binding || order.items.length !== 1 || binding.purchaseRequestId !== row.id || binding.orderId !== order.id
      || binding.quoteRevision !== row.quoteRevision || order.userId !== row.buyerId || item.sellerId !== row.sellerId || item.productId !== row.listingId
      || item.quantity !== row.quantity || item.unitPrice !== row.unitPrice || item.productName !== row.productName || item.image !== row.image
      || order.subtotal !== row.quantity * row.unitPrice || order.shipping !== row.shippingFee || order.total !== order.subtotal + order.shipping
      || order.discountAmount !== 0 || order.couponId !== null || order.couponCode !== null || order.paymentMethod !== 'COD') {
      throw new ConflictException('Committed transaction integrity unavailable');
    }
    return acceptedView(row, order);
  }
  async accept(actor: AuthUser, id: string, dto: SellerAcceptDto) {
    if ((await validate(plainToInstance(SellerAcceptDto, dto), { whitelist: true, forbidNonWhitelisted: true })).length) throw new BadRequestException('Invalid acceptance input');
    await this.policy.assertAvailable(CONTACT_POLICY_VERSION);
    const outcome = await purchaseRequestTransaction(this.db, async tx => {
      await this.actor(tx, actor);
      const initial = await tx.purchaseRequest.findFirst({ where: { id, sellerId: actor.id, listing: { sellerId: actor.id } }, include: { listing: { select: { categoryId: true } } } });
      if (!initial) throw new NotFoundException('Purchase request not found');
      for (const userId of [...new Set([initial.buyerId, initial.sellerId])].sort()) await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('User')} WHERE id=${userId} FOR SHARE`);
      await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('Category')} WHERE id=${initial.listing.categoryId} FOR SHARE`);
      await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('Listing')} WHERE id=${initial.listingId} FOR UPDATE`);
      await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('PurchaseRequest')} WHERE id=${id} FOR UPDATE`);
      await this.actor(tx, actor);
      const row = await tx.purchaseRequest.findFirst({ where: { id, sellerId: actor.id, listing: { sellerId: actor.id } } });
      if (!row) throw new NotFoundException('Purchase request not found');
      if (row.status === 'ACCEPTED') return this.resource(tx, row);
      if (row.status !== 'PENDING') throw new ConflictException('Request is not pending');
      const lockedAt = await this.clock(tx);
      if (lockedAt >= row.expiresAt) {
        await tx.purchaseRequest.update({ where: { id, status: 'PENDING', version: row.version }, data: { status: 'EXPIRED', resolvedAt: lockedAt, version: { increment: 1 } } });
        return { expired: true as const };
      }
      if (row.version !== dto.expectedVersion || row.quoteRevision !== dto.expectedQuoteRevision || row.quoteFingerprint !== dto.expectedQuoteFingerprint || !row.quoteRevision) throw new ConflictException('Request revision changed');
      const listing = await tx.listing.findUnique({ where: { id: row.listingId }, include: { seller: { select: { suspendedAt: true } }, category: { select: { hidden: true } } } });
      const buyer = await tx.user.findUnique({ where: { id: row.buyerId }, select: { suspendedAt: true, role: true } });
      if (!listing || listing.categoryId !== initial.listing.categoryId || listing.sellerId !== actor.id || listing.deletedAt || listing.status !== 'ACTIVE'
        || listing.listingType !== 'SALE' || !listing.allowCod || listing.category.hidden || listing.seller.suspendedAt || !buyer || buyer.suspendedAt
        || row.buyerId === row.sellerId || listing.stock < row.quantity || listing.price !== row.unitPrice || listing.name !== row.productName) throw new ConflictException('Listing or participants unavailable');
      if (row.deliveryAddressId) await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('Address')} WHERE id=${row.deliveryAddressId} AND "userId"=${row.buyerId} FOR SHARE`);
      const evidence = await this.quotes.confirmationEvidence(tx, row);
      for (const selectionId of [evidence.buyer.selection.id, evidence.seller.selection.id].sort()) await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('PrivateContactSelection')} WHERE id=${selectionId} FOR SHARE`);
      for (const eventId of [evidence.buyer.id, evidence.seller.id, evidence.confirmation.id].sort()) await tx.$queryRaw(Prisma.sql`SELECT id FROM ${this.table('TransactionConsentEvent')} WHERE id=${eventId} FOR SHARE`);
      // Re-read after every potential wait, including fresh server deadline and withdrawals.
      const current = await this.quotes.confirmationEvidence(tx, row);
      for (const [event, ownerId, kind, type] of [
        [current.buyer, row.buyerId, 'BUYER_DELIVERY', 'BUYER_REQUEST'],
        [current.seller, row.sellerId, 'SELLER_HANDOVER', 'SELLER_HANDOVER'],
      ] as const) {
        if (event.actorId !== ownerId || event.selection.ownerId !== ownerId || event.selection.kind !== kind || event.selection.boundRequestId !== id
          || event.contentDigest !== consentDigest(type) || (type === 'BUYER_REQUEST' && event.recipientKind !== 'SELF')) throw new ConflictException('Consent provenance unavailable');
      }
      if (current.confirmation.selectionId !== current.buyer.selection.id || current.confirmation.recipientKind !== 'SELF'
        || current.confirmation.contentDigest !== consentDigest('BUYER_CONFIRMATION')) throw new ConflictException('Confirmation provenance unavailable');
      const contact = await this.store.readOwnSelection(tx, { id: row.buyerId, role: buyer.role }, current.buyer.selection.id);
      await this.store.readOwnSelection(tx, actor, current.seller.selection.id);
      const address = row.deliveryAddressId ? await tx.address.findFirst({ where: { id: row.deliveryAddressId, userId: row.buyerId, deletedAt: null } }) : null;
      if (contact.requiresDeliveryAddress !== row.requiresDeliveryAddress || (row.requiresDeliveryAddress
        ? !address || contact.name !== address.recipientName || contact.phone !== address.phone || contact.deliveryAddress !== (address.formattedAddress || address.address)
          || (contact.instructions ?? '') !== address.instructions || row.deliveryProvinceCode !== address.provinceCode || row.deliveryWardCode !== address.wardCode
        : row.deliveryAddressId !== null)) throw new ConflictException('Owned delivery selection changed');
      if (!row.deliveryMethod || row.shippingFee === null || !row.collectionTerms) throw new ConflictException('Quote unavailable');
      const money = quoteMoney(row.unitPrice, row.quantity, row.shippingFee);
      const now = await this.clock(tx);
      if (now >= row.expiresAt) throw new ConflictException('Request expired');
      const allocated = await tx.listing.updateMany({ where: { id: listing.id, stock: { equals: listing.stock, gte: row.quantity }, status: 'ACTIVE', listingType: 'SALE', deletedAt: null,
        sellerId: row.sellerId, categoryId: listing.categoryId, price: row.unitPrice, name: row.productName, allowCod: true }, data: { stock: { decrement: row.quantity } } });
      if (allocated.count !== 1) throw new ConflictException('Requested quantity unavailable');
      await tx.listing.updateMany({ where: { id: listing.id, stock: 0, status: 'ACTIVE' }, data: { status: 'RESERVED' } });
      const order = await tx.order.create({ data: { userId: row.buyerId, purchaseRequestId: row.id, addressId: address?.id ?? null,
        addressSnapshot: { model: 'MODEL_B', deliveryMethod: row.deliveryMethod, requiresDeliveryAddress: row.requiresDeliveryAddress,
          deliveryArea: { provinceCode: row.deliveryProvinceCode, wardCode: row.deliveryWardCode }, collectionTerms: row.collectionTerms },
        status: 'PREPARING', paymentMethod: 'COD', subtotal: money.subtotal, shipping: row.shippingFee, total: money.total,
        discountAmount: 0, couponId: null, couponCode: null,
        items: { create: { productId: row.listingId, sellerId: row.sellerId, productName: row.productName, image: row.image,
          quantity: row.quantity, unitPrice: row.unitPrice, status: 'PREPARING' } } } });
      const saved = await tx.purchaseRequest.update({ where: { id, status: 'PENDING', version: row.version }, data: { status: 'ACCEPTED', resolvedAt: now, version: { increment: 1 } } });
      await this.store.persistBinding(tx, actor, { purchaseRequestId: id, orderId: order.id, buyerSelectionId: current.buyer.selection.id,
        sellerSelectionId: current.seller.selection.id, buyerConsentId: current.buyer.id, sellerConsentId: current.seller.id,
        confirmationId: current.confirmation.id, quoteRevision: row.quoteRevision });
      return this.resource(tx, saved);
    });
    if ('expired' in outcome) throw new ConflictException('Request expired');
    return outcome;
  }
}
