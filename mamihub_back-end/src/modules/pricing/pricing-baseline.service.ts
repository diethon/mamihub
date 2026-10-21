import { Injectable } from '@nestjs/common';
import type { PricingSuggestionDto } from './pricing.dto.js';
import type { MarketReference, PricingBaseline } from './pricing.types.js';
import { PRICING_POLICY, productFactor, pricingConfidence } from './pricing.policy.js';

@Injectable()
export class PricingBaselineService {
  calculate(input: PricingSuggestionDto, market: MarketReference): PricingBaseline | null {
    const median = market.statistics.medianPrice;
    const original = input.originalPrice && input.originalPrice > 0 ? input.originalPrice : null;
    if (!median && (!original || (!input.usageDuration && input.condition !== 'NEW'))) return null;
    // Market prices already reflect used condition. Adjust relative to comparable condition/usage,
    // rather than discounting the market median as if it were a new retail price.
    const amount = median ? (market.targetAdjusted ? median : median * productFactor(input) / market.typicalFactor) : (original ?? 0) * productFactor(input);
    // Declared purchase price only anchors a rule fallback. It must not silently
    // override independent market evidence (e.g. a missing zero in user input).
    const cap = median ? PRICING_POLICY.maxPrice : Math.min(original ?? PRICING_POLICY.maxPrice, PRICING_POLICY.maxPrice);
    const round = (value: number) => Math.min(cap, Math.max(1, Math.round(value / PRICING_POLICY.rounding) * PRICING_POLICY.rounding));
    const recommendedPrice = round(Math.min(amount, cap));
    const externalCount = market.summary?.external.statistics.similarListingCount ?? 0;
    const internalCount = market.summary?.internal.statistics.similarListingCount ?? market.statistics.similarListingCount;
    const marketReason = externalCount ? (internalCount ? 'Tham khảo tin Mamihub và dữ liệu thị trường bên ngoài; dữ liệu Mamihub được ưu tiên.' : 'Tham khảo dữ liệu thị trường bên ngoài; chưa có tin Mamihub tương tự.') : 'Tham khảo giá chào bán của các tin tương tự trên Mamihub, không phải giá giao dịch đã hoàn tất.';
    const reasons = [median ? marketReason : 'Ước tính từ giá mua mới và tình trạng bạn cung cấp; chưa có tin tương tự.'];
    if (input.usageDuration) reasons.push('Mức tham khảo có điều chỉnh theo thời gian sử dụng.');
    if (input.hasDefects) reasons.push('Khuyết điểm được khai báo làm giảm giá tham khảo.');
    if (!input.originalPrice || !input.usageDuration || input.hasDefects == null) reasons.push('Một số thông tin còn thiếu nên mức giá chỉ là ước tính.');
    const width = PRICING_POLICY.confidenceRange[pricingConfidence(input, market)];
    const min = Math.min(recommendedPrice * (1 - width), market.percentiles?.p25 || recommendedPrice);
    const max = Math.max(recommendedPrice * (1 + width), market.percentiles?.p75 || recommendedPrice);
    return { recommendedPrice, minPrice: round(min), maxPrice: round(max), reasons: reasons.slice(0, PRICING_POLICY.maxReasons) };
  }
}
