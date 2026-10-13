import { Module } from '@nestjs/common';
import { CartService } from './cart.service.js';
import { CartController } from './cart.controller.js';
import { CouponsModule } from '../coupons/coupons.module.js';
@Module({ imports: [CouponsModule], providers: [CartService], controllers: [CartController], exports: [CartService] })
export class CartModule {}
