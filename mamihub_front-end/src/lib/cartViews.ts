import type { CartItem, Product, User } from "../types";
import type { CartItemView } from "../types/cartView";
export function resolveCartItems(
  items: CartItem[],
  products: Product[],
  users: User[],
): CartItemView[] {
  return items.flatMap((item) => {
    const product = products.find((product) => product.id === item.productId);
    const seller = users.find((user) => user.id === product?.sellerId);
    return product && seller
      ? [{ product, seller, quantity: item.quantity }]
      : [];
  });
}
