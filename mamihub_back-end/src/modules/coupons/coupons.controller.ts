import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { CouponsService } from './coupons.service.js';
import { CreateCouponDto, UpdateCouponDto, CouponQueryDto } from './coupons.dto.js';
@ApiTags('Admin coupons') @ApiBearerAuth() @Roles('ADMIN') @Controller('admin/coupons')
export class CouponsController {
  constructor(private readonly coupons: CouponsService) {}
  @Get() list(@Query() dto: CouponQueryDto) { return this.coupons.list(dto); }
  @Get(':id') get(@Param('id') id: string) { return this.coupons.get(id); }
  @Post() create(@CurrentUser() actor: AuthUser, @Body() dto: CreateCouponDto) { return this.coupons.create(actor.id, dto); }
  @Patch(':id') update(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: UpdateCouponDto) { return this.coupons.update(actor.id, id, dto); }
}
