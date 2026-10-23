import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service.js';
import { publicListingWhere } from '../listings/listings.service.js';
import type { CreateExchangeDto, ExchangeStateDto } from './exchange.dto.js';
import type { PaginationDto } from '../../common/pagination.dto.js';
import type { ExchangeStatus } from '../../generated/prisma/enums.js';
import { Prisma } from '../../generated/prisma/client.js';

export function assertExchangeTransition(current: ExchangeStatus, next: ExchangeStateDto['status'], actor: string, requester: string, owner: string): void {
  const canCancel = actor === requester || (current !== 'PENDING' && actor === owner);
  if (next === 'CANCELLED' ? !canCancel : actor !== owner) throw new ForbiddenException('Not authorized for this exchange action');
  const valid = current === 'PENDING' ? ['ACCEPTED', 'REJECTED', 'CANCELLED'].includes(next) : current === 'ACCEPTED' && ['COMPLETED', 'CANCELLED'].includes(next);
  if (!valid) throw new ConflictException('Invalid exchange transition');
}

@Injectable()
export class ExchangeService {
  constructor(private readonly db: PrismaService) {}
  private async mutate<T>(operation: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    try { return await this.db.$transaction(operation, { isolationLevel: 'Serializable' }); }
    catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2034', 'P2025'].includes(error.code)) throw new ConflictException('Exchange changed; reload before retrying');
      throw error;
    }
  }
  async create(userId: string, dto: CreateExchangeDto) {
    return this.mutate(async tx => {
      const product = await tx.listing.findFirst({ where: { ...publicListingWhere, id: dto.productId, listingType: 'FREE_EXCHANGE' } });
      if (!product) throw new NotFoundException('Free exchange listing not found');
      if (product.sellerId === userId) throw new ForbiddenException('Cannot request your own listing');
      if (!await tx.user.findFirst({ where: { id: userId, suspendedAt: null }, select: { id: true } })) throw new ForbiddenException('Requester unavailable');
      // Share the listing row with edits/moderation; a pending request allocates no stock.
      const available = await tx.listing.updateMany({ where: { ...publicListingWhere, id: product.id, listingType: 'FREE_EXCHANGE' }, data: { status: 'ACTIVE' } });
      if (available.count !== 1) throw new ConflictException('Listing unavailable');
      if (await tx.exchangeRequest.count({ where: { productId: product.id, status: 'ACCEPTED' } })) throw new ConflictException('Item already reserved');
      return tx.exchangeRequest.create({ data: { requesterId: userId, ...dto } });
    });
  }
  async list(userId: string, query: PaginationDto) {
    const where = { OR: [{ requesterId: userId }, { product: { sellerId: userId } }] };
    const [items, total] = await this.db.$transaction([
      this.db.exchangeRequest.findMany({ where, include: { product: { select: { name: true, sellerId: true } }, requester: { select: { id: true, name: true } } }, skip: (query.page - 1) * query.limit, take: query.limit, orderBy: { createdAt: 'desc' } }), this.db.exchangeRequest.count({ where }),
    ]);
    return { items, total, page: query.page, limit: query.limit };
  }
  async transition(userId: string, id: string, next: ExchangeStateDto['status']) {
    return this.mutate(async tx => {
      const request = await tx.exchangeRequest.findUnique({ where: { id }, include: { product: { include: { seller: true, category: true } }, requester: true } });
      if (!request) throw new NotFoundException('Exchange request not found');
      assertExchangeTransition(request.status, next, userId, request.requesterId, request.product.sellerId);
      if (request.status === 'ACCEPTED' && next === 'CANCELLED') {
        // Acceptance allocates no stock. Share the listing lock with completion/new acceptance,
        // retaining moderation state and never restoring stock or rejected requests.
        const locked = await tx.listing.updateMany({ where: { id: request.productId, status: request.product.status }, data: { status: request.product.status, updatedAt: request.product.updatedAt } });
        if (locked.count !== 1) throw new ConflictException('Listing changed; reload before retrying');
      }
      if (['ACCEPTED', 'COMPLETED'].includes(next)) {
        if (request.product.sellerId === request.requesterId) throw new ForbiddenException('Cannot exchange your own listing');
        if (request.product.listingType !== 'FREE_EXCHANGE' || request.product.status !== 'ACTIVE' || request.product.deletedAt || request.product.category.hidden || request.product.seller.suspendedAt || request.requester.suspendedAt) throw new ConflictException('Listing or participant unavailable');
        // Revalidate and lock before request CAS. Any later failure rolls back both rows.
        const available = await tx.listing.updateMany({ where: { ...publicListingWhere, id: request.productId, listingType: 'FREE_EXCHANGE', stock: request.product.stock },
          data: next === 'COMPLETED' ? { status: 'SOLD', stock: 0 } : { status: 'ACTIVE' } });
        if (available.count !== 1) throw new ConflictException('Listing changed; reload before retrying');
      }
      if (next === 'ACCEPTED' && await tx.exchangeRequest.count({ where: { productId: request.productId, status: 'ACCEPTED' } })) throw new ConflictException('Item already reserved');
      const changed = await tx.exchangeRequest.updateMany({ where: { id, status: request.status }, data: { status: next } });
      if (!changed.count) throw new ConflictException('Exchange request changed');
      if (next === 'ACCEPTED') await tx.exchangeRequest.updateMany({ where: { productId: request.productId, id: { not: id }, status: 'PENDING' }, data: { status: 'REJECTED' } });
      if (next === 'COMPLETED') {
        await tx.exchangeRequest.updateMany({ where: { productId: request.productId, status: 'PENDING' }, data: { status: 'REJECTED' } });
      }
      return tx.exchangeRequest.findUniqueOrThrow({ where: { id } });
    });
  }
}
