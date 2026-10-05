import type { OrderTotals } from "./cart";

export type PaymentMethod = "ESCROW_QR" | "COD" | "CARD";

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
}

export interface Order {
  address?: ShippingAddress;
  inspection?: 'ACCEPTED' | 'REJECTED' | null;
  id: string;
  userId: string;
  addressId: string;
  createdAt: string;
  status: "PROCESSING" | "DELIVERED" | "CANCELLED";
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
