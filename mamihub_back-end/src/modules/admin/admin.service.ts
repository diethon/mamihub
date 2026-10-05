import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { productView, userView } from '../../common/serializers.js';
import type { PaginationDto } from '../../common/pagination.dto.js';
import type { Prisma } from '../../generated/prisma/client.js';
import type { AdminUserQueryDto, AdminListingQueryDto, ModerateListingDto } from './admin.dto.js';
@Injectable()
export class AdminService {
  constructor(private readonly db: PrismaService) {}
  async stats() {
    const [users, listings, pendingListings, orders, pendingReports] = await this.db.$transaction([this.db.user.count(), this.db.listing.count({ where: { deletedAt: null } }), this.db.listing.count({ where: { status: 'PENDING', deletedAt: null } }), this.db.order.count(), this.db.report.count({ where: { status: 'PENDING' } })]);
    return { users, listings, pendingListings, orders, pendingReports };
  }
  async users(query: AdminUserQueryDto) {
    const where: Prisma.UserWhereInput = query.search?.trim() ? { OR: [{ name: { contains: query.search.trim(), mode: 'insensitive' } }, { email: { contains: query.search.trim(), mode: 'insensitive' } }] } : {};
    const [items, total] = await this.db.$transaction([this.db.user.findMany({ where, orderBy: [{ joinedAt: 'desc' }, {id: 'asc'}], skip: (query.page - 1) * query.limit, take: query.limit }), this.db.user.count({where})]);
    return { items: items.map(user => ({ ...userView(user, true), suspended: Boolean(user.suspendedAt) })), total, page: query.page, limit: query.limit };
  }
  async listings(query: AdminListingQueryDto) {
    const where = { deletedAt: null, ...(query.status ? { status: query.status } : {}) };
    const [items, total] = await this.db.$transaction([this.db.listing.findMany({ where, include: { images: true }, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.limit, take: query.limit }), this.db.listing.count({ where })]);
    return { items: items.map(product => ({ ...productView(product), rejectionReason: product.rejectionReason })), total, page: query.page, limit: query.limit };
  }
  async moderate(id: string, dto: ModerateListingDto) {
    if (dto.status === 'REJECTED' && !dto.reason?.trim()) throw new BadRequestException('Rejection reason is required');
    return this.db.$transaction(async tx => {
      const product = await tx.listing.findFirst({ where: { id, deletedAt: null }, include: { category: true, seller: true, images: true } });
      if (!product) throw new NotFoundException('Listing not found');
      if (dto.status === 'ACTIVE' && (product.status !== 'PENDING' || product.stock <= 0 || product.category.hidden || product.seller.suspendedAt || !product.images.length)) throw new ConflictException('Listing is not eligible for approval');
      if (dto.status === 'REJECTED' && product.status !== 'PENDING') throw new ConflictException('Only pending listings can be rejected');
      if (dto.status === 'HIDDEN') await tx.exchangeRequest.updateMany({ where: { productId: id, status: { in: ['PENDING', 'ACCEPTED'] } }, data: { status: 'REJECTED' } });
      return productView(await tx.listing.update({ where: { id }, data: { status: dto.status, rejectionReason: dto.status === 'REJECTED' ? dto.reason : null }, include: { images: true } }));
    }, { isolationLevel: 'Serializable' });
  }
  async suspend(actorId: string, id: string, suspended: boolean) {
    if (actorId === id) throw new BadRequestException('Cannot suspend your own admin account');
    return this.db.$transaction(async tx => {
      const user = await tx.user.findUnique({ where: { id } });
      if (!user) throw new NotFoundException('User not found');
      if (user.role === 'ADMIN') throw new BadRequestException('Admin account suspension is not supported');
      await tx.user.update({ where: { id }, data: { suspendedAt: suspended ? new Date() : null } });
      if (suspended) await tx.session.updateMany({ where: { userId: id }, data: { revokedAt: new Date() } });
      return { id, suspended };
    });
  }
  async reports(query: PaginationDto) {
    const [items, total] = await this.db.$transaction([this.db.report.findMany({ orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.limit, take: query.limit }), this.db.report.count()]);
    return { items, total, page: query.page, limit: query.limit };
  }
  reviewReport(id: string, status: 'REVIEWED' | 'IGNORED') { return this.db.report.update({ where: { id }, data: { status } }); }
}
