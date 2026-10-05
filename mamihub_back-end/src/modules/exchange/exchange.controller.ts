import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { PaginationDto } from '../../common/pagination.dto.js';
import { ExchangeService } from './exchange.service.js';
import { CreateExchangeDto, ExchangeStateDto } from './exchange.dto.js';
@ApiTags('Exchange') @ApiBearerAuth() @Controller('exchanges')
export class ExchangeController {
  constructor(private readonly exchange: ExchangeService) {}
  @Get() list(@CurrentUser() user: AuthUser, @Query() query: PaginationDto) { return this.exchange.list(user.id, query); }
  @Post() create(@CurrentUser() user: AuthUser, @Body() dto: CreateExchangeDto) { return this.exchange.create(user.id, dto); }
  @Patch(':id') transition(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: ExchangeStateDto) { return this.exchange.transition(user.id, id, dto.status); }
}
