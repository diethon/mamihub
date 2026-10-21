import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  ordersApi,
  getOrderErrorMessage,
  isOrderRequestInFlight,
} from '../api/orders.api';
import type {
  Order,
  OrderListQuery,
  SellerOrderListQuery,
  PaginatedResult,
  SellerOrderSummary,
  SellerOrderDetailSummary,
  SellerOrderActionResult,
  CreateOrderPayload,
  InspectOrderPayload,
  CancelOrderPayload,
  SellerOrderActionPayload,
} from '../types/orderContract';

/**
 * Các Query Key nhất quán dành cho luồng Orders và Seller Orders
 */
export const orderQueryKeys = {
  all: ['orders'] as const,
  lists: () => [...orderQueryKeys.all, 'list'] as const,
  list: (page = 1, limit = 10) => [...orderQueryKeys.lists(), { page, limit }] as const,
  details: () => ['order'] as const,
  detail: (id: string) => [...orderQueryKeys.details(), id] as const,

  sellerAll: ['seller-orders'] as const,
  sellerLists: () => [...orderQueryKeys.sellerAll, 'list'] as const,
  sellerList: (page = 1, limit = 10) => [...orderQueryKeys.sellerLists(), { page, limit }] as const,
  sellerDetails: () => [...orderQueryKeys.sellerAll, 'detail'] as const,
  sellerDetail: (id: string) => [...orderQueryKeys.sellerDetails(), id] as const,
};

/**
 * Danh sách query keys tiêu chuẩn cần invalidate khi trạng thái đơn hàng thay đổi
 */
export const DEFAULT_ORDER_INVALIDATION_KEYS = [
  'orders',
  'order',
  'seller-orders',
  'cart',
  'products',
  'product',
  'own-products',
  'quote',
  'favorites',
] as const;

/**
 * Hook truy vấn danh sách đơn hàng đã mua của người dùng
 */
export function useOrders(query?: OrderListQuery, options?: { enabled?: boolean }) {
  const page = query?.page ?? 1;
  const limit = query?.limit ?? 10;

  return useQuery<PaginatedResult<Order>>({
    queryKey: orderQueryKeys.list(page, limit),
    queryFn: () => ordersApi.getOrders(page, limit),
    enabled: options?.enabled ?? true,
    staleTime: 30_000,
  });
}

/**
 * Hook truy vấn chi tiết một đơn hàng theo ID
 */
export function useOrder(id: string, options?: { enabled?: boolean }) {
  return useQuery<Order>({
    queryKey: orderQueryKeys.detail(id),
    queryFn: () => ordersApi.getOrder(id),
    enabled: Boolean(id) && (options?.enabled ?? true),
    staleTime: 30_000,
  });
}

/**
 * Hook tạo đơn hàng mới (Checkout)
 */
