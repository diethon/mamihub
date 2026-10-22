import type { Order, Shipment } from "../../types/order";
import { mockCheckoutTotals } from "./cart";

export const mockOrders: Order[] = [
  {
    id: "MB-89240185",
    userId: "user-thu-ha",
    addressId: "address-thu-ha-home",
    createdAt: "2026-10-02T14:35:00+07:00",
    status: "PROCESSING",
    paymentMethod: "ESCROW_QR",
    items: [
      { productId: "product-aprica-karoon", quantity: 1, unitPrice: 1450000 },
      { productId: "product-nous-cart", quantity: 1, unitPrice: 185000 },
      { productId: "product-mamalove-cart", quantity: 1, unitPrice: 420000 },
    ],
    totals: mockCheckoutTotals,
    shipmentIds: ["shipment-express", "shipment-standard"],
  },
];
export const mockShipments: Shipment[] = [
  {
    id: "shipment-express",
    orderId: "MB-89240185",
    sellerId: "user-thu-hang",
    productIds: ["product-aprica-karoon"],
    service: "EXPRESS",
    trackingCode: "MC-EXP-77291",
    fee: 35000,
    estimatedDelivery: {
      startAt: "2026-10-03T09:00:00+07:00",
      endAt: "2026-10-03T10:30:00+07:00",
    },
    events: [
      {
        id: "event-exp-1",
        status: "CONFIRMED",
        occurredAt: "2026-10-02T14:35:00+07:00",
        description:
          "Hệ thống đã gửi thông báo xác nhận và tạo mã đóng gói vô trùng cho người bán.",
        estimated: false,
      },
      {
        id: "event-exp-2",
        status: "PROCESSING",
        occurredAt: "2026-10-02T14:40:00+07:00",
        description:
          "Mẹ Thu Hằng đang khử trùng đồ dùng bằng tia UV & bọc màng khí chống sốc 3 lớp.",
        estimated: false,
      },
      {
        id: "event-exp-3",
        status: "PICKUP",
        occurredAt: "2026-10-02T16:00:00+07:00",
        description:
          "Tài xế chuyên biệt vận chuyển đồ dùng em bé nhận hàng tại nhà người bán.",
        estimated: true,
      },
      {
        id: "event-exp-4",
        status: "DELIVERY",
        occurredAt: "2026-10-03T09:00:00+07:00",
        description:
          "Shipper giao đến Tòa S2.05 VinHomes, mẹ kiểm tra xe đẩy ưng ý mới hoàn tất.",
        estimated: true,
      },
    ],
  },
  {
    id: "shipment-standard",
    orderId: "MB-89240185",
    sellerId: "user-mai-anh",
    productIds: ["product-nous-cart", "product-mamalove-cart"],
    service: "STANDARD",
    trackingCode: "MC-STD-33984",
    fee: 25000,
    estimatedDelivery: {
      startAt: "2026-10-03T14:30:00+07:00",
      endAt: "2026-10-03T17:00:00+07:00",
    },
    events: [
      {
        id: "event-std-1",
        status: "CONFIRMED",
        occurredAt: "2026-10-02T14:35:00+07:00",
        description: "Người bán đã bấm xác nhận gói hàng sẵn sàng.",
        estimated: false,
      },
      {
        id: "event-std-2",
        status: "PROCESSING",
        occurredAt: "2026-10-02T14:45:00+07:00",
        description:
          "Đóng gói trong túi zip vô trùng MamiHub Seal kèm thư tay hướng dẫn sử dụng máy hâm sữa.",
        estimated: false,
      },
      {
        id: "event-std-3",
        status: "PICKUP",
        occurredAt: "2026-10-02T18:00:00+07:00",
        description: "Tập kết về trung tâm phân loại điều phối Tây Mỗ.",
        estimated: true,
      },
      {
        id: "event-std-4",
        status: "DELIVERY",
        occurredAt: "2026-10-03T15:00:00+07:00",
        description:
          "Kiểm tra vải organic Nous và cắm điện thử máy hâm sữa trước khi nhận.",
        estimated: true,
      },
    ],
  },
];
