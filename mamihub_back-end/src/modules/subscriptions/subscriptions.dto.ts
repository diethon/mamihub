import { IsNumber, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePlusSubscriptionDto {
  @ApiPropertyOptional() @IsOptional() @IsString() returnUrl?: string;
}

export class SepayWebhookDto {
  @ApiProperty() @IsNumber() id!: number;
  @ApiPropertyOptional() @IsOptional() @IsString() gateway?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() transactionDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() accountNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() subAccount?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() code?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() content?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() transferType?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() transferAmount?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() accumulated?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() referenceCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() referenceNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
}
