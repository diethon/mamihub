import { api, assertSessionGeneration, jsonBody, sessionGeneration, ApiError } from './client';
import type {
  Order,
  SellerOrderAction,
  PaginatedResult,
  SellerOrderSummary,
  SellerOrderDetailSummary,
  SellerOrderActionResult,
  PaginationParams,
} from '../types/orderContract';

/**
 * Registry to prevent concurrent duplicate in-flight requests for the same action/target
 */
const inFlightRequests = new Set<string>();

export function isOrderRequestInFlight(key: string): boolean {
  return inFlightRequests.has(key);
}

export async function withInFlightGuard<T>(key: string, fn: () => Promise<T>): Promise<T> {
  if (inFlightRequests.has(key)) {
    throw new Error('Yêu cầu đang được xử lý, vui lòng không thao tác lặp lại.');
  }
  inFlightRequests.add(key);
  try {
    return await fn();
  } finally {
    inFlightRequests.delete(key);
  }
}

/**
 * Chuyển đổi mã lỗi HTTP và thông báo phản hồi thành thông báo tiếng Việt thân thiện, chính xác.
 */
export function getOrderErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    // Nếu backend trả về thông báo lỗi cụ thể (không phải thông báo fallback mặc định)
    if (error.message && error.message !== 'Không thể hoàn tất yêu cầu. Vui lòng thử lại.') {
      return error.message;
    }
    switch (error.status) {
      case 400:
        return 'Yêu cầu không hợp lệ hoặc thông tin đơn hàng không đầy đủ.';
      case 401:
        return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
      case 403:
        return 'Bạn không có quyền thực hiện thao tác trên đơn hàng này.';
      case 404:
        return 'Không tìm thấy đơn hàng hoặc thông tin yêu cầu.';
      case 409:
        return 'Sản phẩm vừa hết hàng hoặc trạng thái đơn hàng đã thay đổi. Vui lòng thử lại.';
      case 500:
        return 'Hệ thống gặp sự cố khi xử lý đơn hàng. Vui lòng thử lại sau.';
      default:
        return error.message || 'Có lỗi xảy ra khi xử lý đơn hàng. Vui lòng thử lại.';
    }
  }
  if (error instanceof DOMException && error.name === 'AbortError') {
    return 'Thao tác đã bị hủy hoặc phiên làm việc đã thay đổi.';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Đã xảy ra lỗi không xác định khi thao tác với đơn hàng.';
}

function buildQueryString(params?: PaginationParams): string {
  if (!params) return '';
  const searchParams = new URLSearchParams();
  if (params.page !== undefined && params.page > 0) {
    searchParams.set('page', String(params.page));
  }
  if (params.limit !== undefined && params.limit > 0) {
    searchParams.set('limit', String(params.limit));
  }
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

export const ordersApi = {
  /**
   * Tạo đơn hàng mới từ giỏ hàng hoặc các sản phẩm được chọn
   * POST /orders
   */
  createOrder: async (addressId: string, productIds: string[]): Promise<Order> => {
    const sortedIds = [...productIds].sort().join(',');
    const guardKey = `order:create:${addressId}:${sortedIds}`;
    return withInFlightGuard(guardKey, async () => {
      const expectedGeneration = sessionGeneration();
      const res = await api<Order>('/orders', jsonBody({ addressId, productIds, paymentMethod: 'COD' }));
      assertSessionGeneration(expectedGeneration);
      return res;
    });
  },

  /**
   * Lấy danh sách các đơn hàng đã mua của tài khoản hiện tại
   * GET /orders
   */
  getOrders: async (page?: number, limit?: number): Promise<PaginatedResult<Order>> => {
    const qs = buildQueryString({ page, limit });
    return api<PaginatedResult<Order>>(`/orders${qs}`);
  },

  /**
   * Lấy chi tiết đơn hàng theo ID
   * GET /orders/:id
   */
  getOrder: async (id: string): Promise<Order> => {
    return api<Order>(`/orders/${encodeURIComponent(id)}`);
  },

  /**
   * Xác nhận kết quả nhận hàng (chấp nhận hoặc từ chối)
   * POST /orders/:id/sellers/:sellerId/inspection hoặc POST /orders/:id/inspection
   */
  inspectOrder: async (id: string, accepted: boolean, sellerId?: string): Promise<Order> => {
    const guardKey = `order:inspect:${id}:${sellerId ?? 'all'}`;
    return withInFlightGuard(guardKey, async () => {
      const expectedGeneration = sessionGeneration();
      const path = sellerId
        ? `/orders/${encodeURIComponent(id)}/sellers/${encodeURIComponent(sellerId)}/inspection`
        : `/orders/${encodeURIComponent(id)}/inspection`;
      const res = await api<Order>(path, jsonBody({ accepted }));
      assertSessionGeneration(expectedGeneration);
      return res;
    });
  },

  /**
   * Hủy đơn hàng hoặc nhóm hàng của người bán
   * POST /orders/:id/sellers/:sellerId/cancel hoặc POST /orders/:id/cancel
   */
  cancelOrder: async (id: string, sellerId?: string): Promise<Order> => {
    const guardKey = `order:cancel:${id}:${sellerId ?? 'all'}`;
    return withInFlightGuard(guardKey, async () => {
      const expectedGeneration = sessionGeneration();
      const path = sellerId
        ? `/orders/${encodeURIComponent(id)}/sellers/${encodeURIComponent(sellerId)}/cancel`
        : `/orders/${encodeURIComponent(id)}/cancel`;
      const res = await api<Order>(path, jsonBody({}));
      assertSessionGeneration(expectedGeneration);
      return res;
    });
  },

  /**
   * Lấy danh sách đơn hàng mà người dùng là người bán
   * GET /seller/orders
   */
  getSellerOrders: async (page?: number, limit?: number): Promise<PaginatedResult<SellerOrderSummary>> => {
    const qs = buildQueryString({ page, limit });
    return api<PaginatedResult<SellerOrderSummary>>(`/seller/orders${qs}`);
  },

  /**
   * Lấy chi tiết đơn bán kèm thông tin giao nhận
   * GET /seller/orders/:id
   */
  getSellerOrderDetail: async (id: string): Promise<SellerOrderDetailSummary> => {
    return api<SellerOrderDetailSummary>(`/seller/orders/${encodeURIComponent(id)}`);
  },

  /**
   * Thao tác xử lý đơn bán của người bán (ACCEPT, REJECT, SHIP, RECEIVE_RETURN)
   * POST /seller/orders/:id/action
   */
  sellerOrderAction: async (id: string, action: SellerOrderAction): Promise<SellerOrderActionResult> => {
    const guardKey = `seller:action:${id}:${action}`;
    return withInFlightGuard(guardKey, async () => {
      const expectedGeneration = sessionGeneration();
      const res = await api<SellerOrderActionResult>(
        `/seller/orders/${encodeURIComponent(id)}/action`,
        jsonBody({ action }),
      );
      assertSessionGeneration(expectedGeneration);
      return res;
    });
  },
};
