import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationDto } from '../../common/pagination.dto.js';
export class AdminUserQueryDto extends PaginationDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) search?: string;
}
export class AdminListingQueryDto extends PaginationDto {
  @ApiPropertyOptional({ enum: ['DRAFT', 'PENDING', 'ACTIVE', 'REJECTED', 'SOLD', 'HIDDEN'] }) @IsOptional() @IsIn(['DRAFT', 'PENDING', 'ACTIVE', 'REJECTED', 'SOLD', 'HIDDEN']) status?: 'DRAFT' | 'PENDING' | 'ACTIVE' | 'REJECTED' | 'SOLD' | 'HIDDEN';
}
export class ModerateListingDto {
  @ApiProperty({ enum: ['ACTIVE', 'REJECTED', 'HIDDEN'] }) @IsIn(['ACTIVE', 'REJECTED', 'HIDDEN']) status!: 'ACTIVE' | 'REJECTED' | 'HIDDEN';
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) reason?: string;
}
export class SuspendUserDto {
  @ApiProperty() @IsBoolean() suspended!: boolean;
}
export class ReviewReportDto {
  @ApiProperty({ enum: ['REVIEWED', 'IGNORED'] }) @IsIn(['REVIEWED', 'IGNORED']) status!: 'REVIEWED' | 'IGNORED';
}
