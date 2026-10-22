import type {
  TrustCardData,
  InspectionCriterionData,
} from "../../types/content";

export const escrowPillars: TrustCardData[] = [
  {
    id: "escrowPillars-1",
    icon: "lock_clock",
    step: "Trụ cột 01",
    title: "Ký quỹ Tạm giữ Tiền",
    description:
      " Khoản thanh toán được giữ an toàn tại tài khoản bảo chứng MamiHub 256-bit. Người bán chưa nhận tiền cho đến khi Mẹ nhận hàng & nhấn xác nhận ưng ý. ",
  },
  {
    id: "escrowPillars-2",
    icon: "biotech",
    step: "Trụ cột 02",
    title: "Khử khuẩn & Kiểm định",
    description:
      " Quy trình chiếu đèn UV diệt khuẩn 99.9% vi khuẩn, kiểm tra cơ khí (khung xe, chốt an toàn) và đánh giá độ hao mòn thực tế trước khi bàn giao. ",
  },
  {
    id: "escrowPillars-3",
    icon: "currency_exchange",
    step: "Trụ cột 03",
    title: "Đổi trả 48 Giờ 1 Chạm",
    description:
      " Nếu sản phẩm sai khác mô tả hay bé không chịu hợp tác, Mẹ chỉ cần bấm yêu cầu hoàn hàng. Shipper MamiHub tới lấy tận cửa, hoàn tiền 100% trong 2 giờ. ",
  },
];
export const inspectionCriteria: InspectionCriterionData[] = [
  {
    id: "inspectionCriteria-1",
    className:
      "px-2 py-0.2 rounded-full bg-surface-container-highest text-on-surface-variant font-label-sm text-label-sm",
    icon: "lock",
    title: " 1. Tem niêm phong MamiHub Shield ",
    badge: "Bảo vệ hàng giả",
    description:
      " Mẹ đã quan sát tem niêm phong bạc còn nguyên vẹn mép dán, không có dấu hiệu bóc tách trước khi mở lớp bọc màng khí tiệt trùng. ",
  },
  {
    id: "inspectionCriteria-2",
    className:
      "px-2 py-0.2 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm text-label-sm",
    icon: "stroller",
    title: " 2. Tình trạng ngoại quan sản phẩm ",
    badge: "Độ mới 95%",
    description:
      " Khung xe đẩy sơn phủ pastel nguyên vẹn, không móp méo; đệm lót êm ái thoáng khí Mamolu không ố vàng, khớp nối chắc chắn như mô tả. ",
  },
  {
    id: "inspectionCriteria-3",
    className:
      "px-2 py-0.2 rounded-full bg-surface-container-highest text-on-surface-variant font-label-sm text-label-sm",
    icon: "tune",
    title: " 3. Vận hành & Chức năng thực tế ",
    badge: "An toàn bé 3.9kg",
    description:
      " Bánh xe xoay 360 độ êm ái, hệ thống phanh sau đạp nhạy, cơ chế gập mở 1 chạm bằng 1 tay trơn tru không bị kẹt chốt. ",
  },
  {
    id: "inspectionCriteria-4",
    className:
      "px-2 py-0.2 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm text-label-sm",
    icon: "sanitizer",
    title: " 4. Vệ sinh & Khử trùng UV ",
    badge: "Tiệt trùng chuẩn y tế",
    description:
      " Khoang nằm thơm sạch không mùi lạ, kèm thẻ cam kết đã chiếu đèn UV-C 15 phút tại trạm trung chuyển MamiHub Hub trước khi chuyển đi. ",
  },
];
