import { Type, Transform } from 'class-transformer';
import { IsArray, ArrayMaxSize, ArrayMinSize, ArrayUnique, IsBoolean, IsEnum, IsInt, IsOptional, IsString, Min, Max, MinLength, MaxLength, IsIn, Matches, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { ListingType, ProductCondition, UsageDuration, ListingAccessory, WarrantyStatus } from '../../generated/prisma/enums.js';
import { PaginationDto } from '../../common/pagination.dto.js';

export class CreateListingDto {
  @ApiProperty() @IsString() @MinLength(3) @MaxLength(200) name!: string;
  @ApiProperty() @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value) @IsString() @MinLength(10) @MaxLength(10000) description!: string;
  @ApiPropertyOptional({ type: String, nullable: true }) @IsOptional() @IsString() @MaxLength(100) brand?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) @IsOptional() @IsString() @MaxLength(100) model?: string | null;
  @ApiPropertyOptional({ enum: UsageDuration, nullable: true }) @IsOptional() @IsEnum(UsageDuration) usageDuration?: UsageDuration | null;
  @ApiPropertyOptional({ type: Boolean, nullable: true }) @IsOptional() @IsBoolean() hasDefects?: boolean | null;
  @ApiPropertyOptional({ type: String, nullable: true }) @IsOptional() @IsString() @MaxLength(1500) defectDescription?: string | null;
  @ApiPropertyOptional({ enum: ListingAccessory, isArray: true }) @IsOptional() @IsArray() @ArrayMaxSize(6) @ArrayUnique() @IsEnum(ListingAccessory, { each: true }) accessories?: ListingAccessory[];
  @ApiPropertyOptional({ type: String, nullable: true }) @IsOptional() @IsString() @MaxLength(300) accessoriesOther?: string | null;
  @ApiPropertyOptional({ enum: WarrantyStatus, nullable: true }) @IsOptional() @IsEnum(WarrantyStatus) warrantyStatus?: WarrantyStatus | null;
  @ApiPropertyOptional({ type: String, nullable: true }) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) @IsDateString({ strict: true }) warrantyExpiresAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() negotiable?: boolean;
  @ApiPropertyOptional({ type: String, nullable: true }) @IsOptional() @IsString() @MaxLength(50) clothingSize?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) @IsOptional() @IsString() @MaxLength(100) material?: string | null;
  @ApiPropertyOptional({ type: String, nullable: true }) @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) @IsDateString({ strict: true }) expiresAt?: string | null;
  @ApiPropertyOptional({ type: Boolean, nullable: true }) @IsOptional() @IsBoolean() isSealed?: boolean | null;
  @ApiPropertyOptional({ type: String, nullable: true }) @IsOptional() @IsString() @MaxLength(50) quantityLabel?: string | null;
  @ApiProperty() @IsInt() @Min(0) @Max(1000000000) price!: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(1000000000) originalPrice?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(999) stock?: number;
  @ApiProperty() @IsString() @MinLength(1) @MaxLength(100) categoryId!: string;
  @ApiProperty({ enum: ProductCondition }) @IsEnum(ProductCondition) condition!: ProductCondition;
  @ApiProperty({ enum: ListingType }) @IsEnum(ListingType) listingType!: ListingType;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(2) @MaxLength(200) location?: string;
  @ApiPropertyOptional({ type: String, nullable: true, description: 'Optional detailed address, returned only to the listing owner.' }) @IsOptional() @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() || null : value) @IsString() @MaxLength(300) addressLine?: string | null;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{2}$/) provinceCode?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{5}$/) wardCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() allowInspection?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() allowCod?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(216) ageMin?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(216) ageMax?: number;
  @ApiProperty({ type: [String] }) @IsArray() @ArrayMinSize(1) @ArrayMaxSize(8) @ArrayUnique() @IsString({ each: true }) uploadIds!: string[];
  @ApiPropertyOptional({ enum: ['DRAFT', 'PENDING'] }) @IsOptional() @IsIn(['DRAFT', 'PENDING']) status?: 'DRAFT' | 'PENDING';
}
export class UpdateListingDto extends PartialType(CreateListingDto) {
  @ApiPropertyOptional({ description: 'Required when PATCH includes stock; available stock read by the editor.' }) @IsOptional() @IsInt() @Min(0) @Max(2147483647) expectedStock?: number;
}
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
