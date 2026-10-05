import { Controller, Delete, Get, Param, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { FavoritesService } from './favorites.service.js';
@ApiTags('Favorites') @ApiBearerAuth() @Controller('favorites')
export class FavoritesController {
  constructor(private readonly favorites: FavoritesService) {}
  @Get() list(@CurrentUser() user: AuthUser) { return this.favorites.list(user.id); }
  @Put(':id') add(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.favorites.add(user.id, id); }
  @Delete(':id') remove(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.favorites.remove(user.id, id); }
}
