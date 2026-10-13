import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { Equals, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength, Matches, IsDateString } from 'class-validator';
import { PaginationDto } from '../../common/pagination.dto.js';
export class CreateCouponDto {
  @ApiProperty() @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value) @IsString() @MinLength(2) @MaxLength(120) name!: string;
  @ApiProperty() @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim().toUpperCase() : value) @Matches(/^[A-Z0-9_-]{3,40}$/, { message: 'Mã gồm 3–40 chữ in hoa, số, dấu gạch ngang hoặc gạch dưới.' }) code!: string;
  @ApiPropertyOptional({ default: 'PLATFORM' }) @IsOptional() @Equals('PLATFORM') sourceType?: 'PLATFORM';
  @ApiProperty() @IsIn(['PERCENTAGE', 'FIXED_AMOUNT']) discountType!: 'PERCENTAGE' | 'FIXED_AMOUNT';
  @ApiProperty() @IsInt() @Min(1) @Max(1000000000) discountValue!: number;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsInt() @Min(1) @Max(1000000000) maxDiscountAmount?: number | null;
  @ApiProperty() @IsInt() @Min(0) @Max(1000000000) minOrderAmount!: number;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsInt() @Min(1) @Max(1000000000) usageLimit?: number | null;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @IsInt() @Min(1) @Max(1000000) usageLimitPerUser?: number | null;
  @ApiProperty() @IsIn(['ALL_USERS', 'NEW_USERS']) targetType!: 'ALL_USERS' | 'NEW_USERS';
  @ApiProperty() @IsDateString({ strict: true }) startAt!: string;
  @ApiProperty() @IsDateString({ strict: true }) endAt!: string;
  @ApiProperty() @IsIn(['DRAFT', 'ACTIVE', 'DISABLED']) status!: 'DRAFT' | 'ACTIVE' | 'DISABLED';
}
export class UpdateCouponDto extends PartialType(CreateCouponDto) {}
export class CouponQueryDto extends PaginationDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) search?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['DRAFT', 'ACTIVE', 'SCHEDULED', 'EXPIRED', 'DISABLED']) status?: 'DRAFT' | 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'DISABLED';
  @ApiPropertyOptional() @IsOptional() @IsIn(['PERCENTAGE', 'FIXED_AMOUNT']) discountType?: 'PERCENTAGE' | 'FIXED_AMOUNT';
  @ApiPropertyOptional() @IsOptional() @IsDateString({ strict: true }) from?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString({ strict: true }) to?: string;
}
