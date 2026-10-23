import type { OrderTotals } from "./cart";
export type { OrderTotals };

export type PaymentMethod = "ESCROW_QR" | "COD" | "CARD";
export type OrderStatus = 'PROCESSING' | 'PREPARING' | 'SHIPPING' | 'RETURN_REQUESTED' | 'DELIVERED' | 'CANCELLED' | 'PARTIALLY_COMPLETED';
export type SellerOrderAction = 'ACCEPT' | 'REJECT' | 'SHIP' | 'RECEIVE_RETURN';
export interface OrderFulfillment {
  sellerId: string; status: OrderStatus; inspection: 'ACCEPTED' | 'REJECTED' | null;
  productIds: string[]; subtotal: number; shipping: number; discountAmount: number; total: number;
}

export interface ShippingAddress {
  id: string;
  userId: string;
  recipientName: string;
  phone: string;
  address: string;
  provinceCode?: string | null;
  provinceName?: string | null;
  wardCode?: string | null;
  wardName?: string | null;
  addressLine?: string | null;
  formattedAddress?: string | null;
  placeId?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  isDefault?: boolean;
  createdAt?: string;
  updatedAt?: string;
  label: string;
  instructions: string;
  quietHours: { startHour: number; endHour: number };
}

export interface OrderItem {
  productName?: string;
  image?: string;
  sellerId?: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  status?: OrderStatus;
  inspection?: 'ACCEPTED' | 'REJECTED' | null;
}

export interface Order {
  couponCode?: string | null;
  discountAmount?: number;
  address?: ShippingAddress;
  inspection?: 'ACCEPTED' | 'REJECTED' | null;
  id: string;
  userId: string;
  addressId: string | null;
  createdAt: string;
  status: OrderStatus;
  fulfillments?: OrderFulfillment[];
  payableTotal?: number;
  paymentMethod: PaymentMethod;
  items: OrderItem[];
  totals: OrderTotals;
  shipmentIds: string[];
}

export interface ShipmentEvent {
  id: string;
  status: "CONFIRMED" | "PROCESSING" | "PICKUP" | "DELIVERY";
  occurredAt: string;
  description: string;
  estimated: boolean;
}

export interface Shipment {
  id: string;
  orderId: string;
  sellerId: string;
  productIds: string[];
  service: "EXPRESS" | "STANDARD";
  trackingCode: string;
  fee: number;
  estimatedDelivery: { startAt: string; endAt: string };
  events: ShipmentEvent[];
}
