import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;

export class SubmitFeedbackDto {
  @ApiProperty({ description: 'Email của người đóng góp ý kiến' })
  @IsEmail({}, { message: 'Email không hợp lệ' })
  @Transform(trim)
  @MaxLength(254)
  email!: string;

  @ApiProperty({ description: 'Nội dung phản hồi hoặc góp ý' })
  @IsString()
  @Transform(trim)
  @MinLength(5, { message: 'Nội dung phản hồi cần tối thiểu 5 ký tự' })
  @MaxLength(3000, { message: 'Nội dung phản hồi tối đa 3000 ký tự' })
  feedback!: string;

  @ApiPropertyOptional({ description: 'Họ tên hoặc danh xưng' })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({ description: 'Vai trò người dùng (Mẹ bỉm, Người mua, Người bán, Khác)' })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MaxLength(50)
  role?: string;

  @ApiPropertyOptional({ description: 'Đánh giá từ 1 đến 5 sao' })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  rating?: number;

  @ApiPropertyOptional({ description: 'Danh mục góp ý (Trải nghiệm, Giao diện, Báo lỗi, Tính năng, Khác)' })
  @IsOptional()
  @IsString()
  @Transform(trim)
  @MaxLength(50)
  category?: string;
}
