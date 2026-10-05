import { IsString, IsOptional, MinLength, MaxLength, Matches, IsInt, Min, Max, IsBoolean, IsNumber } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateUserDto {
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{2}$/) provinceCode?: string;
  @ApiPropertyOptional() @IsOptional() @Matches(/^\d{5}$/) wardCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(100) avatarUploadId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(2) @MaxLength(100) name?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) location?: string;
}
export class AddressDto {
  @ApiProperty() @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value) @IsString() @MinLength(2) @MaxLength(100) recipientName!: string;
  @ApiProperty() @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.replace(/[\s.-]/g, '').replace(/^\+84/, '0') : value) @IsString() @Matches(/^0[35789]\d{8}$/, { message: 'Số điện thoại Việt Nam không hợp lệ.' }) phone!: string;
  @ApiProperty() @IsString() @Matches(/^\d{2}$/) provinceCode!: string;
  @ApiProperty() @IsString() @Matches(/^\d{5}$/) wardCode!: string;
  @ApiProperty() @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value) @IsString() @MinLength(3) @MaxLength(400) addressLine!: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isDefault?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) placeId?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(-90) @Max(90) latitude?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(-180) @Max(180) longitude?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(50) label = 'Nhà';
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) instructions = '';
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(23) quietStart = 13;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) @Max(23) quietEnd = 15;
}
