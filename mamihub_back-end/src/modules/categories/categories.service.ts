import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { publicListingWhere } from '../listings/listings.service.js';
import type { CreateCategoryDto, UpdateCategoryDto } from './categories.dto.js';
import { writeAdminAudit } from '../admin/admin-audit.js';
@Injectable()
export class CategoriesService {
  constructor(private readonly db: PrismaService) {}
  async list(admin = false) {
    const categories = await this.db.category.findMany({ where: admin ? {} : { hidden: false }, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], include: { _count: { select: { listings: { where: publicListingWhere } } } } });
    return categories.map(({ _count, ...category }) => ({ ...category, listingCount: _count.listings }));
  }
  create(dto: CreateCategoryDto, actorId?: string) { return this.db.$transaction(async tx => { const result = await tx.category.create({ data: dto }); await writeAdminAudit(tx, actorId, 'CREATE_CATEGORY', 'CATEGORY', result.id, result.name); return result; }); }
  update(id: string, dto: UpdateCategoryDto, actorId?: string) { return this.db.$transaction(async tx => { const result = await tx.category.update({ where: { id }, data: dto }); await writeAdminAudit(tx, actorId, dto.hidden ? 'DISABLE_CATEGORY' : 'UPDATE_CATEGORY', 'CATEGORY', id, result.name); return result; }); }
}
