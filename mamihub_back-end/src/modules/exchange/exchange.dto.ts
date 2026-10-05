import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
export class CreateExchangeDto {
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(100) productId!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) message = '';
}
export class ExchangeStateDto {
  @ApiProperty({ enum: ['ACCEPTED', 'REJECTED', 'CANCELLED', 'COMPLETED'] })
  @IsIn(['ACCEPTED', 'REJECTED', 'CANCELLED', 'COMPLETED']) status!: 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
}
