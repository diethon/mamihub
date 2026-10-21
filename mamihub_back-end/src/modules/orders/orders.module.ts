import { Module } from '@nestjs/common';
import { CartModule } from '../cart/cart.module.js';
import { OrdersService } from './orders.service.js';
import { OrdersController, SellerOrdersController } from './orders.controller.js';
import { CouponsModule } from '../coupons/coupons.module.js';
import { MailModule } from '../mail/mail.module.js';
import { OrderMailService } from './order-mail.service.js';
@Module({ imports: [CartModule, CouponsModule, MailModule], providers: [OrdersService, OrderMailService], controllers: [OrdersController, SellerOrdersController], exports: [OrdersService] })
export class OrdersModule {}
