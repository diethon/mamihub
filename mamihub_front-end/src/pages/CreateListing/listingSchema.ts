import { z } from "zod";
import { MAX_RECOMMENDED_AGE_MONTHS } from './listingAge';
import { USAGE_DURATIONS, LISTING_ACCESSORIES, WARRANTY_STATUSES } from '../../types/listingMetadata';
const optionalText = (max: number) => z.string().trim().max(max).transform(value => value || null);
const optionalDate = z.string().refine(value => !value || (/^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value), 'Ngày không hợp lệ.').transform(value => value || null);
const optionalAnswer = z.enum(['', 'YES', 'NO']).transform(value => value === '' ? null : value === 'YES');
const money = z
  .string()
  .trim()
  .refine(
    (value) => /^\d[\d.,\s]*$/.test(value) || value === "",
    "Nhập giá tiền hợp lệ, không dùng số âm.",
  )
  .transform((value) => Number(value.replace(/\D/g, "")))
  .pipe(z.number().min(0).max(1000000000));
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
  stock: z.number({ error: 'Nhập số lượng hợp lệ.' }).int('Số lượng phải là số nguyên.').min(1, 'Số lượng tối thiểu là 1.').max(999, 'Số lượng tối đa là 999.'),
  description: z.string().trim().min(10, "Mô tả cần ít nhất 10 ký tự."),
  provinceCode: z.string().regex(/^\d{2}$/, "Chọn tỉnh/thành phố"),
  wardCode: z.string().regex(/^\d{5}$/, "Chọn phường/xã"),
  addressLine: optionalText(300).optional(),
  city: z.string(),
  district: z.string(),
  allowInspection: z.boolean(),
  allowCod: z.boolean(),
  // Baby age recommendation, persisted as ageMin/ageMax; independent of usageDuration.
  ageMin: z.number({ error: 'Nhập số tháng hợp lệ.' }).int('Nhập số tháng nguyên.').min(0, 'Độ tuổi không được âm.').max(MAX_RECOMMENDED_AGE_MONTHS, 'Độ tuổi tối đa là 216 tháng (18 tuổi).'),
  ageMax: z.number({ error: 'Nhập số tháng hợp lệ.' }).int('Nhập số tháng nguyên.').min(0, 'Độ tuổi không được âm.').max(MAX_RECOMMENDED_AGE_MONTHS, 'Độ tuổi tối đa là 216 tháng (18 tuổi).'),
  brand: optionalText(100), model: optionalText(100),
  usageDuration: z.enum(['', ...USAGE_DURATIONS]).transform(value => value || null),
  hasDefects: z.boolean().nullable(), defectDescription: optionalText(1500),
  accessories: z.array(z.enum(LISTING_ACCESSORIES)).max(6), accessoriesOther: optionalText(300),
  warrantyStatus: z.enum(['', ...WARRANTY_STATUSES]).transform(value => value || null), warrantyExpiresAt: optionalDate,
  negotiable: z.boolean(), clothingSize: optionalText(50), material: optionalText(100),
  expiresAt: optionalDate, isSealed: optionalAnswer, quantityLabel: optionalText(50),
}).refine(value => value.listingType === 'FREE_EXCHANGE' ? value.price === 0 : value.price > 0, { path: ['price'], message: 'Tin bán cần giá lớn hơn 0; tin cho tặng cần giá 0đ.' })
  .refine(value => value.ageMin <= value.ageMax, { path: ['ageMax'], message: 'Độ tuổi đến phải lớn hơn hoặc bằng độ tuổi từ.' })
  .refine(value => value.hasDefects !== true || (value.defectDescription?.length ?? 0) >= 3, { path: ['defectDescription'], message: 'Mô tả khuyết điểm ít nhất 3 ký tự.' })
  .transform(value => ({ ...value, stock: value.listingType === 'FREE_EXCHANGE' ? 1 : value.stock, negotiable: value.listingType === 'SALE' && value.negotiable, defectDescription: value.hasDefects === true ? value.defectDescription : null, accessoriesOther: value.accessories.includes('OTHER') ? value.accessoriesOther : null, warrantyExpiresAt: value.warrantyStatus === 'ACTIVE' ? value.warrantyExpiresAt : null }));
export type ListingInput = z.input<typeof listingSchema>;
export type ListingValues = z.output<typeof listingSchema>;
