import { MapPin, Lightbulb, Image } from 'lucide-react';
import { formatCurrency } from '../../../utils/formatCurrency';
import type { ListingPreviewData } from '../../../types/screens';
import { ListingImage } from '../../../components/common/ListingImage';
export function ListingPreview({ data }: { data: ListingPreviewData }) {
  const { product } = data;
  return <aside className="min-w-0 space-y-4 lg:col-span-5 lg:sticky lg:top-36">
    <h2 className="text-lg font-semibold">Xem trước tin đăng</h2>
    <article className="overflow-hidden rounded-2xl border border-border bg-white">
      <div className="aspect-square bg-surface-container-low">{product.images[0] ? <ListingImage id="preview-image" src={product.images[0]} alt={data.imageAlt} className="size-full object-cover" /> : <div className="flex size-full flex-col items-center justify-center gap-3 text-secondary"><Image size={40} strokeWidth={1.5} /><p>Ảnh sản phẩm sẽ hiển thị tại đây</p></div>}</div>
      <div className="space-y-3 p-5 md:p-6"><p id="preview-price" className="font-display text-3xl font-bold text-primary">{product.listingType === 'FREE_EXCHANGE' ? 'Tặng 0đ' : formatCurrency(product.price)}</p>{product.originalPrice > product.price && product.listingType === 'SALE' && <p id="preview-original-price" className="text-sm text-secondary line-through">{formatCurrency(product.originalPrice)}</p>}
        <h3 id="preview-title" className="break-words text-lg font-semibold">{product.name || 'Tên sản phẩm'}</h3><p id="preview-condition-badge" className="text-sm text-secondary">{data.conditionLabel} · {data.sizeLabel}</p><p id="preview-desc" className="break-words text-sm leading-6 text-secondary">{data.descriptionExcerpt || 'Mô tả tình trạng và những chi tiết cần biết về sản phẩm.'}</p>
        {data.location && <p className="flex items-start gap-2 text-sm text-secondary"><MapPin size={16} className="mt-0.5 shrink-0" /><span id="preview-location">{data.location}</span></p>}
        <div className="flex items-center gap-3 border-t border-border pt-4">{data.sellerAvatar ? <ListingImage src={data.sellerAvatar} alt="" className="size-10 rounded-full object-cover" /> : <span className="flex size-10 items-center justify-center rounded-full bg-secondary-container font-semibold text-primary">{data.sellerName.slice(0, 1)}</span>}<span className="text-sm font-medium">{data.sellerName}</span></div>
      </div>
    </article>
    <p className="flex gap-3 rounded-2xl bg-surface-container-low p-4 text-sm leading-6 text-secondary"><Lightbulb size={20} className="mt-1 shrink-0 text-primary" />Ảnh rõ nét và mô tả đúng tình trạng giúp người mua hiểu sản phẩm trước khi liên hệ.</p>
  </aside>;
}