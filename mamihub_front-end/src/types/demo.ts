import type {
  Product,
  User,
  CartItem,
  Order,
  ShippingAddress,
  Message,
  Conversation,
} from "./index";

export interface DemoSeed {
  products: Product[];
  users: User[];
  cart: CartItem[];
  favorites: string[];
  orders: Order[];
  address: ShippingAddress;
  messages: Message[];
  conversations: Conversation[];
  currentUserId: string;
}

export interface DemoAccountState {
  cart: CartItem[];
  favorites: string[];
  selected: string[];
  voucher: boolean;
}

export interface DemoState {
  version: 1;
  userId: string | null;
  users: User[];
  products: Product[];
  accounts: Record<string, DemoAccountState>;
  orders: Order[];
  address: ShippingAddress;
  addresses: ShippingAddress[];
  messages: Message[];
  conversations: Conversation[];
  inspection: Record<string, "ACCEPTED" | "REJECTED">;
  muted: string[];
  blocked: string[];
  sequence: number;
  preferences: Record<string, string>;
}
