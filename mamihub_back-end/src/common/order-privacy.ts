import type { Order, OrderItem, Prisma, User } from '../generated/prisma/client.js';
import { fulfillmentViews } from '../modules/orders/order-lifecycle.js';
import { NotFoundException } from '@nestjs/common';

type SavedOrder = Order & { items: OrderItem[] };
type FinancialOrder = Pick<SavedOrder, 'id' | 'userId' | 'createdAt' | 'status' | 'paymentMethod' | 'items' | 'shipping' | 'subtotal' | 'total' | 'discountAmount' | 'couponCode' | 'inspection'>;
export const financialOrderSelection = {
  id: true, userId: true, createdAt: true, status: true, paymentMethod: true, items: true,
  shipping: true, subtotal: true, total: true, discountAmount: true, couponCode: true, inspection: true,
} satisfies Prisma.OrderSelect;
function snapshotObject(value: Prisma.JsonValue): Prisma.JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

// Buyer-owned history only. Explicitly retain the established address contract,
// without passing through arbitrary keys or nested entities from legacy JSON.
export function buyerAddressSnapshot(value: Prisma.JsonValue): Prisma.JsonObject {
  const source = snapshotObject(value);
  const result: Prisma.JsonObject = {};
  for (const key of ['id', 'userId', 'recipientName', 'phone', 'address', 'provinceCode', 'provinceName', 'wardCode', 'wardName',
    'addressLine', 'formattedAddress', 'placeId', 'createdAt', 'updatedAt', 'label', 'instructions']) {
    if (typeof source[key] === 'string' || source[key] === null) result[key] = source[key];
  }
  for (const key of ['latitude', 'longitude']) if (typeof source[key] === 'number' && Number.isFinite(source[key])) result[key] = source[key];
  if (typeof source.isDefault === 'boolean') result.isDefault = source.isDefault;
  const quiet = source.quietHours;
  if (quiet !== null && typeof quiet === 'object' && !Array.isArray(quiet)
    && typeof quiet.startHour === 'number' && typeof quiet.endHour === 'number') {
    result.quietHours = { startHour: quiet.startHour, endHour: quiet.endHour };
  }
  return result;
}

export function financialOrderView(order: FinancialOrder) {
  const fulfillments = fulfillmentViews(order);
  return { id: order.id, userId: order.userId, createdAt: order.createdAt.toISOString(), status: order.status,
    paymentMethod: order.paymentMethod,
    items: order.items.map(item => ({ productId: item.productId, quantity: item.quantity, unitPrice: item.unitPrice,
      productName: item.productName, image: item.image, sellerId: item.sellerId, status: item.status, inspection: item.inspection })),
    fulfillments, payableTotal: fulfillments.filter(group => group.status !== 'CANCELLED').reduce((sum, group) => sum + group.total, 0),
    couponCode: order.couponCode ?? null, discountAmount: order.discountAmount ?? 0,
    totals: { subtotal: order.subtotal, shipping: order.shipping, shippingDiscount: 0, voucherDiscount: order.discountAmount ?? 0, total: order.total, savings: 0 },
    shipmentIds: [], inspection: order.inspection,
  };
}

export function adminOrderView(order: FinancialOrder & { user: Pick<User, 'id' | 'name'> }) {
  return { ...financialOrderView(order), buyer: { id: order.user.id, name: order.user.name } };
}

export function sellerOrderSummary(order: Pick<SavedOrder, 'id' | 'createdAt' | 'shipping' | 'discountAmount' | 'items'>, sellerId: string) {
  const group = fulfillmentViews(order).find(item => item.sellerId === sellerId);
  if (!group) throw new NotFoundException('Order not found');
  return { id: order.id, status: group.status, inspection: group.inspection, total: group.total,
    subtotal: group.subtotal, shipping: group.shipping, discountAmount: group.discountAmount,
    createdAt: order.createdAt.toISOString(),
    items: order.items.filter(item => item.sellerId === sellerId).map(item => ({ productId: item.productId,
      productName: item.productName, quantity: item.quantity, unitPrice: item.unitPrice, image: item.image })),
  };
}

export function legacySellerDelivery(order: SavedOrder, sellerId: string) {
  // Linked Model B orders cannot opt into the legacy contact policy.
  if (order.purchaseRequestId !== null) return { available: false as const, reason: 'LINKED_ORDER_UNSUPPORTED' as const };
  if (order.status === 'CANCELLED' || order.status === 'DELIVERED' || order.status === 'PARTIALLY_COMPLETED') {
    return { available: false as const, reason: 'NOT_IN_DELIVERY_STATE' as const };
  }
  const items = order.items.filter(item => item.sellerId === sellerId);
  if (!items.length || new Set(items.map(item => item.status)).size !== 1) return { available: false as const, reason: 'AMBIGUOUS_GROUP' as const };
  if (items[0].status !== 'PREPARING' && items[0].status !== 'SHIPPING') return { available: false as const, reason: 'NOT_IN_DELIVERY_STATE' as const };
  const source = snapshotObject(order.addressSnapshot);
  const address = typeof source.formattedAddress === 'string' && source.formattedAddress.trim() ? source.formattedAddress : source.address;
  if (typeof source.recipientName !== 'string' || !source.recipientName.trim()
    || typeof source.phone !== 'string' || !source.phone.trim() || typeof address !== 'string' || !address.trim()) {
    return { available: false as const, reason: 'INVALID_SNAPSHOT' as const };
  }
  return { available: true as const, address: { recipientName: source.recipientName, phone: source.phone, address,
    ...(typeof source.instructions === 'string' ? { instructions: source.instructions } : {}),
  } };
}
