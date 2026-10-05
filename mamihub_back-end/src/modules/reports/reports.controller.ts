import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { CreateReportDto } from './reports.dto.js';
import { ReportsService } from './reports.service.js';
@ApiTags('Reports') @ApiBearerAuth() @Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}
  @Post() create(@CurrentUser() user: AuthUser, @Body() dto: CreateReportDto) { return this.reports.create(user.id, dto); }
}
