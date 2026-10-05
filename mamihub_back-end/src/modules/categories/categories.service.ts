import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { publicListingWhere } from '../listings/listings.service.js';
import type { CreateCategoryDto, UpdateCategoryDto } from './categories.dto.js';
@Injectable()
export class CategoriesService {
  constructor(private readonly db: PrismaService) {}
  async list(admin = false) {
    const categories = await this.db.category.findMany({ where: admin ? {} : { hidden: false }, orderBy: { name: 'asc' }, include: { _count: { select: { listings: { where: publicListingWhere } } } } });
    return categories.map(({ _count, ...category }) => ({ ...category, listingCount: _count.listings }));
  }
  create(dto: CreateCategoryDto) { return this.db.category.create({ data: dto }); }
  update(id: string, dto: UpdateCategoryDto) { return this.db.category.update({ where: { id }, data: dto }); }
}
