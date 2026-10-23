import type { Order, OrderFulfillment } from '../types/order';
export function orderFulfillments(order: Pick<Order, 'fulfillments' | 'status' | 'inspection' | 'items' | 'totals'>): OrderFulfillment[] {
  if (order.fulfillments?.length) return order.fulfillments;
  return [{ sellerId: '', status: order.status, inspection: order.inspection ?? null,
    productIds: order.items.map(item => item.productId), subtotal: order.totals.subtotal,
    shipping: order.totals.shipping, discountAmount: order.totals.voucherDiscount, total: order.totals.total }];
}