export function useCreateOrder(options?: {
  onSuccess?: (order: Order) => void;
  onError?: (error: Error) => void;
  showToast?: boolean;
}) {
  const queryClient = useQueryClient();
  const showToast = options?.showToast ?? true;

  return useMutation<Order, Error, CreateOrderPayload>({
    mutationFn: ({ addressId, productIds }: CreateOrderPayload) =>
      ordersApi.createOrder(addressId, productIds),
    onSuccess: async (order) => {
      await Promise.all(
        ['orders', 'order', 'cart', 'products', 'product', 'own-products', 'quote', 'favorites'].map(
          (key) => queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      );
      if (showToast) {
        toast.success('Đặt hàng thành công! Đơn hàng đang được người bán xử lý.');
      }
      options?.onSuccess?.(order);
    },
    onError: (error) => {
      const message = getOrderErrorMessage(error);
      if (showToast) {
        toast.error(message);
      }
      options?.onError?.(new Error(message));
    },
  });
}

/**
 * Hook người mua xác nhận kết quả nhận hàng (chấp nhận hoặc từ chối)
 */
export function useInspectOrder(options?: {
  onSuccess?: (order: Order) => void;
  onError?: (error: Error) => void;
  showToast?: boolean;
}) {
  const queryClient = useQueryClient();
  const showToast = options?.showToast ?? true;

  return useMutation<Order, Error, InspectOrderPayload>({
    mutationFn: ({ id, accepted, sellerId }: InspectOrderPayload) =>
      ordersApi.inspectOrder(id, accepted, sellerId),
    onSuccess: async (order, variables) => {
      await Promise.all(
        ['order', 'orders', 'seller-orders', 'products', 'product', 'own-products'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      );
      if (showToast) {
        toast.success(
          variables.accepted
            ? 'Đã xác nhận nhận hàng thành công.'
            : 'Đã ghi nhận yêu cầu từ chối nhận hàng.',
        );
      }
      options?.onSuccess?.(order);
    },
    onError: (error) => {
      const message = getOrderErrorMessage(error);
      if (showToast) {
        toast.error(message);
      }
      options?.onError?.(new Error(message));
    },
  });
}

/**
 * Hook người mua hủy đơn hàng hoặc nhóm hàng
 */
export function useCancelOrder(options?: {
  onSuccess?: (order: Order) => void;
  onError?: (error: Error) => void;
  showToast?: boolean;
}) {
  const queryClient = useQueryClient();
  const showToast = options?.showToast ?? true;

  return useMutation<Order, Error, CancelOrderPayload>({
    mutationFn: ({ id, sellerId }: CancelOrderPayload) => ordersApi.cancelOrder(id, sellerId),
    onSuccess: async (order) => {
      await Promise.all(
        ['order', 'orders', 'seller-orders', 'cart', 'products', 'product', 'own-products', 'quote'].map(
          (key) => queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      );
      if (showToast) {
        toast.success('Đã hủy đơn hàng và hoàn lại số lượng sản phẩm.');
      }
      options?.onSuccess?.(order);
    },
    onError: (error) => {
      const message = getOrderErrorMessage(error);
      if (showToast) {
        toast.error(message);
      }
      options?.onError?.(new Error(message));
    },
  });
}

/**
 * Hook truy vấn danh sách đơn bán của người bán
 */
export function useSellerOrders(query?: SellerOrderListQuery, options?: { enabled?: boolean }) {
  const page = query?.page ?? 1;
  const limit = query?.limit ?? 10;

  return useQuery<PaginatedResult<SellerOrderSummary>>({
    queryKey: orderQueryKeys.sellerList(page, limit),
    queryFn: () => ordersApi.getSellerOrders(page, limit),
    enabled: options?.enabled ?? true,
    staleTime: 30_000,
  });
}

/**
 * Hook truy vấn chi tiết đơn bán kèm địa chỉ giao nhận
 */
export function useSellerOrderDetail(id: string, options?: { enabled?: boolean }) {
  return useQuery<SellerOrderDetailSummary>({
    queryKey: orderQueryKeys.sellerDetail(id),
    queryFn: () => ordersApi.getSellerOrderDetail(id),
    enabled: Boolean(id) && (options?.enabled ?? true),
    staleTime: 15_000,
  });
}

/**
 * Hook người bán thao tác trên đơn bán (ACCEPT, REJECT, SHIP, RECEIVE_RETURN)
 */
export function useSellerOrderAction(options?: {
  onSuccess?: (res: SellerOrderActionResult) => void;
  onError?: (error: Error) => void;
  showToast?: boolean;
}) {
  const queryClient = useQueryClient();
  const showToast = options?.showToast ?? true;

  return useMutation<SellerOrderActionResult, Error, SellerOrderActionPayload>({
    mutationFn: ({ id, action }: SellerOrderActionPayload) =>
      ordersApi.sellerOrderAction(id, action),
    onSuccess: async (res) => {
      await Promise.all(
        DEFAULT_ORDER_INVALIDATION_KEYS.map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      );
      if (showToast) {
        toast.success(res.message || 'Đã cập nhật trạng thái nhóm hàng.');
      }
      options?.onSuccess?.(res);
    },
    onError: (error) => {
      const message = getOrderErrorMessage(error);
      if (showToast) {
        toast.error(message);
      }
      options?.onError?.(new Error(message));
    },
  });
}

/**
 * Hook tổng hợp tiện ích cung cấp toàn bộ hooks và mutation guards cho Orders & Seller Orders
 */
export function useOrdersApi() {
  const createOrderMutation = useCreateOrder();
  const inspectOrderMutation = useInspectOrder();
  const cancelOrderMutation = useCancelOrder();
  const sellerActionMutation = useSellerOrderAction();

  return {
    // Mutations
    createOrder: createOrderMutation,
    inspectOrder: inspectOrderMutation,
    cancelOrder: cancelOrderMutation,
    sellerOrderAction: sellerActionMutation,

    // Raw API methods
    api: ordersApi,

    // Helpers
    queryKeys: orderQueryKeys,
    getErrorMessage: getOrderErrorMessage,
    isRequestInFlight: isOrderRequestInFlight,

    // Mutation pending states
    isCreatingOrder: createOrderMutation.isPending,
    isInspectingOrder: inspectOrderMutation.isPending,
    isCancelingOrder: cancelOrderMutation.isPending,
    isPerformingSellerAction: sellerActionMutation.isPending,
  };
}
