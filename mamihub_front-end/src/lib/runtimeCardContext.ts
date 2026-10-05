import type { Product, User } from '../types';
import { cardAppearance } from '../styles/cardAppearance';
export function getCardContext(id: string, products: Product[], users: User[], favorites: string[] = []) {
  const product = products.find(product => product.id === id);
  if (!product) throw new Error('Listing data unavailable');
  const seller = users.find(user => user.id === product.sellerId);
  if (!seller) throw new Error('Seller data unavailable');
  return { product, seller, presentation: { sellerInitials: seller.name.split(/\s+/).filter(Boolean).slice(-2).map(name => name[0]).join('').toUpperCase() }, appearance: cardAppearance['product-001'] ?? {}, referenceTime: new Date().toISOString(), isFavorite: favorites.includes(id), detailHref: `/products/${product.id}` };
}
