import type { Product, User } from "./index";
export interface CartItemView {
  product: Product;
  seller: User;
  quantity: number;
}
