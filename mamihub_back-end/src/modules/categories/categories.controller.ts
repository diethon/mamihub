import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public, Roles } from '../../common/auth.js';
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
  @Post() create(@Body() dto: CreateCategoryDto) { return this.categories.create(dto); }
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateCategoryDto) { return this.categories.update(id, dto); }
}
