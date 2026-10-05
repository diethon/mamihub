import { useNavigate } from 'react-router';
import { useDemo } from '../../../context/DemoContext';
import type { CartRightColumnData } from '../../../types/screens';
import { Button } from '../../../components/ui/button';
import { OrderTotalsSummary } from '../../../components/common/OrderTotalsSummary';
import { ArrowRight, Info } from 'lucide-react';

export function CartRightColumn({ data }: { data: CartRightColumnData }) {
  const { account, pending, quoteError } = useDemo();
  const navigate = useNavigate();
  return <aside aria-label="Tóm tắt giỏ hàng" className="cart-summary lg:col-span-4 min-w-0 rounded-2xl shadow-[0_2px_10px_rgba(15,23,42,0.03)]"><OrderTotalsSummary totals={data.totals}>
    <p className="text-sm text-secondary">{account.selected.length} sản phẩm đã chọn · {data.parcelCount} người bán</p>
    {quoteError && <p role="alert" className="text-sm text-destructive">{quoteError}</p>}
    {pending && <p role="status" className="text-sm text-secondary">Đang cập nhật đơn hàng...</p>}
    <Button className="h-12 w-full rounded-xl font-semibold disabled:bg-secondary-container disabled:text-secondary disabled:opacity-100 disabled:cursor-not-allowed" disabled={!account.selected.length || pending || Boolean(quoteError)} onClick={() => navigate('/checkout')}>{data.checkoutLabel}<ArrowRight size={18} aria-hidden="true" /></Button>
    <p className="flex items-start gap-2 text-[13px] leading-5 text-secondary"><Info size={15} className="mt-0.5 shrink-0" aria-hidden="true" /><span>Giá và tồn kho được kiểm tra khi đặt đơn. Thanh toán khi nhận hàng (COD).</span></p>
  </OrderTotalsSummary></aside>;
}
