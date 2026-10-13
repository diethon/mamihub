import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsIn } from 'class-validator';
import { SELLER_ORDER_ACTIONS } from './order-lifecycle.js';
import type { SellerOrderAction } from './order-lifecycle.js';
export class InspectionDto {
  @ApiProperty() @IsBoolean() accepted!: boolean;
}
export class SellerOrderActionDto {
  @ApiProperty({ enum: SELLER_ORDER_ACTIONS }) @IsIn(SELLER_ORDER_ACTIONS) action!: SellerOrderAction;
}
