import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { Prisma, Listing, CartItem } from '../../generated/prisma/client.js';
import { publicListingWhere } from '../listings/listings.service.js';
import { productView } from '../../common/serializers.js';
import { CouponsService } from '../coupons/coupons.service.js';
import { assertNoCoupon } from '../../common/transaction-policy.js';

export function assertPurchasable(product: Pick<Listing, 'status' | 'listingType' | 'sellerId' | 'stock' | 'deletedAt' | 'allowCod'>, userId: string, quantity: number): void {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw new BadRequestException('Invalid quantity');
  if (product.listingType === 'SALE' && (product.stock < quantity || product.status === 'RESERVED' || product.status === 'SOLD')) throw new ConflictException(product.stock === 0 ? 'Sản phẩm vừa hết hàng. Một người mua khác đã đặt trước bạn.' : 'Số lượng còn lại không đủ. Vui lòng giảm số lượng mua.');
  if (product.status !== 'ACTIVE' || product.deletedAt || product.listingType !== 'SALE' || product.sellerId === userId || !product.allowCod) throw new ConflictException('Listing is not purchasable with COD');
  if (product.stock < quantity) throw new ConflictException('Insufficient stock');
}
export function calculateTotals(items: (CartItem & { product: Pick<Listing, 'price' | 'sellerId'> })[]) {
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.product.price, 0);
  const shipping = items.length ? new Set(items.map(item => item.product.sellerId)).size * 30000 : 0;
  if (!Number.isSafeInteger(subtotal) || subtotal + shipping > 2147483647) throw new BadRequestException('Order total exceeds supported range');
  return { subtotal, shipping, shippingDiscount: 0, voucherDiscount: 0, total: subtotal + shipping, savings: 0 };
}

@Injectable()
export class CartService {
  constructor(private readonly db: PrismaService, _legacyCoupons?: CouponsService) {}
  async get(userId: string) {
    const available = { ...publicListingWhere, listingType: 'SALE' as const };
    const [items, unavailableItems] = await this.db.$transaction([
      this.db.cartItem.findMany({ where: { userId, product: available }, include: { product: { include: { images: true, seller: true } } }, orderBy: { productId: 'asc' } }),
      // IDs and quantities only: never disclose hidden listing content through a cart.
      this.db.cartItem.findMany({ where: { userId, product: { isNot: available } }, select: { productId: true, quantity: true }, orderBy: { productId: 'asc' } }),
    ]);
    return { items: items.map(item => ({ productId: item.productId, quantity: item.quantity, product: productView(item.product) })), unavailableItems, totals: calculateTotals(items) };
  }
  async put(userId: string, productId: string, quantity: number) {
    return this.db.$transaction(async tx => {
      const product = await tx.listing.findFirst({ where: { id: productId, ...publicListingWhere, status: { in: ['ACTIVE', 'RESERVED', 'SOLD'] } } });
      if (!product) throw new NotFoundException('Listing not found');
      assertPurchasable(product, userId, quantity);
      if (await tx.cartItem.count({ where: { userId } }) >= 100 && !await tx.cartItem.findUnique({ where: { userId_productId: { userId, productId } } })) throw new BadRequestException('Cart can contain at most 100 listings');
      await tx.cartItem.upsert({ where: { userId_productId: { userId, productId } }, create: { userId, productId, quantity }, update: { quantity } });
      return { productId, quantity };
    }, { isolationLevel: 'Serializable' });
  }
  async remove(userId: string, productId: string) { await this.db.cartItem.deleteMany({ where: { userId, productId } }); return { message: 'Cart item removed' }; }
  async loadSelected(tx: Prisma.TransactionClient, userId: string, productIds: string[]) {
    const items = await tx.cartItem.findMany({ where: { userId, productId: { in: productIds } }, include: { product: { include: { images: true, category: true, seller: { select: { suspendedAt: true } } } } }, orderBy: { productId: 'asc' } });
    if (!items.length || items.length !== productIds.length) throw new BadRequestException('Selected items must belong to your cart');
    for (const item of items) {
      assertPurchasable(item.product, userId, item.quantity);
      if (item.product.category.hidden || item.product.seller.suspendedAt) throw new ConflictException('Listing is no longer available');
    }
    return items;
  }
  async quote(userId: string, productIds: string[], couponCode?: string) {
    if (couponCode !== undefined) assertNoCoupon({ couponCode });
    return this.db.$transaction(async tx => {
      return calculateTotals(await this.loadSelected(tx, userId, productIds));
    }, { isolationLevel: 'RepeatableRead' });
  }
}
