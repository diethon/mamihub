import { Transform } from 'class-transformer';
import { IsEmail, IsString, MinLength, MaxLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class EmailDto {
  @ApiProperty()
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail() @MaxLength(254) email!: string;
}
export class LoginDto extends EmailDto {
  @ApiProperty() @IsString() @MinLength(8) @MaxLength(128) password!: string;
}
export class RegisterDto extends LoginDto {
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(100) name!: string;
}
export class TokenDto {
  @ApiProperty() @IsString() @MinLength(32) @MaxLength(4096) token!: string;
}
export class ResetPasswordDto extends TokenDto {
  @ApiProperty() @IsString() @MinLength(8) @MaxLength(128) password!: string;
}
export class GoogleDto {
  @ApiProperty() @IsString() @MinLength(20) @MaxLength(8192) credential!: string;
}
export class VerifyEmailDto extends EmailDto {
  @ApiProperty() @IsString() @Matches(/^\d{6}$/) code!: string;
}
export class ChangePasswordDto {
  @ApiProperty() @IsString() @MinLength(8) @MaxLength(128) currentPassword!: string;
  @ApiProperty() @IsString() @MinLength(8) @MaxLength(128) newPassword!: string;
}
