import { mockProducts } from "./products";
import { mockUsers } from "./users";
import { mockCategories } from "./categories";
import { mockFavoriteProductIds } from "./favorites";
import { mockReferenceTime, mockCardPresentation } from "./feeds";
import type { Product, User } from "../../types";
import { cardAppearance } from "../../styles/cardAppearance";
import { mockReviews } from "./reviews";
import { mockOrders, mockShipments } from "./orders";
import { mockShippingAddresses } from "./addresses";
import { mockMessages } from "./messages";
import { mockCouriers, mockInspections } from "./inspection";
import { mockLocationOptions, mockCategoryOptions } from "./listingDraft";
import { mockCartItems } from "./cart";

export function getProductById(id: string) {
  return mockProducts.find(
    (product) => product.id === id || product.slug === id,
  );
}

export function getProductsByCategory(categoryId: string) {
  return mockProducts.filter((product) => product.categoryId === categoryId);
}

export function getUserById(id: string) {
  return mockUsers.find((user) => user.id === id);
}

export function getCategoryById(id: string) {
  return mockCategories.find((category) => category.id === id);
}

/** Missing fixture relations fail visibly during development, never silently disappear. */
export function requireProduct(id: string) {
  const product = getProductById(id);
  if (!product) throw new Error(`Unknown mock listing: ${id}`);
  return product;
}

export function requireUser(id: string) {
  const user = getUserById(id);
  if (!user) throw new Error(`Unknown mock user: ${id}`);
  return user;
}

export function getMockCardContext(
  id: string,
  products: Product[] = mockProducts,
  users: User[] = mockUsers,
  favorites: string[] = mockFavoriteProductIds,
) {
  const product = products.find((product) => product.id === id);
  if (!product) throw new Error(`Unknown listing: ${id}`);
  const seller = users.find((user) => user.id === product.sellerId);
  if (!seller) throw new Error(`Unknown seller: ${product.sellerId}`);
  return {
    product,
    seller,
    presentation: mockCardPresentation[id] ?? {},
    appearance: cardAppearance[id] ?? {},
    referenceTime: mockReferenceTime,
    isFavorite: favorites.includes(id),
    detailHref: `/products/${product.slug}`,
  };
}

export function requireReview(id: string) {
  const review = mockReviews.find((review) => review.id === id);
  if (!review) throw new Error(`Unknown mock review: ${id}`);
  return review;
}

export function requireOrder(id: string) {
  const order = mockOrders.find((order) => order.id === id);
  if (!order) throw new Error(`Unknown mock order: ${id}`);
  return order;
}

export function requireShipment(id: string) {
  const shipment = mockShipments.find((shipment) => shipment.id === id);
  if (!shipment) throw new Error(`Unknown mock shipment: ${id}`);
  return shipment;
}

export function requireAddress(id: string) {
  const address = mockShippingAddresses.find((address) => address.id === id);
  if (!address) throw new Error(`Unknown mock address: ${id}`);
  return address;
}

export function requireMessage(id: string) {
  const message = mockMessages.find((message) => message.id === id);
  if (!message) throw new Error(`Unknown mock message: ${id}`);
  return message;
}

export function requireCourier(id: string) {
  const courier = mockCouriers.find((courier) => courier.id === id);
  if (!courier) throw new Error(`Unknown mock courier: ${id}`);
  return courier;
}

export function requireInspection(id: string) {
  const inspection = mockInspections.find((inspection) => inspection.id === id);
  if (!inspection) throw new Error(`Unknown mock inspection: ${id}`);
  return inspection;
}

export function requireLocation(id: string) {
  const location = mockLocationOptions.find((location) => location.id === id);
  if (!location) throw new Error(`Unknown mock location: ${id}`);
  return location;
}

export function requireCartItem(productId: string) {
  const item = mockCartItems.find((item) => item.productId === productId);
  if (!item) throw new Error(`Unknown mock cart listing: ${productId}`);
  return item;
}

export function requireOrderItem(orderId: string, productId: string) {
  const item = requireOrder(orderId).items.find(
    (item) => item.productId === productId,
  );
  if (!item) throw new Error(`Unknown mock order listing: ${productId}`);
  return item;
}

export function requireCategoryOption(categoryId: string) {
  const option = mockCategoryOptions.find(
    (option) => option.categoryId === categoryId,
  );
  if (!option) throw new Error(`Unknown mock category option: ${categoryId}`);
  return option;
}
