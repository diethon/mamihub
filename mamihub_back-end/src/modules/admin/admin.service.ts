import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { productView, userView } from '../../common/serializers.js';
import { adminOrderView, financialOrderSelection } from '../../common/order-privacy.js';
import { Prisma, type User } from '../../generated/prisma/client.js';
import type { AdminUserQueryDto, AdminListingQueryDto, AdminReportQueryDto, AdminOrderQueryDto, AdminAuditQueryDto, AdminDateQueryDto, ModerateListingDto } from './admin.dto.js';
import { writeAdminAudit } from './admin-audit.js';
const userCounts = { select: { listings: { where: { deletedAt: null } }, orders: true, receivedReports: true } } as const;
function adminUser(user: User & { _count?: { listings: number; orders: number; receivedReports: number } }) {
  return { ...userView(user, true), suspended: Boolean(user.suspendedAt), listingCount: user._count?.listings ?? 0, orderCount: user._count?.orders ?? 0, reportCount: user._count?.receivedReports ?? 0 };
}
export function adminDateRange(query: Pick<AdminDateQueryDto, 'from' | 'to'>): Prisma.DateTimeFilter | undefined {
  const from = query.from ? new Date(query.from) : undefined;
  const to = query.to ? new Date(query.to) : undefined;
  if (to && query.to?.length === 10) to.setUTCHours(23, 59, 59, 999);
  if ((from && !Number.isFinite(from.getTime())) || (to && !Number.isFinite(to.getTime())) || (from && to && from > to)) throw new BadRequestException('Khoảng thời gian không hợp lệ.');
  return from || to ? { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } : undefined;
}
@Injectable()
export class AdminService {
  constructor(private readonly db: PrismaService) {}
  async stats() {
    const [users, listings, pendingListings, orders, pendingReports] = await this.db.$transaction([this.db.user.count(), this.db.listing.count({ where: { deletedAt: null } }), this.db.listing.count({ where: { status: 'PENDING', deletedAt: null } }), this.db.order.count(), this.db.report.count({ where: { status: { in: ['PENDING', 'PROCESSING'] } } })]);
    return { users, listings, pendingListings, orders, pendingReports };
  }
  async users(query: AdminUserQueryDto) {
    const where: Prisma.UserWhereInput = { ...(query.search?.trim() ? { OR: [{ name: { contains: query.search.trim(), mode: 'insensitive' } }, { email: { contains: query.search.trim(), mode: 'insensitive' } }] } : {}),
      ...(query.role ? { role: query.role } : {}), ...(query.accountStatus ? { suspendedAt: query.accountStatus === 'SUSPENDED' ? { not: null } : null } : {}), joinedAt: adminDateRange(query) };
    const [items, total] = await this.db.$transaction([this.db.user.findMany({ where, include: { _count: userCounts }, orderBy: [{ joinedAt: 'desc' }, {id: 'asc'}], skip: (query.page - 1) * query.limit, take: query.limit }), this.db.user.count({where})]);
    return { items: items.map(adminUser), total, page: query.page, limit: query.limit };
  }
  async user(id: string) {
    const user = await this.db.user.findUnique({ where: { id }, include: { _count: userCounts } });
    if (!user) throw new NotFoundException('Không tìm thấy tài khoản.');
    return adminUser(user);
  }
  async listings(query: AdminListingQueryDto) {
    const where: Prisma.ListingWhereInput = { deletedAt: null, ...(query.status ? { status: query.status } : {}), ...(query.search?.trim() ? { name: { contains: query.search.trim(), mode: 'insensitive' } } : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}), ...(query.sellerId ? { sellerId: query.sellerId } : {}), ...(query.listingType ? { listingType: query.listingType } : {}), createdAt: adminDateRange(query) };
    const [items, total] = await this.db.$transaction([this.db.listing.findMany({ where, include: { images: true, seller: true, category: true }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], skip: (query.page - 1) * query.limit, take: query.limit }), this.db.listing.count({ where })]);
    return { items: items.map(product => ({ ...productView(product), categoryName: product.category.name, seller: adminUser(product.seller) })), total, page: query.page, limit: query.limit };
  }
  async listing(id: string) {
    const product = await this.db.listing.findFirst({ where: { id, deletedAt: null }, include: { images: true, category: true, seller: { include: { _count: userCounts } }, _count: { select: { reports: true } } } });
    if (!product) throw new NotFoundException('Không tìm thấy tin đăng.');
    return { ...productView(product), categoryName: product.category.name, seller: adminUser(product.seller), reportCount: product._count.reports };
  }
  async orders(query: AdminOrderQueryDto) {
    const where: Prisma.OrderWhereInput = { ...(query.status ? { status: query.status } : {}), ...(query.userId ? { userId: query.userId } : {}), createdAt: adminDateRange(query),
      ...(query.search?.trim() ? { OR: [{ id: { contains: query.search.trim(), mode: 'insensitive' } }, { user: { name: { contains: query.search.trim(), mode: 'insensitive' } } }, { user: { email: { contains: query.search.trim(), mode: 'insensitive' } } }] } : {}) };
    const [items, total] = await this.db.$transaction([this.db.order.findMany({ where, select: { ...financialOrderSelection, user: { select: { id: true, name: true } } }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], skip: (query.page - 1) * query.limit, take: query.limit }), this.db.order.count({ where })]);
    return { items: items.map(adminOrderView), total, page: query.page, limit: query.limit };
  }
  async order(id: string) {
    const order = await this.db.order.findUnique({ where: { id }, select: { ...financialOrderSelection, user: { select: { id: true, name: true } } } });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng.');
    return adminOrderView(order);
  }
  async moderate(id: string, dto: ModerateListingDto, actorId?: string) {
    if (dto.status === 'REJECTED' && !dto.reason?.trim()) throw new BadRequestException('Rejection reason is required');
    return this.db.$transaction(async tx => {
      const product = await tx.listing.findFirst({ where: { id, deletedAt: null }, include: { category: true, seller: true, images: true } });
      if (!product) throw new NotFoundException('Listing not found');
      if (dto.status === 'ACTIVE' && (product.status !== 'PENDING' || product.stock <= 0 || product.category.hidden || product.seller.suspendedAt || !product.images.length)) throw new ConflictException('Listing is not eligible for approval');
      if (dto.status === 'REJECTED' && product.status !== 'PENDING') throw new ConflictException('Only pending listings can be rejected');
      // Moderation changes visibility, not a participant's exchange commitment.
      const result = await tx.listing.update({ where: { id }, data: { status: dto.status, rejectionReason: dto.status === 'REJECTED' ? dto.reason : null }, include: { images: true } });
      await writeAdminAudit(tx, actorId, dto.status === 'ACTIVE' ? 'APPROVE_LISTING' : dto.status === 'REJECTED' ? 'REJECT_LISTING' : 'HIDE_LISTING', 'LISTING', id, product.name, dto.reason);
      return productView(result);
    }, { isolationLevel: 'Serializable' }).catch((error: unknown) => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2034', 'P2025'].includes(error.code)) throw new ConflictException('Listing changed; reload before moderating');
      throw error;
    });
  }
  async suspend(actorId: string, id: string, suspended: boolean, reason?: string) {
    if (actorId === id) throw new BadRequestException('Cannot suspend your own admin account');
    return this.db.$transaction(async tx => {
      const user = await tx.user.findUnique({ where: { id } });
      if (!user) throw new NotFoundException('User not found');
      if (user.role === 'ADMIN') throw new BadRequestException('Admin account suspension is not supported');
      await tx.user.update({ where: { id }, data: { suspendedAt: suspended ? new Date() : null } });
      if (suspended) await tx.session.updateMany({ where: { userId: id }, data: { revokedAt: new Date() } });
      await writeAdminAudit(tx, actorId, suspended ? 'LOCK_USER' : 'UNLOCK_USER', 'USER', id, user.name, reason);
      return { id, suspended };
    });
  }
  async reports(query: AdminReportQueryDto) {
    const where: Prisma.ReportWhereInput = { ...(query.status ? { status: query.status } : {}), createdAt: adminDateRange(query), ...(query.userId ? { OR: [{ userId: query.userId }, { product: { sellerId: query.userId } }] } : {}) };
    const [items, total] = await this.db.$transaction([this.db.report.findMany({ where, include: { reporter: true, product: { select: { id: true, name: true, sellerId: true } }, user: true }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], skip: (query.page - 1) * query.limit, take: query.limit }), this.db.report.count({ where })]);
    return { items: items.map(({ reporter, user, ...report }) => ({ ...report, reporter: userView(reporter, true), targetUser: user ? adminUser(user) : null })), total, page: query.page, limit: query.limit };
  }
  async reviewReport(id: string, status: 'PROCESSING' | 'REVIEWED' | 'IGNORED', actorId?: string) {
    return this.db.$transaction(async tx => {
      const result = await tx.report.updateMany({ where: { id, status: { in: ['PENDING', 'PROCESSING'] } }, data: { status } });
      if (!result.count) throw new ConflictException('Báo cáo không tồn tại hoặc đã được xử lý.');
      await writeAdminAudit(tx, actorId, status === 'PROCESSING' ? 'PROCESS_REPORT' : 'RESOLVE_REPORT', 'REPORT', id, `Báo cáo #${id.slice(0, 8)}`);
      return { id, status };
    });
  }
  async report(id: string) {
    const report = await this.db.report.findUnique({ where: { id }, include: { reporter: true, product: { include: { images: true, seller: true, category: true } }, user: true } });
    if (!report) throw new NotFoundException('Không tìm thấy báo cáo.');
    const { reporter, user, product, ...fields } = report;
    return { ...fields, reporter: userView(reporter, true), targetUser: user ? adminUser(user) : null, product: product ? { ...productView(product), categoryName: product.category.name, seller: adminUser(product.seller) } : null };
  }
  async auditLogs(query: AdminAuditQueryDto) {
    const where: Prisma.AdminAuditLogWhereInput = { createdAt: adminDateRange(query), ...(query.actorId ? { actorId: query.actorId } : {}), ...(query.action ? { action: query.action } : {}),
      ...(query.targetType ? { targetType: query.targetType } : {}), ...(query.targetId ? { targetId: query.targetId } : {}),
      ...(query.search?.trim() ? { OR: [{ targetName: { contains: query.search.trim(), mode: 'insensitive' } }, { actorName: { contains: query.search.trim(), mode: 'insensitive' } }] } : {}) };
    const [items, total] = await this.db.$transaction([this.db.adminAuditLog.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (query.page - 1) * query.limit, take: query.limit }), this.db.adminAuditLog.count({ where })]);
    return { items, total, page: query.page, limit: query.limit };
  }
  async dashboard(days: number) {
    const now = new Date(); const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - days + 1));
    const [timeline, statuses, listings, users, reports, orders] = await this.db.$transaction([
      this.db.listing.groupBy({ by: ['createdAt'], where: { deletedAt: null, createdAt: { gte: start } }, _count: { _all: true } }),
      this.db.listing.groupBy({ by: ['status'], where: { deletedAt: null }, _count: { _all: true } }),
      this.db.listing.findMany({ where: { deletedAt: null }, orderBy: { createdAt: 'desc' }, take: 5, select: { id: true, name: true, createdAt: true } }),
      this.db.user.findMany({ orderBy: { joinedAt: 'desc' }, take: 5, select: { id: true, name: true, joinedAt: true } }),
      this.db.report.findMany({ orderBy: { createdAt: 'desc' }, take: 5, select: { id: true, createdAt: true, reason: true } }),
      this.db.order.findMany({ orderBy: { createdAt: 'desc' }, take: 5, select: { id: true, createdAt: true } }),
    ]);
    const daily = new Map<string, number>();
    for (const item of timeline) { const date = item.createdAt.toISOString().slice(0, 10); daily.set(date, (daily.get(date) ?? 0) + item._count._all); }
    const listingTimeline = Array.from({ length: days }, (_, i) => { const date = new Date(start.getTime() + i * 86400000).toISOString().slice(0, 10); return { date, count: daily.get(date) ?? 0 }; });
    const activities = [...listings.map(item => ({ id: `listing:${item.id}`, type: 'LISTING', title: `Tin đăng mới: ${item.name}`, date: item.createdAt.toISOString(), url: `/admin/listings/${item.id}` })),
      ...users.map(item => ({ id: `user:${item.id}`, type: 'USER', title: `Tài khoản mới: ${item.name}`, date: item.joinedAt.toISOString(), url: `/admin/users/${item.id}` })),
      ...reports.map(item => ({ id: `report:${item.id}`, type: 'REPORT', title: 'Báo cáo mới được gửi', date: item.createdAt.toISOString(), url: `/admin/reports/${item.id}` })),
      ...orders.map(item => ({ id: `order:${item.id}`, type: 'ORDER', title: `Đơn hàng mới #${item.id.slice(0, 8)}`, date: item.createdAt.toISOString(), url: `/admin/orders/${item.id}` }))].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
    return { listingTimeline, listingStatuses: statuses.map(item => ({ status: item.status, count: item._count._all })), activities, timezone: 'UTC' };
  }
}
