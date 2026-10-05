import { Module } from '@nestjs/common';
import { CartModule } from '../cart/cart.module.js';
import { OrdersService } from './orders.service.js';
import { OrdersController, SellerOrdersController } from './orders.controller.js';
@Module({ imports: [CartModule], providers: [OrdersService], controllers: [OrdersController, SellerOrdersController] })
export class OrdersModule {}
