import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';
export class InspectionDto {
  @ApiProperty() @IsBoolean() accepted!: boolean;
}
