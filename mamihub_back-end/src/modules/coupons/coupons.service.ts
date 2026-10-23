import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { Coupon, Prisma } from '../../generated/prisma/client.js';
import type { CreateCouponDto, UpdateCouponDto, CouponQueryDto } from './coupons.dto.js';
import { writeAdminAudit } from '../admin/admin-audit.js';
import { adminDateRange } from '../admin/admin.service.js';

export function couponStatus(coupon: Pick<Coupon, 'status' | 'startAt' | 'endAt'>, now = new Date()) {
  if (coupon.status === 'DRAFT' || coupon.status === 'DISABLED') return coupon.status;
  return now >= coupon.endAt ? 'EXPIRED' : now < coupon.startAt ? 'SCHEDULED' : 'ACTIVE';
}
export function couponDiscount(coupon: Pick<Coupon, 'discountType' | 'discountValue' | 'maxDiscountAmount'>, subtotal: number) {
  const value = coupon.discountType === 'PERCENTAGE' ? Math.floor(subtotal * coupon.discountValue / 100) : coupon.discountValue;
  return Math.max(0, Math.min(subtotal, value, coupon.maxDiscountAmount ?? subtotal));
}
const view = (coupon: Coupon) => ({ ...coupon, status: couponStatus(coupon), scope: 'GLOBAL' as const });
export async function serializable<T>(db: PrismaService, operation: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try { return await db.$transaction(operation, { isolationLevel: 'Serializable' }); }
    catch (error) { if (!error || typeof error !== 'object' || !('code' in error) || error.code !== 'P2034') throw error; }
  }
  throw new ConflictException('Dữ liệu vừa thay đổi. Vui lòng thử lại.');
}
@Injectable()
export class CouponsService {
  constructor(private readonly db: PrismaService) {}
  async list(query: CouponQueryDto) {
    const now = new Date(); const status = query.status;
    const effective: Prisma.CouponWhereInput = status === 'ACTIVE' ? { status: 'ACTIVE', startAt: { lte: now }, endAt: { gt: now } } : status === 'SCHEDULED' ? { status: 'ACTIVE', startAt: { gt: now } } : status === 'EXPIRED' ? { status: 'ACTIVE', endAt: { lte: now } } : status ? { status } : {};
    const range = adminDateRange(query);
    const where: Prisma.CouponWhereInput = { sourceType: 'PLATFORM', ...effective, ...(query.discountType ? { discountType: query.discountType } : {}),
      ...(query.search?.trim() ? { OR: [{ code: { contains: query.search.trim(), mode: 'insensitive' } }, { name: { contains: query.search.trim(), mode: 'insensitive' } }] } : {}),
      ...(range ? { AND: [{ endAt: range.gte ? { gte: range.gte } : undefined }, { startAt: range.lte ? { lte: range.lte } : undefined }] } : {}) };
    const [items, total] = await this.db.$transaction([this.db.coupon.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], skip: (query.page - 1) * query.limit, take: query.limit }), this.db.coupon.count({ where })]);
    return { items: items.map(view), total, page: query.page, limit: query.limit };
  }
  async get(id: string) { const coupon = await this.db.coupon.findUnique({ where: { id } }); if (!coupon || coupon.sourceType !== 'PLATFORM') throw new NotFoundException('Không tìm thấy mã giảm giá.'); return view(coupon); }
  validate(coupon: Pick<Coupon, 'discountType' | 'discountValue' | 'maxDiscountAmount' | 'startAt' | 'endAt' | 'usageLimit' | 'usageLimitPerUser'>) {
    if (!(coupon.endAt > coupon.startAt)) throw new BadRequestException('Ngày kết thúc phải sau ngày bắt đầu.');
    if (coupon.discountType === 'PERCENTAGE' && (coupon.discountValue > 100 || !coupon.maxDiscountAmount)) throw new BadRequestException('Giảm phần trăm phải từ 1–100% và có số tiền giảm tối đa.');
    if (coupon.discountType === 'FIXED_AMOUNT' && coupon.maxDiscountAmount != null) throw new BadRequestException('Mức giảm tối đa chỉ áp dụng cho ưu đãi phần trăm.');
    if (coupon.usageLimit && coupon.usageLimitPerUser && coupon.usageLimitPerUser > coupon.usageLimit) throw new BadRequestException('Giới hạn mỗi người không được lớn hơn tổng lượt sử dụng.');
  }
  async create(actorId: string, dto: CreateCouponDto) {
    const data = { name: dto.name.trim(), sourceType: 'PLATFORM' as const, code: dto.code.trim().toUpperCase(), discountType: dto.discountType, discountValue: dto.discountValue, minOrderAmount: dto.minOrderAmount, targetType: dto.targetType, status: dto.status, startAt: new Date(dto.startAt), endAt: new Date(dto.endAt), maxDiscountAmount: dto.maxDiscountAmount ?? null, usageLimit: dto.usageLimit ?? null, usageLimitPerUser: dto.usageLimitPerUser ?? null };
    this.validate(data);
    return serializable(this.db, async tx => { const coupon = await tx.coupon.create({ data }); await writeAdminAudit(tx, actorId, 'CREATE_COUPON', 'COUPON', coupon.id, coupon.code); return view(coupon); });
  }
  async update(actorId: string, id: string, dto: UpdateCouponDto) {
    return serializable(this.db, async tx => {
      const old = await tx.coupon.findUnique({ where: { id } }); if (!old || old.sourceType !== 'PLATFORM') throw new NotFoundException('Không tìm thấy mã giảm giá.');
      const { startAt, endAt, ...fields } = dto;
      for (const [key, value] of Object.entries(dto)) if (value === null && !['maxDiscountAmount', 'usageLimit', 'usageLimitPerUser'].includes(key)) throw new BadRequestException('Không được để trống thông tin bắt buộc của mã.');
      const data = { ...fields, ...(dto.code ? { code: dto.code.trim().toUpperCase() } : {}), ...(startAt ? { startAt: new Date(startAt) } : {}), ...(endAt ? { endAt: new Date(endAt) } : {}) };
      const candidate = { ...old, ...data };
      this.validate(candidate);
      if (old.usedCount > 0 && Object.entries(data).some(([key, value]) => {
        if (key === 'name' || key === 'status') return false;
        const original = old[key as keyof Coupon]; return original instanceof Date && value instanceof Date ? original.getTime() !== value.getTime() : original !== value;
      })) throw new ConflictException('Mã đã được sử dụng: chỉ được sửa tên hoặc bật/tắt, không đổi điều kiện và giá trị ưu đãi.');
      const result = await tx.coupon.update({ where: { id }, data });
      await writeAdminAudit(tx, actorId, dto.status === 'DISABLED' ? 'DISABLE_COUPON' : 'UPDATE_COUPON', 'COUPON', id, result.code);
      return view(result);
    });
  }
  async eligible(tx: Prisma.TransactionClient, userId: string, code: string, subtotal: number) {
    const coupon = await tx.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
    if (!coupon || coupon.sourceType !== 'PLATFORM' || couponStatus(coupon) !== 'ACTIVE') throw new BadRequestException('Mã giảm giá chưa hoạt động hoặc đã hết hạn.');
    if (subtotal < coupon.minOrderAmount) throw new BadRequestException('Đơn hàng chưa đạt giá trị tối thiểu của mã giảm giá.');
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) throw new ConflictException('Mã giảm giá đã hết lượt sử dụng.');
    if (coupon.usageLimitPerUser !== null && await tx.couponRedemption.count({ where: { couponId: coupon.id, userId, order: { status: { not: 'CANCELLED' } } } }) >= coupon.usageLimitPerUser) throw new ConflictException('Bạn đã sử dụng hết lượt của mã này.');
    if (coupon.targetType === 'NEW_USERS' && await tx.order.count({ where: { userId, status: { not: 'CANCELLED' } } })) throw new BadRequestException('Mã chỉ dành cho người dùng chưa có đơn hàng.');
    const discountAmount = couponDiscount(coupon, subtotal);
    if (!discountAmount) throw new BadRequestException('Mã không tạo giá trị giảm cho đơn hàng hiện tại.');
    return { coupon, discountAmount };
  }
}
