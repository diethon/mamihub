import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Public } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { UsersService } from './users.service.js';
import { AddressDto, UpdateUserDto } from './users.dto.js';

@ApiTags('Users') @ApiBearerAuth() @Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}
  @Get('me') me(@CurrentUser() user: AuthUser) { return this.users.get(user.id, true); }
  @Patch('me') update(@CurrentUser() user: AuthUser, @Body() dto: UpdateUserDto) { return this.users.update(user.id, dto); }
  @Public() @Get(':id') get(@Param('id') id: string) { return this.users.get(id); }
}

@ApiTags('Addresses') @ApiBearerAuth() @Controller('addresses')
export class AddressesController {
  constructor(private readonly users: UsersService) {}
  @Get() list(@CurrentUser() user: AuthUser) { return this.users.addresses(user.id); }
  @Post() create(@CurrentUser() user: AuthUser, @Body() dto: AddressDto) { return this.users.createAddress(user.id, dto); }
  @Patch(':id') update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() dto: AddressDto) { return this.users.updateAddress(user.id, id, dto); }
  @Delete(':id') remove(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.users.deleteAddress(user.id, id); }
  @Patch(':id/default') default(@CurrentUser() user: AuthUser, @Param('id') id: string) { return this.users.defaultAddress(user.id, id); }
}
