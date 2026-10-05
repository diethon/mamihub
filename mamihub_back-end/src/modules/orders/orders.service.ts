import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { CartService, calculateTotals } from '../cart/cart.service.js';
import type { CheckoutDto } from '../cart/cart.dto.js';
import type { PaginationDto } from '../../common/pagination.dto.js';
import { addressView, orderView } from '../../common/serializers.js';
import { publicListingWhere } from '../listings/listings.service.js';

@Injectable()
export class OrdersService {
  constructor(private readonly db: PrismaService, private readonly cart: CartService) {}
  async create(userId: string, dto: CheckoutDto) {
    return this.db.$transaction(async tx => {
      const address = await tx.address.findFirst({ where: { id: dto.addressId, userId, deletedAt: null } });
      if (!address) throw new NotFoundException('Shipping address not found');
      const items = await this.cart.loadSelected(tx, userId, dto.productIds);
      const totals = calculateTotals(items);
      for (const item of items) {
        const changed = await tx.listing.updateMany({ where: { ...publicListingWhere, id: item.productId, stock: { gte: item.quantity }, price: item.product.price, listingType: 'SALE', allowCod: true }, data: { stock: { decrement: item.quantity } } });
        if (changed.count !== 1) throw new ConflictException('Stock or price changed; refresh cart');
        await tx.listing.updateMany({ where: { id: item.productId, stock: 0 }, data: { status: 'SOLD' } });
      }
      const order = await tx.order.create({ data: {
        userId, addressId: address.id, addressSnapshot: addressView(address), paymentMethod: dto.paymentMethod,
        subtotal: totals.subtotal, shipping: totals.shipping, total: totals.total,
        items: { create: items.map(item => ({ productId: item.productId, sellerId: item.product.sellerId, productName: item.product.name,
          image: item.product.images.sort((a, b) => a.sortOrder - b.sortOrder)[0]?.url ?? '', quantity: item.quantity, unitPrice: item.product.price })) },
      }, include: { items: true } });
      await tx.cartItem.deleteMany({ where: { userId, productId: { in: dto.productIds } } });
      return orderView(order);
    }, { isolationLevel: 'Serializable' });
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
      this.db.order.findMany({ where, include: { items: { where: { sellerId: userId } } }, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.limit, take: query.limit }), this.db.order.count({ where }),
    ]);
    // Never expose other sellers' items or the full multi-seller order total.
    return { items: items.map(order => ({ id: order.id, status: order.status, createdAt: order.createdAt.toISOString(), address: order.addressSnapshot,
      items: order.items.map(item => ({ productId: item.productId, productName: item.productName, quantity: item.quantity, unitPrice: item.unitPrice, image: item.image })) })), total, page: query.page, limit: query.limit };
  }
  async inspect(userId: string, id: string, accepted: boolean) {
    const changed = await this.db.order.updateMany({ where: { id, userId, status: 'PROCESSING', inspection: null }, data: { inspection: accepted ? 'ACCEPTED' : 'REJECTED', ...(accepted ? { status: 'DELIVERED' } : {}) } });
    if (!changed.count) throw new ConflictException('Order is not eligible for inspection');
    return this.get(userId, id);
  }
}
