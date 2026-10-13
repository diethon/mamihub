import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';
import { RevisionDto } from './purchase-quotes.dto.js';

export class SellerAcceptDto extends RevisionDto {
  @ApiProperty() @Matches(/^[0-9a-f]{64}$/) expectedQuoteFingerprint!: string;
}
