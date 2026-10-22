import type { Review } from "../../types/review";

export const mockReviews: Review[] = [
  {
    id: "review-testimonial-1",
    authorId: "user-hoang-yen",
    rating: 5,
    content:
      ' "Bé nhà mình lớn nhanh quá, xe đẩy mua 4 triệu dùng đúng 5 tháng. Đăng lên MamiHub buổi sáng, trưa có mẹ ở quận kế bên qua bốc luôn, thanh toán siêu an tâm." ',
    createdAt: "2026-09-28T10:00:00+07:00",
  },
  {
    id: "review-testimonial-2",
    authorId: "user-010",
    rating: 5,
    content:
      ' "Thích nhất là tính năng đồng kiểm và xác minh danh tính. Mua đồ máy hút sữa và tiệt trùng dùng lướt tiết kiệm được hơn 50% chi phí mà máy sạch bong như mới." ',
    createdAt: "2026-09-28T10:00:00+07:00",
  },
  {
    id: "review-testimonial-3",
    authorId: "user-minh-hang",
    rating: 5,
    content:
      ' "Giao diện dễ thương, ấm áp mà không bị rối mắt. Mẹ bỉm vừa trông con vừa lướt tìm tòi đồ sơ sinh rất thoải mái. Rất ủng hộ cộng đồng mẹ Việt!" ',
    createdAt: "2026-09-28T10:00:00+07:00",
  },
  {
    id: "review-purchase-1",
    authorId: "user-mai-tram",
    productId: "product-review-001",
    sellerId: "user-thu-hang",
    rating: 5,
    content:
      ' "Mẹ Hằng đóng gói siêu kỹ lưỡng, bọc 3 lớp chống sốc và còn xịt thơm nước hoa em bé nữa. Ghế mới coong như hình chụp, giao qua MamiHub nhận trong 2 tiếng rất ưng ý ạ!" ',
    createdAt: "2026-09-18T15:00:00+07:00",
  },
  {
    id: "review-purchase-2",
    authorId: "user-lan-anh-review",
    productId: "product-review-002",
    sellerId: "user-thu-hang",
    rating: 5,
    content:
      ' "Rất thích các mẹ trên MamiHub vì ai cũng giữ gìn đồ cho con cẩn thận. Mẹ Hằng tư vấn nhiệt tình, ship đúng giờ bé mình chuẩn bị thức. Vote mẹ 5 sao tròn trĩnh!" ',
    createdAt: "2026-09-02T15:00:00+07:00",
  },
  {
    id: "review-purchase-3",
    authorId: "user-dau-dau",
    productId: "product-review-003",
    sellerId: "user-mai-anh",
    rating: 5,
    content:
      ' "Đồ của mẹ Mai Anh sạch sẽ thơm tho bất ngờ luôn! Đóng gói 3 lớp xốp cẩn thận, còn tặng kèm 1 bịch khăn ướt kháng khuẩn cho bé nhà mình nữa. Cảm ơn mom nhiều nhé!" ',
    createdAt: "2026-10-01T15:00:00+07:00",
  },
  {
    id: "review-purchase-4",
    authorId: "user-be-cam",
    productId: "product-review-004",
    sellerId: "user-mai-anh",
    rating: 5,
    content:
      ' "Giao hàng hỏa tốc trong 2 tiếng tại Cầu Giấy, máy hút sữa Medela còn nguyên seal phụ kiện, hướng dẫn nhiệt tình. Uy tín 100 điểm nha các mẹ." ',
    createdAt: "2026-09-29T15:00:00+07:00",
  },
];
export const mockTestimonialReviewIds: string[] = [
  "review-testimonial-1",
  "review-testimonial-2",
  "review-testimonial-3",
];
