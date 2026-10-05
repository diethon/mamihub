import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { publicListingWhere } from '../listings/listings.service.js';
import type { CreateExchangeDto, ExchangeStateDto } from './exchange.dto.js';
import type { PaginationDto } from '../../common/pagination.dto.js';
import type { ExchangeStatus } from '../../generated/prisma/enums.js';

export function assertExchangeTransition(current: ExchangeStatus, next: ExchangeStateDto['status'], actor: string, requester: string, owner: string): void {
  if (next === 'CANCELLED' ? actor !== requester : actor !== owner) throw new ForbiddenException('Not authorized for this exchange action');
  const valid = current === 'PENDING' ? ['ACCEPTED', 'REJECTED', 'CANCELLED'].includes(next) : current === 'ACCEPTED' && next === 'COMPLETED';
  if (!valid) throw new ConflictException('Invalid exchange transition');
}

@Injectable()
export class ExchangeService {
  constructor(private readonly db: PrismaService) {}
  async create(userId: string, dto: CreateExchangeDto) {
    return this.db.$transaction(async tx => {
      const product = await tx.listing.findFirst({ where: { ...publicListingWhere, id: dto.productId, listingType: 'FREE_EXCHANGE' } });
      if (!product) throw new NotFoundException('Free exchange listing not found');
      if (product.sellerId === userId) throw new ForbiddenException('Cannot request your own listing');
      if (await tx.exchangeRequest.count({ where: { productId: product.id, status: 'ACCEPTED' } })) throw new ConflictException('Item already reserved');
      return tx.exchangeRequest.create({ data: { requesterId: userId, ...dto } });
    }, { isolationLevel: 'Serializable' });
  }
  async list(userId: string, query: PaginationDto) {
    const where = { OR: [{ requesterId: userId }, { product: { sellerId: userId } }] };
    const [items, total] = await this.db.$transaction([
      this.db.exchangeRequest.findMany({ where, include: { product: { select: { name: true, sellerId: true } }, requester: { select: { id: true, name: true } } }, skip: (query.page - 1) * query.limit, take: query.limit, orderBy: { createdAt: 'desc' } }), this.db.exchangeRequest.count({ where }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }
  async transition(userId: string, id: string, next: ExchangeStateDto['status']) {
    return this.db.$transaction(async tx => {
      const request = await tx.exchangeRequest.findUnique({ where: { id }, include: { product: { include: { seller: true, category: true } }, requester: true } });
      if (!request) throw new NotFoundException('Exchange request not found');
      assertExchangeTransition(request.status, next, userId, request.requesterId, request.product.sellerId);
      if (['ACCEPTED', 'COMPLETED'].includes(next) && (request.product.status !== 'ACTIVE' || request.product.deletedAt || request.product.category.hidden || request.product.seller.suspendedAt || request.requester.suspendedAt)) throw new ConflictException('Listing or participant unavailable');
      if (next === 'ACCEPTED' && await tx.exchangeRequest.count({ where: { productId: request.productId, status: 'ACCEPTED' } })) throw new ConflictException('Item already reserved');
      const changed = await tx.exchangeRequest.updateMany({ where: { id, status: request.status }, data: { status: next } });
      if (!changed.count) throw new ConflictException('Exchange request changed');
      if (next === 'ACCEPTED') await tx.exchangeRequest.updateMany({ where: { productId: request.productId, id: { not: id }, status: 'PENDING' }, data: { status: 'REJECTED' } });
      if (next === 'COMPLETED') {
        await tx.listing.update({ where: { id: request.productId }, data: { status: 'SOLD', stock: 0 } });
        await tx.exchangeRequest.updateMany({ where: { productId: request.productId, status: 'PENDING' }, data: { status: 'REJECTED' } });
      }
      return tx.exchangeRequest.findUniqueOrThrow({ where: { id } });
    }, { isolationLevel: 'Serializable' });
  }
}
