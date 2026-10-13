import { Body, Controller, Get, Param, Post, Query, Header } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { PaginationDto } from '../../common/pagination.dto.js';
import { CheckoutDto } from '../cart/cart.dto.js';
import { InspectionDto, SellerOrderActionDto } from './orders.dto.js';
import { OrdersService } from './orders.service.js';
import { assertNoCoupon } from '../../common/transaction-policy.js';
@ApiTags('Orders') @ApiBearerAuth() @Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Post() create(@CurrentUser() user: AuthUser, @Body() dto: CheckoutDto, @Query() query: Record<string, unknown>) { assertNoCoupon(query); return this.orders.create(user.id, dto); }
  @Get() list(@CurrentUser() user: AuthUser, @Query() query: PaginationDto) { return this.orders.list(user.id, query); }
  @Get(':id') get(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.orders.get(user.id, id); }
  @Post(':id/inspection') inspect(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: InspectionDto) { return this.orders.inspect(user.id, id, dto.accepted); }
  @Post(':id/sellers/:sellerId/inspection') inspectSeller(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('sellerId') sellerId: string, @Body() dto: InspectionDto) { return this.orders.inspect(user.id, id, dto.accepted, sellerId); }
  @Post(':id/cancel') cancel(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.orders.cancel(user.id, id); }
  @Post(':id/sellers/:sellerId/cancel') cancelSeller(@CurrentUser() user: AuthUser, @Param('id') id: string, @Param('sellerId') sellerId: string) { return this.orders.cancel(user.id, id, sellerId); }
}
@ApiTags('Seller orders') @ApiBearerAuth() @Controller('seller/orders')
export class SellerOrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Get() list(@CurrentUser() user: AuthUser, @Query() query: PaginationDto) { return this.orders.sellerOrders(user.id, query); }
  @Header('Cache-Control', 'no-store') @Get(':id') detail(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.orders.sellerDetail(user.id, id); }
  @Post(':id/action') action(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: SellerOrderActionDto) { return this.orders.sellerAction(user.id, id, dto.action); }
}
