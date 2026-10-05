import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { PaginationDto } from '../../common/pagination.dto.js';
import { CheckoutDto } from '../cart/cart.dto.js';
import { InspectionDto } from './orders.dto.js';
import { OrdersService } from './orders.service.js';
@ApiTags('Orders') @ApiBearerAuth() @Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Post() create(@CurrentUser() user: AuthUser, @Body() dto: CheckoutDto) { return this.orders.create(user.id, dto); }
  @Get() list(@CurrentUser() user: AuthUser, @Query() query: PaginationDto) { return this.orders.list(user.id, query); }
  @Get(':id') get(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.orders.get(user.id, id); }
  @Post(':id/inspection') inspect(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: InspectionDto) { return this.orders.inspect(user.id, id, dto.accepted); }
}
@ApiTags('Seller orders') @ApiBearerAuth() @Controller('seller/orders')
export class SellerOrdersController {
  constructor(private readonly orders: OrdersService) {}
  @Get() list(@CurrentUser() user: AuthUser, @Query() query: PaginationDto) { return this.orders.sellerOrders(user.id, query); }
}
