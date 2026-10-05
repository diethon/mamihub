import { useNavigate } from 'react-router';
import { useDemo } from '../../../context/DemoContext';
import type { CartRightColumnData } from '../../../types/screens';
import { Button } from '../../../components/ui/button';
import { OrderTotalsSummary } from '../../../components/common/OrderTotalsSummary';
import { ArrowRight } from 'lucide-react';

export function CartRightColumn({ data }: { data: CartRightColumnData }) {
  const { account, pending, quoteError } = useDemo();
  const navigate = useNavigate();
  return <aside className="lg:col-span-4 min-w-0 lg:sticky lg:top-32"><OrderTotalsSummary totals={data.totals}>
    <p className="text-sm text-secondary">{account.selected.length} sản phẩm đã chọn · {data.parcelCount} người bán</p>
    {quoteError && <p role="alert" className="text-sm text-destructive">{quoteError}</p>}
    {pending && <p role="status" className="text-sm text-secondary">Đang cập nhật đơn hàng...</p>}
    <Button className="h-12 w-full rounded-xl" disabled={!account.selected.length || pending || Boolean(quoteError)} onClick={() => navigate('/checkout')}>{data.checkoutLabel}<ArrowRight size={18} /></Button>
    <p className="text-xs leading-relaxed text-secondary">Giá và tồn kho được kiểm tra khi đặt đơn. Thanh toán khi nhận hàng (COD).</p>
  </OrderTotalsSummary></aside>;
}