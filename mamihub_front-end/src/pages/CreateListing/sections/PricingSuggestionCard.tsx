import { LoadingMark } from '../../../components/common/LoadingIndicator';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { useState } from 'react';
import { Info, Lightbulb, Sparkles } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../../components/ui/tooltip';
import { Button } from '../../../components/ui/button';
import { usePricingSuggestion } from '../../../hooks/usePricingSuggestion';
import type { PricingInput } from '../../../types/pricing';
import { formatCurrency } from '../../../utils/formatCurrency';
import { priceDigits } from '../listingPrice';
import { insufficientPricingDisplay, pricingDisplay } from '../../../lib/pricingText';
import type { ListingInput, ListingValues } from '../listingSchema';

const confidenceLabels = { LOW: 'Thấp', MEDIUM: 'Trung bình', HIGH: 'Cao' };
const confidenceHelp = {
  HIGH: 'Có nhiều sản phẩm tương tự và thông tin đối chiếu tốt.',
  MEDIUM: 'Có một số dữ liệu tham khảo nhưng chưa đầy đủ.',
  LOW: 'Dữ liệu ít, mức giá chỉ là ước tính sơ bộ.',
};
const money = (value: number) => formatCurrency(value, 'đ');

export function PricingSuggestionCard({ form }: { form: UseFormReturn<ListingInput, unknown, ListingValues> }) {
  const values = useWatch({ control: form.control });
  const mutation = usePricingSuggestion();
  const [confidenceOpen, setConfidenceOpen] = useState(false);
  const sellerPrice = Number(priceDigits(values.price ?? ''));
  const originalPrice = Number(priceDigits(values.originalPrice ?? ''));
  const input: PricingInput = {
    listingType: 'SALE', name: values.name?.trim() ?? '', categoryId: values.categoryId ?? '',
    condition: values.condition ?? 'GOOD', sellerPrice,
    originalPrice: originalPrice > 0 ? originalPrice : undefined,
    brand: values.brand?.trim() || null, model: values.model?.trim() || null,
    usageDuration: values.usageDuration || null,
    hasDefects: values.hasDefects ?? null,
    defectDescription: values.hasDefects === true ? values.defectDescription?.trim() || null : null,
  };
  const ready = input.name.length >= 3 && input.name.length <= 200 && Boolean(input.categoryId && values.condition) &&
    Number.isSafeInteger(sellerPrice) && sellerPrice > 0 && sellerPrice <= 1000000000 &&
    Number.isSafeInteger(originalPrice) && originalPrice >= 0 && originalPrice <= 1000000000 &&
    (input.hasDefects !== true || (input.defectDescription?.length ?? 0) >= 3);
  // An old response must never apply to a different product or edited pricing input.
  const current = JSON.stringify(mutation.variables) === JSON.stringify(input);
  const result = current ? mutation.data : undefined;
  const display = result?.status === 'AVAILABLE' ? pricingDisplay(result, input) : undefined;
  const insufficient = result?.status === 'INSUFFICIENT_DATA' ? insufficientPricingDisplay(result) : undefined;
  const unclassifiedMatches = result?.matchedProducts?.filter(item => item.condition === 'UNKNOWN' || item.price === null) ?? [];
  const identityLabel = result?.productIdentity && [...new Map([result.productIdentity.brand, result.productIdentity.model]
    .filter((value): value is string => Boolean(value))
    .map(value => [value.toLowerCase().replace(/[\s_-]/gu, ''), value])).values()].join(' · ');
  if (values.listingType !== 'SALE') return null;

  return <section aria-label="Gợi ý giá MamiHub" aria-busy={mutation.isPending} className="space-y-4 rounded-xl border border-secondary-container bg-surface-container-low p-4 text-sm text-on-surface">
    <div className="flex items-center gap-2 font-semibold"><Sparkles className="size-5 text-action" aria-hidden="true" />Gợi ý giá MamiHub</div>
    {result?.status !== 'AVAILABLE' && <p className="text-secondary leading-6">Đối chiếu tin đăng tương tự trên MamiHub và giá rao bán trên web để tham khảo mức giá phù hợp.</p>}
    <Button type="button" variant={result?.status === 'AVAILABLE' ? 'outline' : 'secondary'} className={result?.status === 'AVAILABLE' ? 'h-8' : undefined} aria-label="Phân tích giá thị trường" disabled={!ready || mutation.isPending} onClick={() => mutation.mutate(input)}>
      {mutation.isPending && <LoadingMark className="size-4  " aria-hidden="true" />}
      {mutation.isPending ? 'Đang phân tích giá...' : result?.status === 'AVAILABLE' ? 'Phân tích lại' : 'Phân tích giá thị trường'}
    </Button>
    {!ready && <p className="text-secondary">Nhập tên, danh mục, tình trạng và giá bán hợp lệ. Nếu có khuyết điểm, hãy mô tả để phân tích chính xác hơn.</p>}
    {ready && (!input.brand || !input.model || input.brand.toLocaleLowerCase('vi') === input.model.toLocaleLowerCase('vi')) && <p className="text-sm leading-6 text-secondary">Có thể tìm bằng tên sản phẩm; mã rõ ràng trong tên sẽ được dùng để đối chiếu. Bổ sung hãng/model nếu bạn biết. Hiện MamiHub chưa nhận diện qua ảnh.</p>}
    {mutation.isPending && <p role="status">{mutation.stage === 'MARKET_SEARCH' ? 'Đang tham khảo thêm giá thị trường...' : 'MamiHub đang phân tích giá...'}</p>}
    {current && mutation.isError && <p role="alert" className="text-error">Chưa thể phân tích giá. Bạn vẫn có thể đăng sản phẩm với mức giá đã chọn. Hãy thử lại sau.</p>}
    {result?.productIdentity && <p className="text-sm text-secondary">Đang đối chiếu: <span className="font-medium text-on-surface">{identityLabel || result.productIdentity.name}</span></p>}
    {unclassifiedMatches.length > 0 && <div className="space-y-3 rounded-lg border border-border bg-white p-3">
      <p className="font-medium">Đã tìm thấy sản phẩm có tên/mã phù hợp</p>
      <p className="text-sm leading-6 text-secondary">Đây là các trang có tên/mã phù hợp. Nguồn chưa có giá rõ ràng hoặc chưa xác định mới/cũ chưa được dùng để tính giá gợi ý.</p>
      <ul className="space-y-3">{unclassifiedMatches.map(item => <li key={item.sourceUrl} className="space-y-1 text-sm">
        <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="break-words font-medium text-action underline underline-offset-2">{item.title}</a>
        <p className="text-secondary">{item.price === null ? 'Chưa lấy được giá rõ ràng' : `${money(item.price)} · Chưa rõ mới/cũ`}</p>
      </li>)}</ul>
    </div>}
    {result?.status === 'INSUFFICIENT_DATA' && <div role="status" className="space-y-2"><p>Chưa đủ dữ liệu để đưa ra mức giá đáng tin cậy.</p>
      {insufficient?.searchMessage && <p>{insufficient.searchMessage}</p>}
      {insufficient?.reasons.map(reason => <p key={reason}>{reason}</p>)}
      <p>Bạn có thể bổ sung giá mua mới và thời gian sử dụng để MamiHub ước tính theo tình trạng sản phẩm.</p><p>Bạn vẫn có thể đăng sản phẩm với mức giá đã chọn.</p></div>}
    {result?.status === 'AVAILABLE' && <div role="status" className="space-y-4">
      <p className="font-semibold">{result.source === 'AI' ? 'Phân tích bởi MamiHub AI' : 'Gợi ý ước tính'}</p>
      {display?.searchMessage && <p className="text-secondary">{display.searchMessage}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><p className="text-xs text-secondary">{display?.rangeLabel}</p><p className="mt-1 font-semibold text-base">{money(result.minPrice)} – {money(result.maxPrice)}</p></div>
        <div><p className="text-xs text-secondary">GIÁ ĐỀ XUẤT</p><p className="mt-1 text-xl font-semibold text-action">{money(result.recommendedPrice)}</p></div>
      </div>
      <p>{result.aiSummary ?? display?.summary}</p>
      {Boolean(result.referenceProducts?.length) && <details className="rounded-lg border border-border bg-white p-3">
        <summary className="cursor-pointer font-medium focus-visible:outline-2 focus-visible:outline-action">Xem nguồn giá đối chiếu</summary>
        <p className="mt-2 text-sm leading-6 text-secondary">Đây là giá tại nguồn trước khi điều chỉnh theo tình trạng và thời gian sử dụng của sản phẩm bạn bán.</p>
        <ul className="mt-3 space-y-3">{result.referenceProducts?.map(item => <li key={item.sourceUrl} className="space-y-1 text-sm">
          <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-action underline underline-offset-2">{item.title}</a>
          <p className="text-secondary">{money(item.price)} · {item.condition === 'NEW' ? 'Hàng mới' : 'Đã qua sử dụng'}</p>
        </li>)}</ul>
      </details>}
      <details className="border-t border-secondary-container pt-3">
        <summary className="cursor-pointer rounded-md font-medium leading-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"><Lightbulb className="mr-1 inline size-4 text-action" aria-hidden="true" />Vì sao MamiHub đề xuất mức giá này?</summary>
        <ul className="mt-3 list-disc pl-5 space-y-2 leading-6 text-secondary">{display?.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
      </details>
      <div className="space-y-2 text-secondary">
        <p>Nguồn đã dùng để tính giá: {result.marketSources?.internalCount ?? result.similarListingCount} tin MamiHub + {result.marketSources?.externalCount ?? 0} nguồn tham khảo thị trường</p>
        {Boolean(result.marketDetails?.newCount) && <p className="text-xs leading-5">{result.marketDetails?.newCount} giá hàng mới {result.marketDetails?.usedCount || !result.marketSources?.externalCount ? 'được giữ riêng để đối chiếu, không gộp vào giá hàng cũ.' : input.condition === 'NEW' ? 'được dùng để đối chiếu.' : 'được dùng để ước tính theo tình trạng và thời gian sử dụng bạn khai báo.'}</p>}
        {Boolean(result.marketDetails?.unknownCount) && <p className="text-xs leading-5">{result.marketDetails?.unknownCount} nguồn chưa rõ tình trạng được loại khỏi mức giá đối chiếu.</p>}
        <div>
          {display?.hasMarketData && <span>{`${display.comparableCount} sản phẩm tương tự · `}</span>}
          <span className="inline-flex items-center gap-1 align-middle">
          <span>Độ tin cậy: {confidenceLabels[display?.confidence ?? 'LOW']}</span>
          <Tooltip open={confidenceOpen} onOpenChange={setConfidenceOpen}>
            <TooltipTrigger asChild><button type="button" aria-label="Giải thích độ tin cậy" onClick={event => { event.preventDefault(); setConfidenceOpen(true); }} className="inline-flex size-8 items-center justify-center rounded-full text-secondary hover:bg-secondary-container focus-visible:outline-2 focus-visible:outline-action"><Info className="size-4" aria-hidden="true" /></button></TooltipTrigger>
            <TooltipContent className="max-w-64 text-sm leading-6">{confidenceHelp[display?.confidence ?? 'LOW']}</TooltipContent>
          </Tooltip>
          </span>
        </div>
        {display?.warnings.map(warning => <p key={warning} className="text-sm leading-6">{warning}</p>)}
      </div>
      <Button type="button" className="w-full sm:w-auto" onClick={() => {
        form.setValue('price', String(result.recommendedPrice), { shouldDirty: true, shouldValidate: true, shouldTouch: true });
        mutation.reset();
      }}>Dùng giá {money(result.recommendedPrice)}</Button>
    </div>}
    {!current && mutation.data && <p className="text-secondary">Thông tin đã thay đổi. Bấm phân tích lại để cập nhật gợi ý.</p>}
    <p className="text-xs leading-5 text-secondary">Giá gợi ý chỉ mang tính tham khảo. Giá cuối cùng do người bán quyết định.</p>
  </section>;
}
