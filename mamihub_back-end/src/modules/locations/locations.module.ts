import { Module } from '@nestjs/common';
import { LocationsController } from './locations.controller.js';
import { VietnamLocationsService } from './vietnam-locations.service.js';
import { PhotonPlacesService } from './photon-places.service.js';
@Module({ controllers: [LocationsController], providers: [VietnamLocationsService, PhotonPlacesService], exports: [VietnamLocationsService, PhotonPlacesService] })
export class LocationsModule {}
