import { ListingImage } from '../../../components/common/ListingImage';
import { useState } from "react";
import { Link } from "react-router";
import type { Product } from "../../../types";
import { Icon } from "../../../components/common/Icon";
import { formatCurrency } from "../../../utils/formatCurrency";
import { useDemo } from '../../../context/DemoContext';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { marketplace } from '../../../api/marketplace.api';
import { toast } from 'sonner';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Package, Plus, Sparkles, Lock } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../../components/ui/dialog';
import { PlusUpgradeDialog } from '../../../components/subscription/PlusUpgradeDialog';

export function ProfileListings({
  products,
  own,
}: {
  products: Product[];
  own: boolean;
}) {
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [deleteId, setDeleteId] = useState<string>();
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const { mode, user, saveProduct, pending } = useDemo();
  const client = useQueryClient();
  const quotaQuery = useQuery({
    queryKey: ['listing-quota', user?.id],
    queryFn: marketplace.listingQuota,
    enabled: Boolean(user && mode === 'api'),
  });
  const quota = quotaQuery.data;
  const remove = useMutation({ mutationFn: marketplace.deleteProduct, onSuccess: async () => { await Promise.all(['own-products', 'products', 'listing-quota'].map(key => client.invalidateQueries({ queryKey: [key] }))); toast.success('Đã ẩn và xóa tin khỏi danh sách.'); }, onError: error => toast.error(error.message) });
  const activeCount = products.filter(p => !['SOLD', 'HIDDEN'].includes(p.status)).length;
  const labels = {
    ACTIVE: "Đang hiển thị",
    PENDING: "Chờ duyệt",
    REJECTED: "Bị từ chối",
    DRAFT: "Bản nháp",
    SOLD: "Đã bán",
    RESERVED: "Đang giao dịch",
    HIDDEN: "Đã ẩn",
  };
  const visible = products.filter(
    (product) => (filter === "ALL" || product.status === filter) && product.name.toLocaleLowerCase('vi').includes(search.toLocaleLowerCase('vi')),
  ).sort((a, b) => sort === 'oldest' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt));
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm bg-surface-container-lowest p-space-md rounded-2xl shadow-xs">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="font-headline-md text-headline-md font-bold">
              {own ? 'Tin của tôi' : 'Sản phẩm của người bán'}
            </h2>
            {own && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold ${
                  quota?.plan === 'PLUS'
                    ? 'bg-purple-100 text-purple-800 border border-purple-200'
                    : activeCount >= 10
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-secondary-container text-primary'
                }`}>
                  <Icon name={activeCount >= (quota?.limit ?? 10) ? "info" : "inventory_2"} className="text-[14px]" />
                  Gói {quota?.plan === 'PLUS' ? 'Plus' : 'Cơ bản'}: {activeCount}/{quota?.limit ?? 10} tin
                  {quota?.plan === 'PLUS' && quota.daysRemaining !== undefined ? ` (còn ${quota.daysRemaining} ngày)` : ''}
                </span>

                {quota?.plan === 'BASIC' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setUpgradeOpen(true)}
                    className="rounded-full h-7 px-3 text-xs bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300 font-medium flex items-center gap-1"
                  >
                    <Sparkles className="size-3.5 text-amber-600" />
                    <span>Lên Plus (20 tin) - 49k</span>
                  </Button>
                ) : quota?.isGracePeriod ? (
                  <Button
                    size="sm"
                    onClick={() => setUpgradeOpen(true)}
                    className="rounded-full h-7 px-3 text-xs bg-amber-600 hover:bg-amber-700 text-white font-medium flex items-center gap-1"
                  >
                    <Sparkles className="size-3.5" />
                    <span>Gia hạn 49k (Ân hạn còn {quota.graceDaysRemaining} ngày)</span>
                  </Button>
                ) : null}
              </div>
            )}
          </div>
          <p className="font-body-sm text-body-sm text-secondary mt-0.5">
            {own
              ? "Quản lý tin bán, cho tặng và trạng thái xét duyệt"
              : "Đồ dùng được chia sẻ bởi người bán"}
          </p>
        </div>
        <select
          aria-label="Lọc trạng thái tin đăng"
          className="rounded-full bg-surface-container-low p-2 text-sm"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="ALL">Tất cả ({products.length})</option>
          {Object.entries(labels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>
      {own && <div className="flex flex-col gap-3 sm:flex-row"><Input aria-label="Tìm tin của tôi" placeholder="Tìm theo tên sản phẩm..." value={search} onChange={event => setSearch(event.target.value)} className="h-11 rounded-xl bg-white" /><select aria-label="Sắp xếp tin của tôi" className="h-11 rounded-xl border border-border bg-white px-3 text-sm" value={sort} onChange={event => setSort(event.target.value)}><option value="newest">Mới nhất</option><option value="oldest">Cũ nhất</option></select><Button asChild className="h-11 rounded-xl"><Link to="/listings/new"><Plus size={18} />Đăng bán</Link></Button></div>}
      {!visible.length && (
        <div
          role="status"
          className="rounded-2xl border border-border bg-white p-8 text-center"
        >
          <Package size={32} className="mx-auto mb-4 text-primary" />
          <h3 className="text-lg font-semibold">Chưa có tin đăng trong nhóm này</h3><p className="mt-2 mb-4 text-sm text-secondary">Đăng sản phẩm để tiếp cận những phụ huynh khác trên MamiHub.</p>
          {own && (
            <Link className="text-primary underline" to="/listings/new">
              Đăng món đầu tiên
            </Link>
          )}
        </div>
      )}
      {visible.map((product) => (
        <article
          key={product.id}
          className="bg-white rounded-2xl border border-border p-5 transition-colors hover:border-secondary-container"
        >
          <div className="flex flex-col sm:flex-row gap-space-md">
            <div className="relative w-full sm:w-44 h-44 shrink-0 rounded-xl overflow-hidden bg-surface-container">
              <ListingImage
                className="w-full h-full object-cover"
                src={product.images[0]}
                alt={product.imageAlt}
              />
              <span className="absolute top-2 left-2 bg-secondary-container/90 px-2 py-0.5 rounded-full font-label-sm text-label-sm">
                {product.conditionDescription}
              </span>
            </div>
            <div className="flex-1 stitch-space-y-2">
              <div className="flex justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-title-sm text-title-sm font-semibold">
                    {["ACTIVE", "SOLD", "RESERVED"].includes(product.status) && !product.isPlanLocked ? (
                      <Link to={`/products/${product.slug}`}>{product.name}</Link>
                    ) : (
                      product.name
                    )}
                  </h3>
                  {product.isPlanLocked && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                      <Lock size={12} />
                      Tạm khóa (Hết hạn Gói Plus)
                    </span>
                  )}
                </div>
                <span className="text-sm text-secondary">
                  {product.isPlanLocked ? 'Tạm dừng hiển thị' : labels[product.status]}
                </span>
              </div>
              <p className="text-sm text-secondary line-clamp-2">
                {product.description || product.location}
              </p>
              {own && product.status === 'REJECTED' && <p role="alert" className="text-sm text-danger">Lý do từ chối: {product.rejectionReason ?? 'Liên hệ quản trị viên để biết thêm thông tin.'}</p>}
              <p className="font-headline-md text-headline-md text-primary font-bold">
                {formatCurrency(product.price)}
              </p>
              {own && (
                <div className="flex flex-wrap items-center gap-2 pt-3">
                  {product.isPlanLocked ? (
                    <Button
                      size="sm"
                      onClick={() => setUpgradeOpen(true)}
                      className="bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs h-9 flex items-center gap-1.5"
                    >
                      <Sparkles className="size-3.5" />
                      Mở lại tin (Gia hạn Plus)
                    </Button>
                  ) : null}
                  <button
                    disabled={['SOLD', 'RESERVED'].includes(product.status) || Boolean(product.isPlanLocked)}
                    className="bg-surface-container-low text-secondary px-3 py-2 rounded-xl text-sm flex items-center gap-1 disabled:opacity-40"
                    data-demo-action="edit-listing"
                    data-demo-id={product.id}
                  >
                    <Icon name="edit" className="text-[15px]" />
                    Sửa tin
                  </button>
                  <button
                    hidden={mode === 'api' || Boolean(product.isPlanLocked)}
                    className="bg-secondary-container text-primary px-3 py-2 rounded-xl text-sm flex items-center gap-1"
                    data-demo-action="boost"
                    data-demo-id={product.id}
                    disabled={mode === 'api'}
                  >
                    <Icon name="rocket_launch" className="text-[15px]" />
                    Đẩy tin miễn phí
                  </button>
                  <button
                    disabled={pending || product.status !== "ACTIVE" || Boolean(product.isPlanLocked)}
                    className="bg-surface-container-low text-secondary hover:text-primary px-3 py-2 rounded-xl text-sm flex items-center gap-1 disabled:opacity-40 transition-colors"
                    data-demo-action="sold"
                    data-demo-id={product.id}
                    onClick={() => {
                      void saveProduct({ ...product, status: 'SOLD' });
                    }}
                  >
                    <Icon name="check_circle" className="text-[15px]" />
                    Đã bán
                  </button>
                  {mode === 'api' && <><Button variant="outline" disabled={pending || ['HIDDEN', 'SOLD'].includes(product.status)} onClick={() => { void saveProduct({ ...product, status: 'HIDDEN' }); }}>Ẩn tin</Button><Button variant="ghost" disabled={remove.isPending} className="text-danger" onClick={() => setDeleteId(product.id)}>Xóa tin</Button></>}
                </div>
              )}
            </div>
          </div>
        </article>
      ))}
      <Dialog open={Boolean(deleteId)} onOpenChange={open => { if (!open) setDeleteId(undefined); }}><DialogContent><DialogHeader><DialogTitle>Xóa tin đăng?</DialogTitle><DialogDescription>Tin sẽ được gỡ khỏi danh sách. Dữ liệu của đơn hàng đã tạo vẫn được giữ lại.</DialogDescription></DialogHeader><div className="flex gap-3"><Button variant="outline" onClick={() => setDeleteId(undefined)}>Hủy</Button><Button variant="destructive" disabled={remove.isPending} onClick={() => { if (deleteId) remove.mutate(deleteId, { onSuccess: () => setDeleteId(undefined) }); }}>Xóa tin</Button></div></DialogContent></Dialog>
      <PlusUpgradeDialog open={upgradeOpen} onOpenChange={setUpgradeOpen} />
    </div>
  );
}
