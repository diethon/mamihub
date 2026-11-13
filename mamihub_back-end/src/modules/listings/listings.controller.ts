import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser, Public } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { PaginationDto } from '../../common/pagination.dto.js';
import { ListingsService } from './listings.service.js';
import { CreateListingDto, UpdateListingDto, ListingQueryDto, ListingStateDto } from './listings.dto.js';

@ApiTags('Products') @ApiBearerAuth() @Controller('products')
export class ListingsController {
  constructor(private readonly listings: ListingsService) {}
  @Public() @Get() list(@Query() query: ListingQueryDto) { return this.listings.list(query); }
  @Public() @Get(':id') get(@Param('id') id: string) { return this.listings.get(id); }
  @Post() create(@CurrentUser() user: AuthUser, @Body() dto: CreateListingDto) { return this.listings.save(user.id, dto); }
  @Patch(':id') update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: UpdateListingDto) { return this.listings.save(user.id, dto, id); }
  @Patch(':id/state') state(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: ListingStateDto) { return this.listings.state(user.id, id, dto.status); }
  @Delete(':id') remove(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.listings.remove(user.id, id); }
}
@ApiTags('Products') @ApiBearerAuth() @Controller('users/me/products')
export class OwnListingsController {
  constructor(private readonly listings: ListingsService) {}
  @Get() list(@CurrentUser() user: AuthUser, @Query() query: PaginationDto) { return this.listings.own(user.id, query); }
  @Get('quota') quota(@CurrentUser() user: AuthUser) { return this.listings.quota(user.id); }
}
