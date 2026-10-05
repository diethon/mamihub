import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { productView } from '../../common/serializers.js';
import { publicListingWhere } from '../listings/listings.service.js';
@Injectable()
export class FavoritesService {
  constructor(private readonly db: PrismaService) {}
  async list(userId: string) {
    return (await this.db.favorite.findMany({ where: { userId, product: publicListingWhere }, include: { product: { include: { images: true, seller: true } } } })).map(row => productView(row.product));
  }
  async add(userId: string, productId: string) {
    if (!await this.db.listing.findFirst({ where: { id: productId, ...publicListingWhere } })) throw new NotFoundException('Listing not found');
    await this.db.favorite.upsert({ where: { userId_productId: { userId, productId } }, create: { userId, productId }, update: {} });
    return { productId };
  }
  async remove(userId: string, productId: string) { await this.db.favorite.deleteMany({ where: { userId, productId } }); return { message: 'Favorite removed' }; }
}
