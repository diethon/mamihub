import type { CartItem, OrderTotals } from "../../types/cart";

export const mockCartUserId = "user-thu-ha";
export const mockCartItems: CartItem[] = [
  { productId: "product-aprica-karoon", quantity: 1 },
  { productId: "product-nous-cart", quantity: 1 },
  { productId: "product-mamalove-cart", quantity: 1 },
];
export const mockCartTotals: OrderTotals = {
  subtotal: 2055000,
  shipping: 60000,
  shippingDiscount: 60000,
  voucherDiscount: 0,
  total: 2055000,
  savings: 2975000,
};
export const mockCheckoutTotals: OrderTotals = {
  ...mockCartTotals,
  voucherDiscount: 50000,
  total: 2005000,
  savings: 3025000,
};
