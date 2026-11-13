import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { VietnamLocationsService } from '../locations/vietnam-locations.service.js';
import { SubscriptionsService } from '../subscriptions/subscriptions.service.js';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service.js';
import { Prisma } from '../../generated/prisma/client.js';
import { productView } from '../../common/serializers.js';
import type { CreateListingDto, UpdateListingDto, ListingQueryDto } from './listings.dto.js';
import type { PaginationDto } from '../../common/pagination.dto.js';
import { normalizeListingMetadata } from './listing-metadata.js';
import type { OrderStatus } from '../../generated/prisma/enums.js';

// Only these item states prove that allocation has finished or was released.
const completedItemStatuses: OrderStatus[] = ['DELIVERED', 'CANCELLED'];

const conditionLabels = { NEW: 'Mới 100%', LIKE_NEW: 'Như mới', GOOD: 'Còn tốt', USED: 'Đã sử dụng' };
export const publicListingWhere: Prisma.ListingWhereInput = { status: 'ACTIVE', deletedAt: null, isPlanLocked: false, category: { hidden: false }, seller: { suspendedAt: null } };

export const BASIC_LISTING_LIMIT = 10;
export const PLUS_LISTING_LIMIT = 20;

export function getPlanListingLimit(plan: 'BASIC' | 'PLUS'): number {
  return plan === 'PLUS' ? PLUS_LISTING_LIMIT : BASIC_LISTING_LIMIT;
}

export interface ListingQuotaResponse {
  plan: 'BASIC' | 'PLUS';
  limit: number;
  used: number;
  remaining: number;
  canCreate: boolean;
  isGracePeriod?: boolean;
  daysRemaining?: number;
  graceDaysRemaining?: number;
  planExpiresAt?: string | null;
  planGracePeriodExpiresAt?: string | null;
  lockedListingsCount?: number;
}

