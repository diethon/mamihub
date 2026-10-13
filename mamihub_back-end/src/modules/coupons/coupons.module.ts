import { Module } from '@nestjs/common';
import { CouponsService } from './coupons.service.js';
// Preserve the legacy service/controller source and tables, but do not publish coupon APIs in the MVP.
@Module({ providers: [CouponsService], exports: [CouponsService] })
export class CouponsModule {}
