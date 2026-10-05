import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { PaginationDto } from '../../common/pagination.dto.js';
import { AdminService } from './admin.service.js';
import { AdminUserQueryDto, AdminListingQueryDto, ModerateListingDto, SuspendUserDto, ReviewReportDto } from './admin.dto.js';
@ApiTags('Admin') @ApiBearerAuth() @Roles('ADMIN') @Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}
  @Get('stats') stats() { return this.admin.stats(); }
  @Get('users') users(@Query() query: AdminUserQueryDto) { return this.admin.users(query); }
  @Get('products') products(@Query() query: AdminListingQueryDto) { return this.admin.listings(query); }
  @Get('reports') reports(@Query() query: PaginationDto) { return this.admin.reports(query); }
  @Patch('products/:id') moderate(@Param('id') id: string, @Body() dto: ModerateListingDto) { return this.admin.moderate(id, dto); }
  @Patch('users/:id') suspend(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: SuspendUserDto) { return this.admin.suspend(actor.id, id, dto.suspended); }
  @Patch('reports/:id') report(@Param('id') id: string, @Body() dto: ReviewReportDto) { return this.admin.reviewReport(id, dto.status); }
}
