import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public, Roles, CurrentUser } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { CategoriesService } from './categories.service.js';
import { CreateCategoryDto, UpdateCategoryDto } from './categories.dto.js';
@ApiTags('Categories') @Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}
  @Public() @Get() list() { return this.categories.list(); }
}
@ApiTags('Admin categories') @ApiBearerAuth() @Roles('ADMIN') @Controller('admin/categories')
export class AdminCategoriesController {
  constructor(private readonly categories: CategoriesService) {}
  @Get() list() { return this.categories.list(true); }
  @Post() create(@CurrentUser() actor: AuthUser, @Body() dto: CreateCategoryDto) { return this.categories.create(dto, actor.id); }
  @Patch(':id') update(@CurrentUser() actor: AuthUser, @Param('id') id: string, @Body() dto: UpdateCategoryDto) { return this.categories.update(id, dto, actor.id); }
}
