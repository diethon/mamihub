import type { AvailablePricingSuggestion, InsufficientPricingSuggestion, PricingInput, PricingReasonCode } from '../types/pricing';
import { formatCurrency } from '../utils/formatCurrency';

// These are backend-verified diagnostic messages, never free-form model reasons.
export function insufficientPricingDisplay(result: InsufficientPricingSuggestion) {
  const approved = new Set([
    'Nguồn giá tìm được chưa rõ tình trạng mới hay cũ, nên chưa thể dùng để định giá sản phẩm của bạn.',
    'Đã có giá tham khảo của hàng mới. Bạn cần bổ sung thời gian sử dụng để ước tính giá cho sản phẩm đã qua sử dụng.',
  ]);
  return { reasons: result.reasons.filter(reason => approved.has(reason)), searchMessage: result.marketSearchFailureReason === 'TIMEOUT'
    ? 'Lần tìm kiếm này chưa hoàn tất trong thời gian chờ. Bạn có thể thử lại sau.' : undefined };
}

// Render approved facts, never free-form model text (including older English responses).
export function pricingDisplay(result: AvailablePricingSuggestion, input?: PricingInput) {
  const internal = result.marketSources?.internalCount ?? result.similarListingCount;
  const external = result.marketSources?.externalCount ?? 0;
  const comparableCount = internal + external;
  const hasMarketData = comparableCount > 0;
  const retailEstimate = Boolean(!internal && result.marketDetails && result.marketDetails.newCount > 0 && result.marketDetails.usedCount === 0 && input?.condition !== 'NEW');
  const limited = result.confidence === 'LOW' || result.similarListingCount < 5 || internal < 3;
  const difference = result.recommendedPrice > 0 ? (result.sellerPrice - result.recommendedPrice) / result.recommendedPrice * 100 : 0;
  const summary = !hasMarketData ? `Chưa có đủ dữ liệu sản phẩm tương tự để đối chiếu. ${input?.originalPrice
    ? `Mức giá này được ước tính từ giá mua mới ${formatCurrency(input.originalPrice, 'đ')}, tình trạng và thời gian sử dụng bạn khai báo; chưa phải giá được xác nhận từ thị trường.`
    : 'Mức giá được ước tính dựa trên thông tin sản phẩm bạn cung cấp.'}` : limited
    ? result.priceAssessment === 'FAIR' ? 'Giá bạn nhập nằm trong khoảng tham khảo hiện có, nhưng dữ liệu chưa đủ để kết luận chắc chắn.'
      : result.priceAssessment === 'HIGH' ? 'Giá bạn nhập đang cao hơn mức tham khảo hiện có; cần thêm dữ liệu để đánh giá chính xác hơn.'
        : 'Giá bạn nhập đang thấp hơn mức tham khảo hiện có; cần thêm dữ liệu để đánh giá chính xác hơn.'
    : result.priceAssessment === 'FAIR' ? 'Giá bạn nhập khá phù hợp với khoảng tham khảo hiện có.'
      : result.priceAssessment === 'LOW' ? 'Giá bạn nhập đang thấp hơn mức tham khảo của các sản phẩm tương tự được tìm thấy.'
        : difference > 60 ? 'Giá bạn nhập cao đáng kể so với mức tham khảo của các sản phẩm tương tự được tìm thấy.'
          : difference > 30 ? 'Giá bạn nhập đang cao hơn mức tham khảo của các sản phẩm tương tự được tìm thấy.' : 'Giá bạn nhập hơi cao so với mức tham khảo hiện có.';
  const catalog: Record<PricingReasonCode, string> = {
    SOURCE_COUNTS: `Hệ thống tìm thấy ${internal} tin tương tự trên MamiHub và ${external} mức giá tham khảo từ thị trường.`,
    RETAIL_ADJUSTED: 'Các nguồn giá sản phẩm mới đã được điều chỉnh để tham khảo cho hàng đã qua sử dụng.',
    UNKNOWN_CONDITION: 'Các nguồn chưa rõ tình trạng sản phẩm không được dùng làm giá đối chiếu cho hàng đã qua sử dụng.',
    CONDITION_USAGE: 'Mức gợi ý có tính đến tình trạng sản phẩm và thông tin sử dụng bạn cung cấp.',
    DECLARED_DEFECTS: 'Khuyết điểm bạn khai báo đã được tính đến khi ước tính giá.',
    SPARSE_INTERNAL: 'Chưa có nhiều tin tương tự trên MamiHub để đối chiếu mặt bằng giá.',
    PRICE_SPREAD: 'Các mức giá tham khảo còn khác nhau khá nhiều; khoảng gợi ý được mở rộng để phản ánh sự khác biệt này.',
    STALE_REFERENCES: 'Một số mức giá tham khảo đã cũ hoặc chưa rõ thời điểm cập nhật.',
    ORIGINAL_PRICE_ESTIMATE: 'Ước tính dựa trên giá mua mới và tình trạng bạn khai báo; chưa có sản phẩm tương tự để đối chiếu.',
  };
  if (input) {
    const conditions = { NEW: 'Mới 100%', LIKE_NEW: 'Như mới', GOOD: 'Còn tốt', USED: 'Đã sử dụng' };
    const usages = { UNUSED: 'chưa sử dụng', UNDER_3_MONTHS: 'dưới 3 tháng', THREE_TO_SIX_MONTHS: '3–6 tháng', SIX_TO_TWELVE_MONTHS: '6–12 tháng', ONE_TO_TWO_YEARS: '1–2 năm', OVER_TWO_YEARS: 'trên 2 năm' };
    catalog.CONDITION_USAGE = `Sản phẩm được bạn khai báo ở tình trạng “${conditions[input.condition]}”${input.usageDuration ? `, thời gian sử dụng: ${usages[input.usageDuration]}` : ''}.`;
  }
  const codes: PricingReasonCode[] = result.reasonCodes?.length ? result.reasonCodes : [hasMarketData ? 'SOURCE_COUNTS' : 'ORIGINAL_PRICE_ESTIMATE'];
  return { summary, comparableCount, hasMarketData, rangeLabel: hasMarketData && !retailEstimate ? 'KHOẢNG GIÁ THAM KHẢO' : 'KHOẢNG GIÁ ƯỚC TÍNH',
    confidence: comparableCount > 1 && !retailEstimate ? result.confidence : 'LOW' as const,
    searchMessage: result.marketSearchFailureReason === 'TIMEOUT' ? hasMarketData
      ? 'Chưa thể lấy thêm dữ liệu thị trường ở lần phân tích này. Mức giá dưới đây dựa trên các tin tương tự hiện có.'
      : 'Chưa thể lấy dữ liệu thị trường ở lần phân tích này. Mức giá dưới đây chỉ mang tính ước tính.' : undefined,
    warnings: [...(input?.originalPrice && result.similarListingCount > 0 && input.originalPrice < result.recommendedPrice * 0.5 ? ['Giá mua mới bạn nhập thấp hơn nhiều so với dữ liệu tham khảo. Hãy kiểm tra lại số tiền; mức gợi ý này dựa trên giá thị trường.'] : []), ...(comparableCount === 1 ? ['Hiện MamiHub mới tìm được 1 giá tham khảo phù hợp, vì vậy mức đề xuất có độ tin cậy thấp.']
      : !hasMarketData ? ['Chưa tìm thấy đủ giá sản phẩm tương tự. Mức giá được ước tính dựa trên thông tin bạn cung cấp.']
        : limited ? ['Dữ liệu hiện tại còn hạn chế, vì vậy mức giá đề xuất chỉ mang tính tham khảo.'] : [])],
    reasons: [...new Set(codes)].filter(code => Object.hasOwn(catalog, code) &&
      (code !== 'RETAIL_ADJUSTED' || retailEstimate) &&
      (code !== 'UNKNOWN_CONDITION' || (result.marketDetails?.unknownCount ?? 0) > 0) &&
      (code !== 'DECLARED_DEFECTS' || input?.hasDefects === true)).slice(0, 4).map(code => catalog[code]) };
}
