import type { PricingSuggestionDto } from './pricing.dto.js';
import type { MarketReference, MarketSources, PriceAssessment, PricingConfidence, PricingReasonCode } from './pricing.types.js';
import { PRICING_POLICY } from './pricing.policy.js';

export const LIMITED_PRICING_WARNING = 'Dữ liệu hiện tại còn hạn chế, vì vậy mức giá đề xuất chỉ mang tính tham khảo.';
export const UNKNOWN_PRICING_REASON = 'Nguồn giá tìm được chưa rõ tình trạng mới hay cũ, nên chưa thể dùng để định giá sản phẩm của bạn.';
export const RETAIL_USAGE_REQUIRED_REASON = 'Đã có giá tham khảo của hàng mới. Bạn cần bổ sung thời gian sử dụng để ước tính giá cho sản phẩm đã qua sử dụng.';
export const ORIGINAL_PRICE_CONFLICT_WARNING = 'Giá mua mới bạn nhập thấp hơn nhiều so với dữ liệu tham khảo. Hãy kiểm tra lại số tiền; mức gợi ý này dựa trên giá thị trường.';
export function insufficientPricingReasons(input: PricingSuggestionDto, market: MarketReference): string[] {
  const external = market.summary?.external;
  const detail = (external?.evidence?.unknownCount ?? 0) > 0 ? UNKNOWN_PRICING_REASON :
    (external?.evidence?.newCount ?? 0) > 0 && input.condition !== 'NEW' && !input.usageDuration ? RETAIL_USAGE_REQUIRED_REASON : null;
  return [...(detail ? [detail] : []), 'Chưa đủ dữ liệu để đưa ra mức giá đáng tin cậy. Bạn vẫn có thể đăng sản phẩm với mức giá đã chọn.'];
}
export function limitedPricingEvidence(count: number, sources: MarketSources): boolean { return count < 5 || sources.internalCount < 3; }
export function pricingSummary(assessment: PriceAssessment, confidence: PricingConfidence, limited: boolean, difference: number): string {
  if (confidence === 'LOW' || limited) return assessment === 'HIGH' ? 'Giá bạn nhập đang cao hơn mức tham khảo hiện có; cần thêm dữ liệu để đánh giá chính xác hơn.' :
    assessment === 'LOW' ? 'Giá bạn nhập đang thấp hơn mức tham khảo hiện có; cần thêm dữ liệu để đánh giá chính xác hơn.' : 'Giá bạn nhập nằm trong khoảng tham khảo hiện có, nhưng dữ liệu chưa đủ để kết luận chắc chắn.';
  if (assessment === 'LOW') return 'Giá bạn nhập đang thấp hơn mức tham khảo của các sản phẩm tương tự được tìm thấy.';
  if (assessment === 'FAIR') return 'Giá bạn nhập khá phù hợp với khoảng tham khảo hiện có.';
  return difference > 60 ? 'Giá bạn nhập cao đáng kể so với mức tham khảo của các sản phẩm tương tự được tìm thấy.' :
    difference > 30 ? 'Giá bạn nhập đang cao hơn mức tham khảo của các sản phẩm tương tự được tìm thấy.' : 'Giá bạn nhập hơi cao so với mức tham khảo hiện có.';
}
export function pricingReason(code: PricingReasonCode, sources: MarketSources): string {
  const texts: Record<PricingReasonCode, string> = {
    SOURCE_COUNTS: `Hệ thống tìm thấy ${sources.internalCount} tin tương tự trên Mamihub và ${sources.externalCount} mức giá tham khảo từ thị trường.`,
    RETAIL_ADJUSTED: 'Các nguồn giá sản phẩm mới đã được điều chỉnh để tham khảo cho hàng đã qua sử dụng.',
    UNKNOWN_CONDITION: 'Các nguồn chưa rõ tình trạng sản phẩm không được dùng làm giá đối chiếu cho hàng đã qua sử dụng.',
    CONDITION_USAGE: 'Mức gợi ý có tính đến tình trạng sản phẩm và thông tin sử dụng bạn cung cấp.',
    DECLARED_DEFECTS: 'Khuyết điểm bạn khai báo đã được tính đến khi ước tính giá.',
    SPARSE_INTERNAL: 'Chưa có nhiều tin tương tự trên Mamihub để đối chiếu mặt bằng giá.',
    PRICE_SPREAD: 'Các mức giá tham khảo còn khác nhau khá nhiều; khoảng gợi ý được mở rộng để phản ánh sự khác biệt này.',
    STALE_REFERENCES: 'Một số mức giá tham khảo đã cũ hoặc chưa rõ thời điểm cập nhật.',
    ORIGINAL_PRICE_ESTIMATE: 'Ước tính dựa trên giá mua mới và tình trạng bạn khai báo; chưa có sản phẩm tương tự để đối chiếu.',
  };
  return texts[code];
}
export function pricingNarrative(input: PricingSuggestionDto, market: MarketReference, confidence: PricingConfidence, assessment: PriceAssessment, difference: number) {
  const count = market.statistics.similarListingCount;
  const sources = { internalCount: market.summary?.internal.statistics.similarListingCount ?? count, externalCount: market.summary?.external.statistics.similarListingCount ?? 0 };
  const limited = limitedPricingEvidence(count, sources);
  const external = market.summary?.external.evidence;
  const candidates: PricingReasonCode[] = count ? ['SOURCE_COUNTS', 'CONDITION_USAGE'] : ['ORIGINAL_PRICE_ESTIMATE', 'CONDITION_USAGE'];
  if ((external?.newCount ?? 0) > 0 && !(external?.usedCount ?? 0) && sources.externalCount && input.condition !== 'NEW') candidates.push('RETAIL_ADJUSTED');
  if ((external?.unknownCount ?? 0) > 0) candidates.push('UNKNOWN_CONDITION');
  if (input.hasDefects) candidates.push('DECLARED_DEFECTS');
  if (count && sources.internalCount < 3) candidates.push('SPARSE_INTERNAL');
  const spread = market.statistics.medianPrice ? ((market.statistics.maxPrice ?? 0) - (market.statistics.minPrice ?? 0)) / market.statistics.medianPrice : 0;
  if (spread > PRICING_POLICY.confidence.highSpread || (market.evidence?.sourceDisagreement ?? 0) > PRICING_POLICY.confidence.highSpread) candidates.push('PRICE_SPREAD');
  if (count && (market.evidence?.recentRatio ?? 0) < 0.8) candidates.push('STALE_REFERENCES');
  const conditionLabels = { NEW: 'Mới 100%', LIKE_NEW: 'Như mới', GOOD: 'Còn tốt', USED: 'Đã sử dụng' };
  const usageLabels = { UNUSED: 'chưa sử dụng', UNDER_3_MONTHS: 'dưới 3 tháng', THREE_TO_SIX_MONTHS: '3–6 tháng', SIX_TO_TWELVE_MONTHS: '6–12 tháng', ONE_TO_TWO_YEARS: '1–2 năm', OVER_TWO_YEARS: 'trên 2 năm' };
  const conditionReason = `Sản phẩm được bạn khai báo ở tình trạng “${conditionLabels[input.condition]}”${input.usageDuration ? `, thời gian sử dụng: ${usageLabels[input.usageDuration]}` : ''}.`;
  const originalConflict = input.originalPrice && market.statistics.medianPrice && input.originalPrice < market.statistics.medianPrice * 0.5;
  const summary = count ? pricingSummary(assessment, confidence, limited, difference)
    : 'Mức giá được ước tính từ giá mua mới và tình trạng bạn khai báo; chưa có giá thị trường đủ điều kiện để đối chiếu.';
  return { sources, summary, warnings: count === 1 ? ['Hiện Mamihub mới tìm được 1 giá tham khảo phù hợp, vì vậy mức đề xuất có độ tin cậy thấp.'] : !count ? ['Chưa tìm thấy đủ giá sản phẩm tương tự. Mức giá được ước tính dựa trên thông tin bạn cung cấp.'] : confidence === 'LOW' || limited ? [LIMITED_PRICING_WARNING] : [],
    candidates: candidates.map(code => ({ code, text: code === 'CONDITION_USAGE' ? conditionReason : pricingReason(code, sources) })),
    ...(originalConflict ? { warnings: [ORIGINAL_PRICE_CONFLICT_WARNING, ...(confidence === 'LOW' || limited ? [LIMITED_PRICING_WARNING] : [])] } : {}) };
}
