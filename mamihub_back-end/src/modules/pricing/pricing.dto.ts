import { PickType, ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, Min, Max, Equals, IsBoolean, IsOptional } from 'class-validator';
import { CreateListingDto } from '../listings/listings.dto.js';
import { ListingType } from '../../generated/prisma/enums.js';

export class PricingSuggestionDto extends PickType(CreateListingDto, [
  'name', 'categoryId', 'brand', 'model', 'condition', 'usageDuration', 'originalPrice', 'hasDefects', 'defectDescription',
] as const) {
  @ApiPropertyOptional({ description: 'Explicit user action: bypass market cache and fetch fresh references.' })
  @IsOptional() @IsBoolean() refreshMarket?: boolean;
  @ApiProperty({ enum: [ListingType.SALE] }) @Equals(ListingType.SALE, { message: 'Chỉ hỗ trợ định giá cho tin bán sản phẩm.' }) listingType!: 'SALE';
  @ApiProperty() @IsInt({ message: 'Giá bán phải là số nguyên.' }) @Min(1, { message: 'Giá bán phải lớn hơn 0.' }) @Max(1000000000, { message: 'Giá bán không được vượt quá 1 tỷ đồng.' }) sellerPrice!: number;
}
