import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Roles } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { AdminService } from './admin.service.js';
import { OrdersService } from '../orders/orders.service.js';
import { AdminCancelOrderDto } from './admin.dto.js';
import { AdminUserQueryDto, AdminListingQueryDto, AdminReportQueryDto, AdminOrderQueryDto, AdminDashboardQueryDto, AdminAuditQueryDto, ModerateListingDto, SuspendUserDto, ReviewReportDto } from './admin.dto.js';
@ApiTags('Admin') @ApiBearerAuth() @Roles('ADMIN') @Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService, private readonly orderActions: OrdersService) {}
  @Get('stats') stats() { return this.admin.stats(); }
  @Get('dashboard') dashboard(@Query() query: AdminDashboardQueryDto) { return this.admin.dashboard(query.days); }
  @Get('users') users(@Query() query: AdminUserQueryDto) { return this.admin.users(query); }
  @Get('users/:id') user(@Param('id') id: string) { return this.admin.user(id); }
  @Get('products') products(@Query() query: AdminListingQueryDto) { return this.admin.listings(query); }
  @Get('products/:id') product(@Param('id') id: string) { return this.admin.listing(id); }
  @Get('orders') orders(@Query() query: AdminOrderQueryDto) { return this.admin.orders(query); }
  @Get('orders/:id') order(@Param('id') id: string) { return this.admin.order(id); }
  @Post('orders/:id/sellers/:sellerId/cancel') cancelOrderGroup(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Param('sellerId') sellerId: string, @Body() dto: AdminCancelOrderDto) { return this.orderActions.adminCancelGroup(actor.id, id, sellerId, dto.reason); }
  @Get('reports') reports(@Query() query: AdminReportQueryDto) { return this.admin.reports(query); }
  @Get('reports/:id') reportDetail(@Param('id') id: string) { return this.admin.report(id); }
  @Get('audit-logs') audit(@Query() query: AdminAuditQueryDto) { return this.admin.auditLogs(query); }
  @Patch('products/:id') moderate(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: ModerateListingDto) { return this.admin.moderate(id, dto, actor.id); }
  @Patch('users/:id') suspend(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: SuspendUserDto) { return this.admin.suspend(actor.id, id, dto.suspended, dto.reason); }
  @Patch('reports/:id') report(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: ReviewReportDto) { return this.admin.reviewReport(id, dto.status, actor.id); }
}
