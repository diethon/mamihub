import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../../common/auth.js';
import { VietnamLocationsService } from './vietnam-locations.service.js';
import { PhotonPlacesService } from './photon-places.service.js';
export class PlaceSessionQuery { @ApiProperty() @IsUUID('4') sessionToken!: string }
export class AutocompleteQuery extends PlaceSessionQuery { @ApiProperty() @IsString() @MinLength(3) @MaxLength(200) q!: string }
@ApiTags('Locations') @Controller('locations')
export class LocationsController {
  constructor(private readonly vietnam: VietnamLocationsService, private readonly places: PhotonPlacesService) {}
  @Public() @Get('provinces') provinces() { return this.vietnam.provinces(); }
  @Public() @Get('provinces/:code/wards') wards(@Param('code') code: string) { return this.vietnam.wards(code); }
  @ApiBearerAuth() @Throttle({ default: { limit: 30, ttl: 60000 } }) @Get('autocomplete') autocomplete(@Query() query: AutocompleteQuery) { return this.places.autocomplete(query.q, query.sessionToken); }
  @ApiBearerAuth() @Get('places/:id') detail(@Param('id') id: string, @Query() query: PlaceSessionQuery) { return this.places.detail(id, query.sessionToken); }
}
