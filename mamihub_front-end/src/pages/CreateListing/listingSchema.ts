import { z } from "zod";
const money = z
  .string()
  .trim()
  .refine(
    (value) => /^\d[\d.,\s]*$/.test(value) || value === "",
    "Nhập giá tiền hợp lệ, không dùng số âm.",
  )
  .transform((value) => Number(value.replace(/\D/g, "")))
  .pipe(z.number().min(0).max(100000000));
export const listingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(5, "Tên sản phẩm cần ít nhất 5 ký tự.")
    .max(100, "Tên tối đa 100 ký tự."),
  categoryId: z.string().min(1, "Chọn danh mục."),
  condition: z.enum(["NEW", "LIKE_NEW", "GOOD", "USED"]),
  listingType: z.enum(['SALE', 'FREE_EXCHANGE']),
  price: money,
  originalPrice: money,
  description: z.string().trim().min(10, "Mô tả cần ít nhất 10 ký tự."),
  provinceCode: z.string().regex(/^\d{2}$/, "Chọn tỉnh/thành phố"),
  wardCode: z.string().regex(/^\d{5}$/, "Chọn phường/xã"),
  city: z.string(),
  district: z.string(),
  allowInspection: z.boolean(),
  allowCod: z.boolean(),
  ageRange: z.enum(["NEWBORN", "INFANT", "OLDER"]),
}).refine(value => value.listingType === 'FREE_EXCHANGE' ? value.price === 0 : value.price > 0, { path: ['price'], message: 'Tin bán cần giá lớn hơn 0; tin cho tặng cần giá 0đ.' });
export type ListingInput = z.input<typeof listingSchema>;
export type ListingValues = z.output<typeof listingSchema>;
