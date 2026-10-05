import { Body, Controller, HttpCode, Post, Patch, SetMetadata } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public, CurrentUser } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { AuthService } from './auth.service.js';
import { EmailDto, LoginDto, RegisterDto, TokenDto, ResetPasswordDto, GoogleDto, VerifyEmailDto, ChangePasswordDto } from './auth.dto.js';

@ApiTags('Auth')
@Public()
@Throttle({ default: { limit: 6, ttl: 60000 } })
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}
  @SetMetadata('public', false) @ApiBearerAuth() @Patch('change-password') change(@CurrentUser() user: AuthUser, @Body() dto: ChangePasswordDto) { return this.auth.changePassword(user.id, dto.currentPassword, dto.newPassword); }
  @Post('register') register(@Body() dto: RegisterDto) { return this.auth.register(dto); }
  @Post('login') @HttpCode(200) login(@Body() dto: LoginDto) { return this.auth.login(dto); }
  @Post('google') @HttpCode(200) google(@Body() dto: GoogleDto) { return this.auth.googleLogin(dto.credential); }
  @Post('refresh') @HttpCode(200) refresh(@Body() dto: TokenDto) { return this.auth.refresh(dto.token); }
  @Post('logout') @HttpCode(200) logout(@Body() dto: TokenDto) { return this.auth.logout(dto.token); }
  @Post('verify-email') @HttpCode(200) verify(@Body() dto: VerifyEmailDto) { return this.auth.verifyEmail(dto.email, dto.code); }
  @Post('resend-verification') @HttpCode(200) resend(@Body() dto: EmailDto) { return this.auth.resendVerification(dto.email); }
  @Post('forgot-password') @HttpCode(200) forgot(@Body() dto: EmailDto) { return this.auth.forgotPassword(dto.email); }
  @Post('reset-password') @HttpCode(200) reset(@Body() dto: ResetPasswordDto) { return this.auth.resetPassword(dto.token, dto.password); }
}
