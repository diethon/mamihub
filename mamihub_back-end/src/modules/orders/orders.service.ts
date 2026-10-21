import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Prisma, OrderItem } from '../../generated/prisma/client.js';
import { aggregateOrderStatus, sellerNextStatus } from './order-lifecycle.js';
import type { SellerOrderAction } from './order-lifecycle.js';
import { PrismaService } from '../../database/prisma.service.js';
import { CartService, calculateTotals } from '../cart/cart.service.js';
import type { CheckoutDto } from '../cart/cart.dto.js';
import type { PaginationDto } from '../../common/pagination.dto.js';
import { addressView, orderView } from '../../common/serializers.js';
import { publicListingWhere } from '../listings/listings.service.js';
import { CouponsService, serializable } from '../coupons/coupons.service.js';
import { OrderMailService } from './order-mail.service.js';
import { assertNoCoupon } from '../../common/transaction-policy.js';
import { legacySellerDelivery, sellerOrderSummary } from '../../common/order-privacy.js';
import { writeAdminAudit } from '../admin/admin-audit.js';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);
  constructor(private readonly db: PrismaService, private readonly cart: CartService, _legacyCoupons?: CouponsService, private readonly orderMail?: OrderMailService) {}
  async create(userId: string, dto: CheckoutDto) {
    assertNoCoupon(dto);
    const result = await serializable(this.db, async tx => {
      const address = await tx.address.findFirst({ where: { id: dto.addressId, userId, deletedAt: null } });
      if (!address) throw new NotFoundException('Shipping address not found');
      const items = await this.cart.loadSelected(tx, userId, dto.productIds);
      const totals = calculateTotals(items);
      for (const item of items) {
        const changed = await tx.listing.updateMany({ where: { ...publicListingWhere, id: item.productId, stock: { gte: item.quantity }, price: item.product.price, listingType: 'SALE', allowCod: true }, data: { stock: { decrement: item.quantity } } });
        if (changed.count !== 1) throw new ConflictException('Sản phẩm vừa hết hàng hoặc thông tin đã thay đổi. Vui lòng kiểm tra lại giỏ hàng.');
        await tx.listing.updateMany({ where: { id: item.productId, stock: 0 }, data: { status: 'RESERVED' } });
      }
      const order = await tx.order.create({ data: {
        userId, addressId: address.id, addressSnapshot: addressView(address), paymentMethod: dto.paymentMethod,
        subtotal: totals.subtotal, shipping: totals.shipping, total: totals.total,
        couponId: null, couponCode: null, discountAmount: 0,
        items: { create: items.map(item => ({ productId: item.productId, sellerId: item.product.sellerId, productName: item.product.name,
          image: item.product.images.sort((a, b) => a.sortOrder - b.sortOrder)[0]?.url ?? '', quantity: item.quantity, unitPrice: item.product.price })) },
      }, include: { items: true } });
      await tx.cartItem.deleteMany({ where: { userId, productId: { in: dto.productIds } } });
      return orderView(order);
    });
    // Never send inside a retryable transaction or make SMTP failure reject a committed checkout.
    if (this.orderMail) void this.orderMail.orderCreated(result.id).catch(() => this.logger.warn('Order email preparation failed'));
    return result;
  }
  async list(userId: string, query: PaginationDto) {
    const [items, total] = await this.db.$transaction([this.db.order.findMany({ where: { userId }, include: { items: true }, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.limit, take: query.limit }), this.db.order.count({ where: { userId } })]);
    return { items: items.map(orderView), total, page: query.page, limit: query.limit };
  }
  async get(userId: string, id: string) {
    const order = await this.db.order.findFirst({ where: { id, userId }, include: { items: true } });
    if (!order) throw new NotFoundException('Order not found');
    return orderView(order);
  }
  async sellerOrders(userId: string, query: PaginationDto) {
    const where = { items: { some: { sellerId: userId } } };
    const [items, total] = await this.db.$transaction([
      this.db.order.findMany({ where, select: { id: true, createdAt: true, shipping: true, discountAmount: true, items: true }, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.limit, take: query.limit }), this.db.order.count({ where }),
    ]);
    return { items: items.map(order => sellerOrderSummary(order, userId)), total, page: query.page, limit: query.limit };
  }
  async sellerDetail(userId: string, id: string) {
    const order = await this.db.order.findFirst({ where: { id, items: { some: { sellerId: userId } } }, include: { items: true } });
    if (!order) throw new NotFoundException('Order not found');
    const summary = sellerOrderSummary(order, userId);
    return { ...summary, delivery: legacySellerDelivery(order, userId) };
  }
  private async lockedOrder(tx: Prisma.TransactionClient, id: string, userId: string, seller = false) {
    // All mutations of an order share this row lock; transitions and stock release
    // cannot race each other or run twice. Authenticated identity never comes from DTOs.
    const order = await tx.order.findFirst({ where: { id, ...(seller ? { items: { some: { sellerId: userId } } } : { userId }) }, include: { items: true } });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng của bạn.');
    if (order.purchaseRequestId != null) throw new ConflictException('Linked transaction lifecycle is not active');
    // A no-op UPDATE locks the authenticated order row through Prisma's schema-
    // qualified table. Serializable transactions retry concurrent row changes.
    await tx.order.updateMany({ where: { id }, data: { status: order.status } });
    return order;
  }
  private async releaseStock(tx: Prisma.TransactionClient, items: OrderItem[]) {
    for (const item of [...items].sort((a, b) => a.productId.localeCompare(b.productId))) {
      await tx.listing.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
      // RESERVED originated from an approved listing. Restore its availability;
      // public queries still enforce hidden categories and suspended accounts.
      // Explicitly hidden/deleted/unapproved listings retain their own state.
      await tx.listing.updateMany({ where: { id: item.productId, deletedAt: null, status: 'RESERVED', stock: { gt: 0 } }, data: { status: 'ACTIVE' } });
    }
  }
  private async finishTransition(tx: Prisma.TransactionClient, id: string) {
    const order = await tx.order.findUniqueOrThrow({ where: { id }, include: { items: true } });
    const status = aggregateOrderStatus(order.items.map(item => item.status));
    if (status === 'CANCELLED' && order.status !== 'CANCELLED' && order.couponId) {
      await tx.coupon.updateMany({ where: { id: order.couponId, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
    }
    const inspection = order.items.some(item => item.inspection === 'REJECTED') ? 'REJECTED' : order.items.filter(item => item.status !== 'CANCELLED').length && order.items.filter(item => item.status !== 'CANCELLED').every(item => item.inspection === 'ACCEPTED') ? 'ACCEPTED' : null;
    const updated = await tx.order.update({ where: { id }, data: { status, inspection }, include: { items: true } });
    for (const productId of [...new Set(order.items.map(item => item.productId))].sort()) {
      await tx.listing.updateMany({ where: { id: productId, status: 'RESERVED', stock: 0,
        orderItems: { none: { status: { in: ['PROCESSING', 'PREPARING', 'SHIPPING', 'RETURN_REQUESTED'] } } } }, data: { status: 'SOLD' } });
    }
    return updated;
  }
  async sellerAction(userId: string, id: string, action: SellerOrderAction) {
    await serializable(this.db, async tx => {
      const order = await this.lockedOrder(tx, id, userId, true);
      const items = order.items.filter(item => item.sellerId === userId);
      const statuses = new Set(items.map(item => item.status));
      if (statuses.size !== 1) throw new ConflictException('Trạng thái nhóm hàng không đồng nhất.');
      const next = sellerNextStatus(items[0].status, action);
      await tx.orderItem.updateMany({ where: { orderId: id, sellerId: userId }, data: { status: next } });
      if (next === 'CANCELLED') await this.releaseStock(tx, items);
      await this.finishTransition(tx, id);
    });
    // Return only this seller's group; no other seller's items or order total.
    return { message: 'Đã cập nhật nhóm hàng của bạn.' };
  }
  async cancel(userId: string, id: string, sellerId?: string) {
    return serializable(this.db, async tx => {
      const order = await this.lockedOrder(tx, id, userId);
      const items = order.items.filter(item => sellerId === undefined || item.sellerId === sellerId);
      if (!items.length) throw new NotFoundException('Không tìm thấy nhóm hàng.');
      if (items.some(item => item.status !== 'PROCESSING')) throw new ConflictException('Chỉ có thể hủy khi người bán chưa xác nhận đơn.');
      await tx.orderItem.updateMany({ where: { orderId: id, ...(sellerId ? { sellerId } : {}) }, data: { status: 'CANCELLED' } });
      await this.releaseStock(tx, items);
      return orderView(await this.finishTransition(tx, id));
    });
  }
  async adminCancelGroup(actorId: string, id: string, sellerId: string, reason: string) {
    const note = reason?.trim();
    if (!note || note.length < 3 || note.length > 1000) throw new BadRequestException('Lý do hủy phải có từ 3 đến 1000 ký tự.');
    return serializable(this.db, async tx => {
      const actor = await tx.user.findFirst({ where: { id: actorId, role: 'ADMIN', suspendedAt: null }, select: { id: true } });
      if (!actor) throw new ForbiddenException();
      const target = await tx.order.findUnique({ where: { id }, select: { userId: true } });
      if (!target) throw new NotFoundException('Không tìm thấy đơn hàng.');
      const order = await this.lockedOrder(tx, id, target.userId);
      const items = order.items.filter(item => item.sellerId === sellerId);
      if (!items.length) throw new NotFoundException('Không tìm thấy nhóm hàng.');
      // Shipped goods must follow the return process; never restock goods still in transit.
      if (items.some(item => item.status !== 'PROCESSING' && item.status !== 'PREPARING')) throw new ConflictException('Chỉ được hủy nhóm hàng chưa giao cho vận chuyển.');
      await tx.orderItem.updateMany({ where: { orderId: id, sellerId }, data: { status: 'CANCELLED' } });
      await this.releaseStock(tx, items);
      await this.finishTransition(tx, id);
      await writeAdminAudit(tx, actorId, 'CANCEL_ORDER_GROUP', 'ORDER', id, `Đơn hàng #${id.slice(0, 8)} · ${sellerId}`, note);
      return { message: 'Đã hủy nhóm hàng và hoàn kho.' };
    });
  }
  async inspect(userId: string, id: string, accepted: boolean, sellerId?: string) {
    return serializable(this.db, async tx => {
      const order = await this.lockedOrder(tx, id, userId);
      if (!sellerId && new Set(order.items.map(item => item.sellerId)).size !== 1) throw new BadRequestException('Chọn nhóm hàng của người bán cần xác nhận.');
      const items = order.items.filter(item => sellerId === undefined || item.sellerId === sellerId);
      if (!items.length) throw new NotFoundException('Không tìm thấy nhóm hàng.');
      if (items.some(item => item.status !== 'SHIPPING' || item.inspection)) throw new ConflictException('Chỉ xác nhận nhận hàng sau khi người bán đã gửi hàng.');
      await tx.orderItem.updateMany({ where: { orderId: id, ...(sellerId ? { sellerId } : {}) }, data: { status: accepted ? 'DELIVERED' : 'RETURN_REQUESTED', inspection: accepted ? 'ACCEPTED' : 'REJECTED' } });
      return orderView(await this.finishTransition(tx, id));
    });
  }
}
