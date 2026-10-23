import type {
  Order,
  OrderItem,
  OrderStatus,
  SellerOrderAction,
  ShippingAddress,
  OrderFulfillment,
} from './order';
import type { OrderTotals } from './cart';

export type {
  Order,
  OrderItem,
  OrderStatus,
  SellerOrderAction,
  ShippingAddress,
  OrderTotals,
  OrderFulfillment,
};

export type InspectionDecision = 'ACCEPTED' | 'REJECTED';

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export type OrderListQuery = PaginationParams;
export type SellerOrderListQuery = PaginationParams;

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateOrderPayload {
  addressId: string;
  productIds: string[];
  paymentMethod?: 'COD';
}

export interface InspectOrderPayload {
  id: string;
  accepted: boolean;
  sellerId?: string;
}

export interface CancelOrderPayload {
  id: string;
  sellerId?: string;
}

export interface SellerOrderActionPayload {
  id: string;
  action: SellerOrderAction;
}

export interface SellerOrderActionResult {
  message: string;
}

export type DeliveryAvailability =
  | {
      available: true;
      address: {
        recipientName: string;
        phone: string;
        address: string;
        instructions?: string;
      };
    }
  | {
      available: false;
      reason:
        | 'NOT_IN_DELIVERY_STATE'
        | 'LINKED_ORDER_UNSUPPORTED'
        | 'INVALID_SNAPSHOT'
        | 'AMBIGUOUS_GROUP';
    };

export interface SellerOrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  image?: string;
}

export interface SellerOrderSummary {
  id: string;
  status: OrderStatus;
  inspection?: InspectionDecision | null;
  total?: number;
  subtotal: number;
  shipping: number;
  discountAmount: number;
  createdAt: string;
  items: SellerOrderItem[] | OrderItem[];
}

export interface SellerOrderDetailSummary extends SellerOrderSummary {
  delivery: DeliveryAvailability;
}
