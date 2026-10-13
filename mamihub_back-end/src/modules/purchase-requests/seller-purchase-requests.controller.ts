import { BadRequestException, Body, Controller, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, JwtAuthGuard, type AuthUser } from '../../common/auth.js';
import { PaginationDto } from '../../common/pagination.dto.js';
import { PurchaseQuotesService } from './purchase-quotes.service.js';
import { RevisionDto, SellerQuoteDto } from './purchase-quotes.dto.js';
import { PurchaseAcceptanceService } from './purchase-acceptance.service.js';
import { SellerAcceptDto } from './purchase-acceptance.dto.js';

@ApiTags('Seller purchase requests') @ApiBearerAuth() @UseGuards(JwtAuthGuard) @Controller('seller/purchase-requests')
export class SellerPurchaseRequestsController {
  constructor(private readonly quotes: PurchaseQuotesService, private readonly acceptance: PurchaseAcceptanceService) {}
  @Post(':id/accept') @HttpCode(200) accept(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: SellerAcceptDto, @Query() query: Record<string, unknown>) {
    if (Object.keys(query).length) throw new BadRequestException('Unsupported purchase query');
    return this.acceptance.accept(actor, id, dto);
  }
  @Get() list(@CurrentUser() actor: AuthUser, @Query() dto: PaginationDto) { return this.quotes.sellerList(actor, dto.page, dto.limit); }
  @Get(':id') detail(@CurrentUser() actor: AuthUser, @Param('id') id: string) { return this.quotes.detail(actor, id, 'seller'); }
  @Post(':id/reject') @HttpCode(200) reject(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: RevisionDto, @Query() query: Record<string, unknown>) {
    if (Object.keys(query).length) throw new BadRequestException('Unsupported purchase query');
    return this.quotes.reject(actor, id, dto);
  }
  @Post(':id/quote') @HttpCode(200) quote(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: SellerQuoteDto, @Query() query: Record<string, unknown>) {
    if (Object.keys(query).length) throw new BadRequestException('Unsupported purchase query');
    return this.quotes.quote(actor, id, dto);
  }
}
