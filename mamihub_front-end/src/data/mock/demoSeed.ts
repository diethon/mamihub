import type { DemoSeed } from "../../types/demo";
import {
  mockProducts,
  mockUsers,
  mockCurrentUserId,
  mockCartItems,
  mockFavoriteProductIds,
  mockOrders,
  mockShippingAddresses,
  mockMessages,
  mockConversations,
} from "./index";

export const demoSeed: DemoSeed = {
  products: mockProducts,
  users: mockUsers,
  currentUserId: mockCurrentUserId,
  cart: mockCartItems,
  favorites: mockFavoriteProductIds,
  orders: mockOrders,
  address: mockShippingAddresses[0],
  messages: mockMessages,
  conversations: mockConversations,
};
