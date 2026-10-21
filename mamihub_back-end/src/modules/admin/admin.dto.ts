import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateIf, IsDateString, IsInt, Min, Max } from 'class-validator';
import { ADMIN_ACTIONS } from './admin-audit.js';
import { Type, Transform } from 'class-transformer';
import { PaginationDto } from '../../common/pagination.dto.js';
import { ListingStatus, OrderStatus } from '../../generated/prisma/enums.js';
export class AdminDateQueryDto extends PaginationDto {
  @ApiPropertyOptional() @IsOptional() @IsDateString({ strict: true }) from?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString({ strict: true }) to?: string;
}
export class AdminUserQueryDto extends AdminDateQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) search?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['USER', 'ADMIN']) role?: 'USER' | 'ADMIN';
  @ApiPropertyOptional() @IsOptional() @IsIn(['ACTIVE', 'SUSPENDED']) accountStatus?: 'ACTIVE' | 'SUSPENDED';
}
export class AdminListingQueryDto extends AdminDateQueryDto {
  @ApiPropertyOptional({ enum: ListingStatus }) @IsOptional() @IsIn(Object.values(ListingStatus)) status?: ListingStatus;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) search?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) categoryId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) sellerId?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['SALE', 'FREE_EXCHANGE']) listingType?: 'SALE' | 'FREE_EXCHANGE';
}
export class AdminReportQueryDto extends AdminDateQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsIn(['PENDING', 'PROCESSING', 'REVIEWED', 'IGNORED']) status?: 'PENDING' | 'PROCESSING' | 'REVIEWED' | 'IGNORED';
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) userId?: string;
}
export class AdminOrderQueryDto extends AdminDateQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) search?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) userId?: string;
  @ApiPropertyOptional({ enum: OrderStatus }) @IsOptional() @IsIn(Object.values(OrderStatus)) status?: OrderStatus;
}
export class AdminDashboardQueryDto {
  @ApiPropertyOptional({ default: 30 }) @Type(() => Number) @IsInt() @Min(7) @Max(90) days = 30;
}
export class ModerateListingDto {
  @ApiProperty({ enum: ['ACTIVE', 'REJECTED', 'HIDDEN'] }) @IsIn(['ACTIVE', 'REJECTED', 'HIDDEN']) status!: 'ACTIVE' | 'REJECTED' | 'HIDDEN';
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) reason?: string;
}
export class SuspendUserDto {
  @ApiProperty() @IsBoolean() suspended!: boolean;
  @ApiPropertyOptional() @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value) @ValidateIf((value: SuspendUserDto) => value.suspended || value.reason !== undefined) @IsString() @MinLength(3) @MaxLength(1000) reason?: string;
}
export class AdminAuditQueryDto extends AdminDateQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsIn(ADMIN_ACTIONS) action?: typeof ADMIN_ACTIONS[number];
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) actorId?: string;
  @ApiPropertyOptional() @IsOptional() @IsIn(['AUTH', 'LISTING', 'USER', 'CATEGORY', 'COUPON', 'REPORT', 'ORDER']) targetType?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) targetId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) search?: string;
}
export class ReviewReportDto {
  @ApiProperty({ enum: ['PROCESSING', 'REVIEWED', 'IGNORED'] }) @IsIn(['PROCESSING', 'REVIEWED', 'IGNORED']) status!: 'PROCESSING' | 'REVIEWED' | 'IGNORED';
}
export class AdminCancelOrderDto {
  @ApiProperty() @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value) @IsString() @MinLength(3) @MaxLength(1000) reason!: string;
}
