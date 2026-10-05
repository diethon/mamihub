import { LocationsModule } from '../locations/locations.module.js';
import { Module } from '@nestjs/common';
import { ListingsController, OwnListingsController } from './listings.controller.js';
import { ListingsService } from './listings.service.js';
@Module({ imports: [LocationsModule], controllers: [ListingsController, OwnListingsController], providers: [ListingsService] })
export class ListingsModule {}