@Injectable()
export class ListingsService {
  constructor(
    private readonly db: PrismaService,
    private readonly locations: VietnamLocationsService,
    private readonly subscriptions: SubscriptionsService,
  ) {}
  async list(query: ListingQueryDto) {
    if (query.min !== undefined && query.max !== undefined && query.min > query.max) throw new BadRequestException('Invalid price range');
    const where: Prisma.ListingWhereInput = {
      ...publicListingWhere,
      ...(query.search ? { OR: [{ name: { contains: query.search, mode: 'insensitive' } }, { description: { contains: query.search, mode: 'insensitive' } }, { brand: { contains: query.search, mode: 'insensitive' } }, { model: { contains: query.search, mode: 'insensitive' } }] } : {}),
      ...(query.category ? { AND: [{ OR: [{ categoryId: { in: query.category.split(',').filter(Boolean) } }, { category: { slug: { in: query.category.split(',').filter(Boolean) } } }] }] } : {}),
      ...(query.condition ? { condition: { in: query.condition } } : {}),
      ...(query.listingType ? { listingType: query.listingType } : {}),
      price: { gte: query.min, lte: query.max },
      ...(query.location ? { location: { contains: query.location, mode: 'insensitive' } } : {}),
      ...(query.provinceCode ? { provinceCode: query.provinceCode } : {}),
      ...(query.seller ? { sellerId: query.seller } : {}),
    };
    const orderBy: Prisma.ListingOrderByWithRelationInput[] = query.sort === 'price-asc' ? [{ price: 'asc' }, { id: 'asc' }] : query.sort === 'price-desc' ? [{ price: 'desc' }, { id: 'asc' }] : [{ createdAt: query.sort === 'oldest' ? 'asc' : 'desc' }, { id: 'asc' }];
    const [items, total] = await this.db.$transaction([
      this.db.listing.findMany({ where, orderBy, include: { images: true, seller: true }, skip: (query.page - 1) * query.limit, take: query.limit }),
      this.db.listing.count({ where }),
    ]);
    return { items: items.map(productView), total, page: query.page, limit: query.limit };
  }
  async get(id: string) {
    const product = await this.db.listing.findFirst({ where: { ...publicListingWhere, status: { in: ['ACTIVE', 'RESERVED', 'SOLD'] }, OR: [{ id }, { slug: id }] }, include: { images: true, seller: true } });
    if (!product) throw new NotFoundException('Listing not found');
    return productView(product);
  }
  async own(userId: string, query: PaginationDto) {
    const where = { sellerId: userId, deletedAt: null };
    const [items, total] = await this.db.$transaction([
      this.db.listing.findMany({ where, include: { images: true, seller: true }, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.limit, take: query.limit }), this.db.listing.count({ where }),
    ]);
    return { items: items.map(product => ({ ...productView(product), addressLine: product.addressLine })), total, page: query.page, limit: query.limit };
  }
  async quota(userId: string): Promise<ListingQuotaResponse> {
    const planStatus = await this.subscriptions.syncUserPlan(userId);
    const plan = planStatus.plan;
    const limit = getPlanListingLimit(plan);
    const used = await this.db.listing.count({
      where: {
        sellerId: userId,
        deletedAt: null,
        isPlanLocked: false,
        status: { notIn: ['SOLD', 'HIDDEN'] },
      },
    });
    const remaining = Math.max(0, limit - used);
    return {
      plan,
      limit,
      used,
      remaining,
      canCreate: used < limit,
      isGracePeriod: planStatus.isGracePeriod,
      daysRemaining: planStatus.daysRemaining,
      graceDaysRemaining: planStatus.graceDaysRemaining,
      planExpiresAt: planStatus.planExpiresAt,
      planGracePeriodExpiresAt: planStatus.planGracePeriodExpiresAt,
      lockedListingsCount: planStatus.lockedListingsCount,
    };
  }
  async save(userId: string, dto: CreateListingDto | UpdateListingDto, id?: string) {
    const input: UpdateListingDto = dto;
    if (dto.stock !== undefined && (!Number.isInteger(dto.stock) || dto.stock < 1 || dto.stock > 999)) throw new BadRequestException('Invalid available stock');
    if (id && dto.stock !== undefined && (!Number.isInteger(input.expectedStock) || input.expectedStock == null || input.expectedStock < 0)) throw new ConflictException('Reload the listing before updating available stock');
    if ((dto.provinceCode !== undefined) !== (dto.wardCode !== undefined)) throw new BadRequestException('Province and ward are required together');
    const structured = dto.provinceCode && dto.wardCode ? await this.locations.validate(dto.provinceCode, dto.wardCode) : undefined;
    const location = structured ? `${structured.wardName}, ${structured.provinceName}` : dto.location;
    return this.db.$transaction(async tx => {
      const previous = id ? await tx.listing.findFirst({ where: { id, sellerId: userId, deletedAt: null } }) : null;
      if (id && !previous) throw new NotFoundException('Listing not found');
      if (previous?.status === 'SOLD') throw new ConflictException('Sold listings cannot be edited');
      if (previous?.status === 'RESERVED') throw new ConflictException('Sản phẩm đang được giữ cho đơn hàng; chưa thể sửa tin.');
      if (previous && dto.stock !== undefined && previous.stock !== input.expectedStock) throw new ConflictException('Available stock changed; reload the listing');
      if (id && await tx.exchangeRequest.count({ where: { productId: id, status: 'ACCEPTED' } })) throw new ConflictException('Listing has an accepted exchange');
      const values = { ...previous, ...dto, ...(structured ? { ...structured, location } : {}) };
      const changingType = previous && values.listingType !== previous.listingType;
      if (changingType && await tx.orderItem.count({ where: { productId: id, status: { notIn: completedItemStatuses } } })) throw new ConflictException('Listing has allocated order items; transaction type cannot change');
      if (changingType && await tx.exchangeRequest.count({ where: { productId: id, status: { in: ['PENDING', 'ACCEPTED'] } } })) throw new ConflictException('Listing has open exchange requests; transaction type cannot change');
      if (!values.categoryId || !await tx.category.findFirst({ where: { id: values.categoryId, hidden: false } })) throw new BadRequestException('Invalid category');
      if (values.listingType === 'FREE_EXCHANGE' ? values.price !== 0 : !values.price || values.price <= 0) throw new BadRequestException('SALE requires positive price; FREE_EXCHANGE requires zero price');
      if (dto.originalPrice !== undefined && (typeof dto.originalPrice !== 'number' || dto.originalPrice < 0)) throw new BadRequestException('Original price must be non-negative');
      if ((!previous || dto.description !== undefined) && (typeof values.description !== 'string' || values.description.trim().length < 10)) throw new BadRequestException('Description must contain at least 10 characters');
      if ((values.ageMin == null) !== (values.ageMax == null) || (values.ageMin != null && values.ageMax != null && values.ageMin > values.ageMax)) throw new BadRequestException('Invalid age range');
      const uploads = dto.uploadIds ? await tx.upload.findMany({ where: { id: { in: dto.uploadIds }, ownerId: userId } }) : [];
      if (dto.uploadIds && uploads.length !== dto.uploadIds.length) throw new BadRequestException('Images must belong to the current user');
      const { uploadIds, expectedStock, ...data } = input;
      const generatedId = id ?? randomUUID();
      const prepared = { ...data, ...normalizeListingMetadata(values), ...(structured ? { ...structured, location } : {}), imageAlt: values.name, conditionDescription: values.condition ? conditionLabels[values.condition] : undefined, status: dto.status ?? 'PENDING', rejectionReason: null };
      const isActivatingHidden = previous && previous.status === 'HIDDEN';
      if (!previous || isActivatingHidden) {
        const planStatus = await this.subscriptions.syncUserPlan(userId);
        const limit = getPlanListingLimit(planStatus.plan);
        const activeCount = await tx.listing.count({
          where: {
            sellerId: userId,
            deletedAt: null,
            isPlanLocked: false,
            status: { notIn: ['SOLD', 'HIDDEN'] },
            ...(previous ? { id: { not: previous.id } } : {}),
          },
        });
        if (activeCount >= limit) {
          throw new BadRequestException(
            `Bạn đã đạt giới hạn ${limit} tin đăng của gói ${planStatus.plan === 'PLUS' ? 'Plus' : 'Cơ bản'}. Vui lòng xóa bớt tin không còn nhu cầu hoặc đánh dấu đã bán để tiếp tục đăng bài.`
          );
        }
      }
      let saved;
      if (previous) {
        const changed = await tx.listing.updateMany({ where: { id: generatedId, sellerId: userId, deletedAt: null, status: previous.status,
          ...(dto.stock !== undefined ? { stock: expectedStock } : {}),
          ...(changingType ? { orderItems: { none: { status: { notIn: completedItemStatuses } } }, exchanges: { none: { status: { in: ['PENDING', 'ACCEPTED'] } } } } : {}),
        }, data: prepared });
        if (changed.count !== 1) throw new ConflictException('Listing changed; reload before editing');
        saved = { id: generatedId };
      } else {
        if (!values.name || !values.location || !values.condition || !values.listingType || values.price == null || !uploadIds) throw new BadRequestException('Missing listing fields');
        saved = await tx.listing.create({ data: { ...prepared, id: generatedId, slug: generatedId, sellerId: userId, name: values.name, location: values.location, categoryId: values.categoryId, price: values.price, condition: values.condition, listingType: values.listingType, imageAlt: values.name, conditionDescription: conditionLabels[values.condition] } });
      }
      if (uploadIds) {
        await tx.listingImage.deleteMany({ where: { listingId: saved.id } });
        await tx.listingImage.createMany({ data: uploadIds.map((uploadId, sortOrder) => {
          const upload = uploads.find(image => image.id === uploadId);
          if (!upload) throw new BadRequestException('Invalid image');
          return { listingId: saved.id, uploadId, sortOrder, url: upload.url, publicId: upload.publicId };
        }) });
      }
      const product = await tx.listing.findUniqueOrThrow({ where: { id: saved.id }, include: { images: true, seller: true } });
      return { ...productView(product), addressLine: product.addressLine };
    }, { isolationLevel: 'Serializable' }).catch((error: unknown) => {
      // Never replay an absolute inventory edit after checkout or restock won.
      if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2034', 'P2025'].includes(error.code)) throw new ConflictException('Listing changed; reload before editing');
      throw error;
    });
  }
  async state(userId: string, id: string, status: 'SOLD' | 'HIDDEN') {
    const result = await this.db.listing.updateMany({ where: { id, sellerId: userId, deletedAt: null, status: status === 'SOLD' ? 'ACTIVE' : { not: 'SOLD' },
      ...(status === 'SOLD' ? { orderItems: { none: { status: { notIn: completedItemStatuses } } } } : {}),
      exchanges: { none: { status: 'ACCEPTED' } } }, data: { status, ...(status === 'SOLD' ? { stock: 0 } : {}) } });
    if (!result.count) throw new ConflictException('Listing unavailable for this action');
    return { message: 'Listing updated' };
  }
  async remove(userId: string, id: string) {
    const result = await this.db.listing.updateMany({ where: { id, sellerId: userId, deletedAt: null, exchanges: { none: { status: 'ACCEPTED' } } }, data: { deletedAt: new Date(), status: 'HIDDEN' } });
    if (!result.count) throw new NotFoundException('Listing not found or exchange in progress');
    return { message: 'Listing removed' };
  }
}
