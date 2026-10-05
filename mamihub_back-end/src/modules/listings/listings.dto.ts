import { Type, Transform } from 'class-transformer';
import { IsArray, ArrayMaxSize, ArrayMinSize, ArrayUnique, IsBoolean, IsEnum, IsInt, IsOptional, IsString, Min, Max, MinLength, MaxLength, IsIn, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { ListingType, ProductCondition } from '../../generated/prisma/enums.js';
import { PaginationDto } from '../../common/pagination.dto.js';

export class CreateListingDto {
  @ApiProperty() @IsString() @MinLength(3) @MaxLength(200) name!: string;
  @ApiProperty() @IsString() @MaxLength(10000) description!: string;
  @ApiProperty() @IsInt() @Min(0) @Max(1000000000) price!: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(1000000000) originalPrice?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(999) stock?: number;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(100) categoryId!: string;
  @ApiProperty({ enum: ProductCondition }) @IsEnum(ProductCondition) condition!: ProductCondition;
  @ApiProperty({ enum: ListingType }) @IsEnum(ListingType) listingType!: ListingType;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(2) @MaxLength(200) location?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{2}$/) provinceCode?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{5}$/) wardCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() allowInspection?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() allowCod?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(216) ageMin?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(216) ageMax?: number;
  @ApiProperty({ type: [String] }) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(8) @ArrayUnique() @IsString({ each: true }) uploadIds!: string[];
  @ApiPropertyOptional({ enum: ['DRAFT', 'PENDING'] }) @IsOptional() @IsIn(['DRAFT', 'PENDING']) status?: 'DRAFT' | 'PENDING';
}
export class UpdateListingDto extends PartialType(CreateListingDto) {}
export class ListingQueryDto extends PaginationDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) search?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) category?: string;
  @ApiPropertyOptional({ description: 'Comma-separated NEW, LIKE_NEW, GOOD, USED' }) @IsOptional() @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.split(',') : value) @IsArray() @IsEnum(ProductCondition, { each: true }) condition?: ProductCondition[];
  @ApiPropertyOptional({ enum: ListingType }) @IsOptional() @IsEnum(ListingType) listingType?: ListingType;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(1000000000) min?: number;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(1000000000) max?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) location?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{2}$/) provinceCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) seller?: string;
  @ApiPropertyOptional({ enum: ['newest', 'oldest', 'price-asc', 'price-desc'] }) @IsOptional() @IsIn(['newest', 'oldest', 'price-asc', 'price-desc']) sort = 'newest';
}
export class ListingStateDto {
  @ApiProperty({ enum: ['SOLD', 'HIDDEN'] }) @IsIn(['SOLD', 'HIDDEN']) status!: 'SOLD' | 'HIDDEN';
}
