import { BadRequestException } from '@nestjs/common';

/** Shared release rule for new SALE transactions, including future PurchaseRequests. */
export function assertNoCoupon(input: object): void {
  if (Object.hasOwn(input, 'couponCode')) {
    throw new BadRequestException('MVP không hỗ trợ mã giảm giá hoặc voucher.');
  }
}
