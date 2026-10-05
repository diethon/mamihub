export interface CartItem {
  productId: string;
  quantity: number;
}

/** Display estimate only; the future backend must return authoritative totals. */
export interface OrderTotals {
  subtotal: number;
  shipping: number;
  shippingDiscount: number;
  voucherDiscount: number;
  total: number;
  savings: number;
}
