import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { CartService } from './cart.service.js';
import { CartItemDto, QuoteDto } from './cart.dto.js';
import { assertNoCoupon } from '../../common/transaction-policy.js';
@ApiTags('Cart') @ApiBearerAuth() @Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}
  @Get() get(@CurrentUser() user: AuthUser) { return this.cart.get(user.id); }
  @Put('items/:id') put(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: CartItemDto) { return this.cart.put(user.id, id, dto.quantity); }
  @Delete('items/:id') remove(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.cart.remove(user.id, id); }
  @Post('quote') @HttpCode(200) quote(@CurrentUser() user: AuthUser, @Body() dto: QuoteDto, @Query() query: Record<string, unknown>) { assertNoCoupon(query); return this.cart.quote(user.id, dto.productIds); }
}
