import { createContext, useContext } from "react";
import type { DemoAccountState, DemoState } from "../types/demo";
import type {
  Product,
  User,
  Order,
  ShippingAddress,
  Message,
  PaymentMethod,
  OrderTotals,
  Category,
} from "../types";

export interface DemoContextValue {
  mode?: 'api' | 'demo';
  categories?: Category[];
  catalog?: { total: number; page: number; limit: number; productIds: string[] };
  catalogLoading?: boolean;
  pending?: boolean;
  quoteError?: string;
  unavailableCartItems?: { productId: string; quantity: number }[];
  loading?: boolean;
  loadError?: string;
  authError?: string;
  retry?: () => void;
  state: DemoState;
  user: User | undefined;
  account: DemoAccountState;
  totals: OrderTotals;
  login: (email: string, name?: string, password?: string) => void | Promise<void>;
  loginGoogle: (credential?: string) => void | Promise<void>;
  logout: () => void;
  addCart: (productId: string, buyNow?: boolean) => void;
  updateCart: (productId: string, quantity: number) => void;
  removeCart: (ids: string[]) => void;
  selectAddress?: (id: string) => void;
  selectCart: (ids: string[]) => void;
  favorite: (productId: string, force?: boolean) => void | Promise<boolean>;
  voucher: (code: string) => boolean;
  placeOrder: (payment: PaymentMethod) => Order | undefined | Promise<Order | undefined>;
  saveProduct: (product: Product) => void | Promise<void>;
  updateUser: (values: Pick<User, "name" | "location">) => void | Promise<boolean>;
  updateAddress: (
    values: Pick<
      ShippingAddress,
      "recipientName" | "phone" | "address" | "instructions"
    >,
  ) => void | Promise<boolean>;
  openConversation: (productId: string) => void;
  sendMessage: (
    conversationId: string,
    content: string,
    attachments?: Message["attachments"],
    price?: number,
  ) => void;
  markRead: (conversationId?: string) => void;
  toggleMuted: (conversationId: string) => void;
  block: (conversationId: string) => void;
  inspect: (orderId: string, accepted: boolean, sellerId?: string) => void;
  cancelOrder?: (orderId: string, sellerId?: string) => void;
  requireSession: () => boolean;
  preference: (key: string, value: string) => void;
}
export const DemoContext = createContext<DemoContextValue | null>(null);
export function useDemo() {
  const context = useContext(DemoContext);
  if (!context) throw new Error("DemoProvider is required.");
  return context;
}
