import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import type { CreateReportDto } from './reports.dto.js';
import { publicListingWhere } from '../listings/listings.service.js';
@Injectable()
export class ReportsService {
  constructor(private readonly db: PrismaService) {}
  async create(reporterId: string, dto: CreateReportDto) {
    if (Boolean(dto.productId) === Boolean(dto.userId)) throw new BadRequestException('Report exactly one listing or user');
    if (dto.productId && !await this.db.listing.findFirst({ where: { id: dto.productId, OR: [
      { ...publicListingWhere, status: { in: ['ACTIVE', 'RESERVED', 'SOLD'] } },
      // Transaction participants may report historical/hidden listings without making them public.
      { orderItems: { some: { order: { userId: reporterId } } } },
      { exchanges: { some: { requesterId: reporterId } } },
    ] }, select: { id: true } })) throw new NotFoundException('Listing not found');
    if (dto.userId && !await this.db.user.findUnique({ where: { id: dto.userId } })) throw new NotFoundException('User not found');
    return this.db.report.create({ data: { ...dto, reporterId } });
  }
}
