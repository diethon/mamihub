import { Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Public } from '../../common/auth.js';
import type { AuthUser } from '../../common/auth.js';
import { SubscriptionsService } from './subscriptions.service.js';
import { SepayWebhookDto } from './subscriptions.dto.js';

@ApiTags('Subscriptions')
@Controller('subscriptions')
export class SubscriptionsController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @ApiBearerAuth()
  @Get('my-plan')
  getMyPlan(@CurrentUser() user: AuthUser) {
    return this.subscriptions.syncUserPlan(user.id);
  }

  @ApiBearerAuth()
  @Post('plus/register')
  registerPlus(@CurrentUser() user: AuthUser) {
    return this.subscriptions.createPlusPayment(user.id);
  }

  @ApiBearerAuth()
  @Get('plus/payment/:id')
  getPaymentStatus(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.subscriptions.getPaymentStatus(user.id, id);
  }

  @Public()
  @Post('sepay-webhook')
  sepayWebhook(
    @Body() dto: SepayWebhookDto,
    @Headers('authorization') authHeader?: string,
  ) {
    return this.subscriptions.handleSepayWebhook(dto, authHeader);
  }
}
