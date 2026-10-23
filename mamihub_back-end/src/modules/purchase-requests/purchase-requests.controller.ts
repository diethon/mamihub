import { BadRequestException, Body, Controller, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, JwtAuthGuard, type AuthUser } from '../../common/auth.js';
import { PaginationDto } from '../../common/pagination.dto.js';
import { PurchaseRequestsService } from './purchase-requests.service.js';
import { CancelPurchaseRequestDto, CreatePurchaseRequestDto } from './purchase-requests.dto.js';
import { PurchaseQuotesService } from './purchase-quotes.service.js';
import { BuyerConfirmDto, BuyerSelectionDto, WithdrawConsentDto } from './purchase-quotes.dto.js';

@ApiTags('Purchase requests') @ApiBearerAuth() @UseGuards(JwtAuthGuard) @Controller('purchase-requests')
export class PurchaseRequestsController {
  constructor(private readonly service: PurchaseRequestsService, private readonly quotes: PurchaseQuotesService) {}
  @Post() create(@CurrentUser() actor: AuthUser, @Body() dto: CreatePurchaseRequestDto, @Query() query: Record<string, unknown>) {
    if (Object.keys(query).length) throw new BadRequestException('Unsupported purchase query');
    return this.service.create(actor, dto);
  }
  @Get() list(@CurrentUser() actor: AuthUser, @Query() query: PaginationDto) { return this.service.list(actor, query.page, query.limit); }
  @Get(':id') detail(@CurrentUser() actor: AuthUser, @Param('id') id: string) { return this.quotes.detail(actor, id, 'buyer'); }
  @Post(':id/confirm') @HttpCode(200) confirm(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: BuyerConfirmDto, @Query() query: Record<string, unknown>) {
    if (Object.keys(query).length) throw new BadRequestException('Unsupported purchase query');
    return this.quotes.confirm(actor, id, dto);
  }
  @Post(':id/delivery-selection') @HttpCode(200) selection(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: BuyerSelectionDto, @Query() query: Record<string, unknown>) {
    if (Object.keys(query).length) throw new BadRequestException('Unsupported purchase query');
    return this.quotes.replaceBuyerSelection(actor, id, dto);
  }
  @Post(':id/withdraw-consent') @HttpCode(200) withdraw(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: WithdrawConsentDto, @Query() query: Record<string, unknown>) {
    if (Object.keys(query).length) throw new BadRequestException('Unsupported purchase query');
    return this.quotes.withdraw(actor, id, dto);
  }
  @Post(':id/cancel') @HttpCode(200) cancel(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() _body: CancelPurchaseRequestDto, @Query() query: Record<string, unknown>) {
    if (Object.keys(query).length) throw new BadRequestException('Unsupported purchase query');
    return this.service.cancel(actor, id);
  }
}
