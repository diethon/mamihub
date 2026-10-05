import type { ShippingAddress } from "../../types/order";

export const mockShippingAddresses: ShippingAddress[] = [
  {
    id: "address-thu-ha-home",
    userId: "user-thu-ha",
    recipientName: "Nguyễn Thị Thu Hà",
    phone: "0988234567",
    address:
      "Tòa S2.05 VinHomes Smart City, Phường Tây Mỗ, Quận Nam Từ Liêm, Hà Nội",
    label: "Địa chỉ nhà riêng (Có trẻ nhỏ)",
    instructions:
      "Shipper gọi trước 15 phút, không bấm chuông cửa to, nhẹ tay giao tận phòng.",
    quietHours: { startHour: 12, endHour: 14 },
  },
];
