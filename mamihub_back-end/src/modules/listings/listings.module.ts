import { LocationsModule } from '../locations/locations.module.js';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module.js';
import { Module } from '@nestjs/common';
import { ListingsController, OwnListingsController } from './listings.controller.js';
import { ListingsService } from './listings.service.js';
@Module({ imports: [LocationsModule, SubscriptionsModule], controllers: [ListingsController, OwnListingsController], providers: [ListingsService], exports: [ListingsService] })
export class ListingsModule {}
