import { ConflictException } from '@nestjs/common';
import type { OrderStatus } from '../../generated/prisma/enums.js';
import type { Order, OrderItem } from '../../generated/prisma/client.js';

export const SELLER_ORDER_ACTIONS = ['ACCEPT', 'REJECT', 'SHIP', 'RECEIVE_RETURN'] as const;
export type SellerOrderAction = typeof SELLER_ORDER_ACTIONS[number];
export function sellerNextStatus(status: OrderStatus, action: SellerOrderAction): OrderStatus {
  if (action === 'ACCEPT' && status === 'PROCESSING') return 'PREPARING';
  if (action === 'SHIP' && status === 'PREPARING') return 'SHIPPING';
  if (action === 'REJECT' && (status === 'PROCESSING' || status === 'PREPARING')) return 'CANCELLED';
  if (action === 'RECEIVE_RETURN' && status === 'RETURN_REQUESTED') return 'CANCELLED';
  throw new ConflictException('Trạng thái đơn đã thay đổi hoặc thao tác không hợp lệ. Vui lòng tải lại.');
}
export function aggregateOrderStatus(statuses: OrderStatus[]): OrderStatus {
  if (!statuses.length) return 'PROCESSING';
  if (statuses.every(status => status === 'CANCELLED')) return 'CANCELLED';
  if (statuses.every(status => status === 'DELIVERED')) return 'DELIVERED';
  if (statuses.every(status => status === 'DELIVERED' || status === 'CANCELLED')) return 'PARTIALLY_COMPLETED';
  if (statuses.includes('RETURN_REQUESTED')) return 'RETURN_REQUESTED';
  if (statuses.includes('PROCESSING')) return 'PROCESSING';
  if (statuses.includes('PREPARING')) return 'PREPARING';
  return 'SHIPPING';
}
export function fulfillmentViews(order: Pick<Order, 'shipping' | 'discountAmount'> & { items: OrderItem[] }) {
  const sellerIds = [...new Set(order.items.map(item => item.sellerId))].sort();
  const subtotal = order.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  let previousSubtotal = 0;
  return sellerIds.map((sellerId, index) => {
    const items = order.items.filter(item => item.sellerId === sellerId);
    const amount = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const discount = subtotal ? Math.floor(order.discountAmount * (previousSubtotal + amount) / subtotal) - Math.floor(order.discountAmount * previousSubtotal / subtotal) : 0;
    previousSubtotal += amount;
    const shipping = Math.floor(order.shipping / sellerIds.length) + (index < order.shipping % sellerIds.length ? 1 : 0);
    return { sellerId, status: aggregateOrderStatus(items.map(item => item.status)),
      inspection: items.some(item => item.inspection === 'REJECTED') ? 'REJECTED' as const : items.every(item => item.inspection === 'ACCEPTED') ? 'ACCEPTED' as const : null,
      productIds: items.map(item => item.productId), subtotal: amount, shipping, discountAmount: discount, total: amount + shipping - discount };
  });
}
