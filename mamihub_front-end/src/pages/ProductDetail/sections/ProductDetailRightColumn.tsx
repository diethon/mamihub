import { FREE_EXCHANGE_ENABLED } from '../../../lib/features';
import { useDemo } from "../../../context/DemoContext";
import { formatCurrency } from "../../../utils/formatCurrency";
import type { ProductDetailRightColumnData } from "../../../types/screens";
import { ExchangeAction } from '../../../components/product/ExchangeAction';
import { ReportButton } from '../../../components/common/ReportButton';
import { Button } from '../../../components/ui/button';
import { Link } from 'react-router';
import { MapPin, ShoppingBag, ShoppingCart, ChevronRight } from 'lucide-react';
export function ProductDetailRightColumn({
  data,
}: {
  data: ProductDetailRightColumnData;
}) {
  const { user } = useDemo();
  return <div className="lg:col-span-5 min-w-0 space-y-5 lg:sticky lg:top-32">
    <section className="rounded-2xl border border-border bg-white p-5 md:p-6 space-y-5">
      <div className="flex flex-wrap items-center gap-3 text-sm"><span className="rounded-full bg-surface-container-low px-3 py-1 text-primary">{data.conditionLabel}</span><span className="flex items-center gap-1.5 text-secondary"><MapPin size={16} />{data.location}</span></div>
      <h1 className="font-display text-3xl md:text-4xl font-bold leading-tight">{data.product.name}</h1>
      <div className="rounded-2xl bg-surface-container-low p-5"><p className="mb-2 text-sm text-secondary">{data.product.listingType === 'FREE_EXCHANGE' ? 'Cho tặng trong cộng đồng' : 'Giá sản phẩm'}</p><div className="flex flex-wrap items-baseline gap-3"><strong className="font-display text-4xl text-primary">{data.product.listingType === 'FREE_EXCHANGE' ? 'Tặng 0đ' : formatCurrency(data.product.price)}</strong>{data.product.originalPrice > data.product.price && <span className="text-sm text-secondary line-through">{formatCurrency(data.product.originalPrice)}</span>}</div></div>
      {data.product.listingType === 'SALE' && typeof data.product.stock === 'number' && <p id="product-stock" className="text-sm font-medium text-secondary">{data.product.stock > 0 ? `Còn ${data.product.stock} sản phẩm` : 'Đã hết hàng'}</p>}
      <Link to={`/profile?seller=${data.product.sellerId}`} className="flex items-center gap-3 rounded-2xl border border-border p-4"><span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary-container font-semibold text-primary">{data.sellerAvatar ? <img src={data.sellerAvatar} alt="" className="size-full object-cover" /> : data.sellerName.charAt(0)}</span><div className="min-w-0 flex-1"><p className="text-xs text-secondary">Người bán</p><p className="truncate font-semibold">{data.sellerName}</p></div><ChevronRight size={18} className="text-secondary" /></Link>
      <div className="space-y-3">
        {data.product.listingType === 'FREE_EXCHANGE' ? <ExchangeAction productId={data.product.id} ownerId={data.product.sellerId} /> : <><Button id="buy-now-btn" className="w-full h-12 rounded-xl" disabled={data.product.status !== 'ACTIVE' || data.product.sellerId === user?.id || data.product.allowCod === false || data.product.stock === 0} data-demo-action="buy" data-demo-id={data.product.id}><ShoppingBag size={18} />Mua ngay · COD</Button><Button variant="secondary" className="w-full h-11 rounded-xl" disabled={data.product.status !== 'ACTIVE' || data.product.sellerId === user?.id || data.product.allowCod === false || data.product.stock === 0} data-demo-action="add-cart" data-demo-id={data.product.id}><ShoppingCart size={18} />Thêm vào giỏ</Button></>}
      </div>
      {data.product.sellerId === user?.id && <p className="text-sm text-secondary">Đây là sản phẩm của bạn. Quản lý tin trong mục Tin của tôi.</p>}
      {data.product.status === 'SOLD' && <p role="status" className="text-sm text-secondary">Sản phẩm đã bán.</p>}
      {data.product.status === 'RESERVED' && <p role="status" className="text-sm text-secondary">Sản phẩm đang được giữ cho người mua đã đặt trước. Hiện chưa thể đặt mua.</p>}
      <ReportButton productId={data.product.id} />
    </section>
    <p className="px-2 text-sm leading-relaxed text-secondary">Thanh toán khi nhận hàng (COD).{FREE_EXCHANGE_ENABLED && ' Tin tặng 0đ được xử lý qua yêu cầu nhận riêng.'}</p>
  </div>;
}
