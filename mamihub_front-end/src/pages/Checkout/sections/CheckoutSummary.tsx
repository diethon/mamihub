import { useDemo } from '../../../context/DemoContext';
import type { CheckoutSummaryData } from '../../../types/screens';
import { Button } from '../../../components/ui/button';
import { OrderTotalsSummary } from '../../../components/common/OrderTotalsSummary';
import { Link } from 'react-router';
import { LockKeyhole } from 'lucide-react';

export function CheckoutSummary({ data }: { data: CheckoutSummaryData }) {
  const { placeOrder, account, pending, quoteError, state, mode } = useDemo();
  return <aside className="lg:col-span-4 min-w-0 lg:sticky lg:top-32"><OrderTotalsSummary totals={data.totals}>
    <p className="text-sm text-secondary">{data.itemCountLabel} sản phẩm · Thanh toán COD</p>
    {quoteError && <p role="alert" className="text-sm text-destructive">{quoteError}</p>}
    {mode === 'api' && !state.address.id && <p role="alert" className="text-sm text-destructive">Thêm địa chỉ nhận hàng trước khi đặt đơn.</p>}
    {pending && <p role="status" className="text-sm text-secondary">Đang cập nhật đơn hàng...</p>}
    <Button className="h-12 w-full rounded-xl" disabled={!account.selected.length || pending || Boolean(quoteError) || (mode === 'api' && !state.address.id)} onClick={() => {
      const selected = document.querySelector<HTMLInputElement>('input[name="payment_method"]:checked')?.value.toLowerCase();
      placeOrder(selected === 'cod' ? 'COD' : selected === 'card' ? 'CARD' : 'ESCROW_QR');
    }}><LockKeyhole size={18} />Đặt hàng</Button>
    <p className="text-xs leading-relaxed text-secondary">Bằng việc đặt hàng, bạn đồng ý với <Link to="/help#buy" className="text-primary underline">Quy chế Mamihub</Link>.</p>
  </OrderTotalsSummary></aside>;
}