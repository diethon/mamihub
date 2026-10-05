import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ReportReason } from '../../generated/prisma/enums.js';
export class CreateReportDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) @MaxLength(100) productId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) @MaxLength(100) userId?: string;
  @ApiProperty({ enum: ReportReason }) @IsEnum(ReportReason) reason!: ReportReason;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) description = '';
}
