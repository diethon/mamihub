import { Module } from '@nestjs/common';
import { UsersController, AddressesController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { LocationsModule } from '../locations/locations.module.js';
@Module({ imports: [LocationsModule], controllers: [UsersController, AddressesController], providers: [UsersService] })
export class UsersModule {}
