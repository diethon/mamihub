import { z } from "zod";
import type { DemoSeed, DemoState } from "../types/demo";

export const demoStorageKey = "mami-demo-v1";
const id = z.string().min(1);
const user = z.object({
  id,
  name: id,
  role: z.enum(["USER", "ADMIN"]),
  avatar: z.string().optional(),
  avatarAlt: z.string().optional(),
  avatarDescription: z.string().optional(),
  email: z.string().optional(),
  location: z.string().optional(),
  rating: z.number().optional(),
  joinedAt: z.string(),
});
const product = z.object({
  id,
  slug: id,
  name: id,
  description: z.string().optional(),
  price: z.number().nonnegative(),
  originalPrice: z.number().nonnegative(),
  images: z.array(z.string()).min(1),
  imageAlt: z.string(),
  imageDescription: z.string().optional(),
  categoryId: id,
  sellerId: id,
  condition: z.enum(["NEW", "LIKE_NEW", "GOOD", "USED"]),
  conditionDescription: z.string(),
  status: z.enum(["DRAFT", "PENDING", "ACTIVE", "SOLD", "HIDDEN", "RESERVED"]),
  listingType: z.enum(["SALE", "FREE_EXCHANGE"]),
  location: z.string(),
  distanceKm: z.number().optional(),
  createdAt: z.string(),
  allowInspection: z.boolean().optional(),
  allowCod: z.boolean().optional(),
  ageRangeMonths: z.object({ min: z.number(), max: z.number() }).optional(),
  video: z.string().optional(),
});
const item = z.object({
  productId: id,
  quantity: z.number().int().min(1).max(99),
});
const totals = z.object({
  subtotal: z.number(),
  shipping: z.number(),
  shippingDiscount: z.number(),
  voucherDiscount: z.number(),
  total: z.number(),
  savings: z.number(),
});
const address = z.object({
  id,
  userId: id,
  recipientName: z.string(),
  phone: z.string(),
  address: z.string(),
  label: z.string(),
  instructions: z.string(),
  quietHours: z.object({ startHour: z.number(), endHour: z.number() }),
});
const schema = z.object({
  version: z.literal(1),
  userId: id.nullable(),
  users: z.array(user),
  products: z.array(product),
  accounts: z.record(
    id,
    z.object({
      cart: z.array(item),
      favorites: z.array(id),
      selected: z.array(id),
      voucher: z.boolean(),
    }),
  ),
  orders: z.array(
    z.object({
      id,
      userId: id,
      addressId: id,
      createdAt: z.string(),
      status: z.enum(["PROCESSING", "PREPARING", "SHIPPING", "RETURN_REQUESTED", "DELIVERED", "CANCELLED", "PARTIALLY_COMPLETED"]),
      paymentMethod: z.enum(["ESCROW_QR", "COD", "CARD"]),
      items: z.array(item.extend({ unitPrice: z.number() })),
      totals,
      shipmentIds: z.array(id),
    }),
  ),
  address,
  addresses: z.array(address).default([]),
  messages: z.array(
    z.object({
      id,
      conversationId: id,
      senderId: id,
      content: z.string(),
      sentAt: z.string(),
      readAt: z.string().optional(),
      offeredPrice: z.number().optional(),
      attachments: z
        .array(z.object({ image: z.string(), alt: z.string() }))
        .optional(),
    }),
  ),
  conversations: z.array(
    z.object({
      id,
      participantIds: z.array(id),
      productId: id,
      updatedAt: z.string(),
      unreadCount: z.number(),
      messageIds: z.array(id),
    }),
  ),
  inspection: z.record(id, z.enum(["ACCEPTED", "REJECTED"])),
  muted: z.array(id),
  blocked: z.array(id),
  sequence: z.number().int().nonnegative(),
  preferences: z.record(id, z.string()).default({}),
});

export function initialDemoState(seed: DemoSeed): DemoState {
  return {
    version: 1,
    userId: seed.currentUserId,
    users: seed.users,
    products: seed.products,
    accounts: {
      [seed.currentUserId]: {
        cart: seed.cart,
        favorites: seed.favorites,
        selected: seed.cart.map((item) => item.productId),
        voucher: false,
      },
    },
    orders: seed.orders,
    address: seed.address,
    addresses: [seed.address],
    messages: seed.messages,
    conversations: seed.conversations,
    inspection: {},
    muted: [],
    blocked: [],
    sequence: 1,
    preferences: {},
  };
}

export function readDemoState(seed: DemoSeed): DemoState {
  try {
    const raw = localStorage.getItem(demoStorageKey);
    if (raw) {
      const parsed = schema.safeParse(JSON.parse(raw));
      if (parsed.success) {
        const value = parsed.data;
        const users = new Set(value.users.map((user) => user.id));
        const products = new Set(value.products.map((product) => product.id));
        const categories = new Set(
          seed.products.map((product) => product.categoryId),
        );
        const conversations = new Set(
          value.conversations.map((item) => item.id),
        );
        const valid =
          users.size === value.users.length &&
          products.size === value.products.length &&
          (!value.userId || users.has(value.userId)) &&
          value.products.every(
            (product) =>
              users.has(product.sellerId) && categories.has(product.categoryId),
          ) &&
          Object.entries(value.accounts).every(
            ([userId, account]) =>
              users.has(userId) &&
              account.cart.every((item) => products.has(item.productId)) &&
              account.favorites.every((id) => products.has(id)),
          ) &&
          value.orders.every(
            (order) =>
              users.has(order.userId) &&
              order.items.every((item) => products.has(item.productId)),
          ) &&
          value.conversations.every(
            (item) =>
              products.has(item.productId) &&
              item.participantIds.every((id) => users.has(id)),
          ) &&
          value.messages.every(
            (message) =>
              conversations.has(message.conversationId) &&
              users.has(message.senderId),
          );
        if (valid)
          return {
            ...value,
            users: value.users.map((user) => ({
              ...user,
              email:
                user.email ??
                seed.users.find((item) => item.id === user.id)?.email,
            })),
            addresses: value.addresses.length
              ? value.addresses
              : [value.address],
          };
      }
    }
  } catch {
    /* Storage unavailable or obsolete fixtures: use the development seed. */
  }
  return initialDemoState(seed);
}
