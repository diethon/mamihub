import { ListingImage } from '../../../components/common/ListingImage';
import { Link } from "react-router";
import { formatCurrency } from "../../../utils/formatCurrency";
import { Icon } from "../../../components/common/Icon";
import { useDemo } from "../../../context/DemoContext";
import type { CartItemView } from "../../../types/cartView";
import { EmptyState } from '../../../components/common/EmptyState';
import { Button } from '../../../components/ui/button';
import { ShoppingBag } from 'lucide-react';

export function CartLeftColumn({ items }: { items: CartItemView[] }) {
  const {
    account,
    selectCart,
    removeCart,
    favorite,
    updateCart,
    openConversation,
    mode,
    pending,
  } = useDemo();
  const sellers = [...new Set(items.map((item) => item.seller.id))];
  const toggle = (ids: string[], checked: boolean) =>
    selectCart(
      checked
        ? [...new Set([...account.selected, ...ids])]
        : account.selected.filter((id) => !ids.includes(id)),
    );
  return (
    <div className="lg:col-span-8 min-w-0 flex flex-col gap-5">
      <div className="bg-white border border-border rounded-2xl p-4 flex items-center justify-between flex-wrap gap-3">
        <label className="inline-flex items-center gap-3 cursor-pointer select-none">
          <input
            aria-label="Chọn tất cả"
            className="w-5 h-5 rounded accent-primary cursor-pointer"
            type="checkbox"
            checked={
              items.length > 0 &&
              items.every((item) => account.selected.includes(item.product.id))
            }
            onChange={(event) =>
              toggle(
                items.map((item) => item.product.id),
                event.target.checked,
              )
            }
          />
          <span className="font-label-lg text-label-lg text-on-surface font-semibold">
            Chọn tất cả ({items.length} sản phẩm)
          </span>
        </label>
        <div className="flex items-center gap-4 font-label-md text-label-md">
          <button
            className="text-secondary hover:text-primary flex items-center gap-1"
            onClick={() => account.selected.forEach((id) => favorite(id, true))}
          >
            <Icon name="favorite" className="text-[18px]" />
            Lưu vào Yêu thích
          </button>
          <span className="text-outline-variant">|</span>
          <button
            className="text-outline hover:text-error flex items-center gap-1"
            onClick={() => removeCart(account.selected)}
          >
            <Icon name="delete_outline" className="text-[18px]" />
            Xóa đã chọn
          </button>
        </div>
      </div>
      {!items.length && (
        <EmptyState icon={ShoppingBag} title="Giỏ hàng của bạn đang trống" description="Khám phá và chọn những món đồ phù hợp cho mẹ và bé."><Button asChild className="rounded-xl"><Link to="/products">Khám phá đồ cho bé</Link></Button></EmptyState>
      )}
      {sellers.map((sellerId) => {
        const group = items.filter((item) => item.seller.id === sellerId),
          seller = group[0].seller;
        return (
          <div
            key={sellerId}
            className="bg-white border border-border rounded-2xl overflow-hidden"
          >
            <div className="p-4 bg-surface-container-low/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <input
                  aria-label={`Chọn sản phẩm của ${seller.name}`}
                  className="w-5 h-5 rounded accent-primary cursor-pointer"
                  type="checkbox"
                  checked={group.every((item) =>
                    account.selected.includes(item.product.id),
                  )}
                  onChange={(event) =>
                    toggle(
                      group.map((item) => item.product.id),
                      event.target.checked,
                    )
                  }
                />
                <div className="relative w-10 h-10 rounded-full bg-secondary-fixed flex items-center justify-center text-primary font-bold shadow-inner">
                  <Icon name="face_3" className="text-[24px]" />
                </div>
                <div>
                  <span className="font-title-sm text-title-sm text-on-surface font-bold">
                    {seller.name}
                  </span>
                  <div className="flex items-center gap-2 font-body-sm text-body-sm text-secondary">
                    {seller.rating !== undefined && <span className="text-amber-500 font-semibold">{seller.rating} ★</span>}
                    <Icon name="location_on" className="text-[14px]" />
                    <span>{seller.location}</span>
                  </div>
                </div>
              </div>
              <button
                className="px-3 py-1.5 bg-surface-container-lowest text-primary rounded-xl font-label-sm text-label-sm hover:bg-secondary-container flex items-center gap-1.5 shadow-xs"
                onClick={() => openConversation(group[0].product.id)}
              >
                <Icon name="chat" className="text-[16px]" />
                Nhắn người bán
              </button>
            </div>
            {group.map(({ product, quantity }) => (
              <div
                key={product.id}
                data-testid={`cart-item-${product.id}`}
                className="p-4 sm:p-5 flex flex-col sm:flex-row items-start gap-4 border-b border-surface-container last:border-0"
              >
                <div className="flex items-center gap-3 self-start">
                  <input
                    aria-label={`Chọn ${product.name}`}
                    className="w-5 h-5 rounded accent-primary cursor-pointer"
                    type="checkbox"
                    checked={account.selected.includes(product.id)}
                    onChange={(event) =>
                      toggle([product.id], event.target.checked)
                    }
                  />
                  <Link
                    to={`/products/${product.slug}`}
                    className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-surface-container-low overflow-hidden shrink-0"
                  >
                    <ListingImage
                      alt={product.imageAlt}
                      className="w-full h-full object-cover"
                      src={product.images[0]}
                    />
                  </Link>
                </div>
                <div className="flex-1 flex flex-col justify-between h-full gap-2 w-full">
                  <div className="stitch-space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-title-sm text-title-sm text-on-surface font-semibold hover:text-primary line-clamp-2">
                        <Link to={`/products/${product.slug}`}>
                          {product.name}
                        </Link>
                      </h3>
                      <button
                        aria-label={`Xóa ${product.name}`}
                        className="text-outline hover:text-error p-1"
                        onClick={() => removeCart([product.id])}
                      >
                        <Icon name="delete" className="text-[20px]" />
                      </button>
                    </div>
                    <span className="px-2 py-0.5 bg-secondary-fixed text-on-surface font-label-sm text-label-sm rounded-full">
                      {product.conditionDescription}
                    </span>
                  </div>
                  <div className="pt-2 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="font-headline-md text-headline-md text-primary font-bold">
                          {formatCurrency(product.price, " đ")}
                        </span>
                        <span hidden={product.originalPrice <= product.price} className="font-body-sm text-body-sm text-outline line-through">
                          {formatCurrency(product.originalPrice, " đ")}
                        </span>
                      </div>
                      <span className="font-label-sm text-label-sm text-tertiary">
                        {product.status === "ACTIVE"
                          ? "Sẵn sàng bán"
                          : "Không còn sẵn sàng bán"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center bg-surface-container rounded-xl px-2 py-1 gap-3">
                        <button
                          aria-label="Giảm số lượng"
                          className="text-secondary disabled:opacity-40"
                          disabled={quantity <= 1 || pending}
                          onClick={() => updateCart(product.id, quantity - 1)}
                        >
                          <Icon name="remove" className="text-[18px]" />
                        </button>
                        <span className="font-label-md text-label-md font-bold min-w-[12px] text-center">
                          {quantity}
                        </span>
                        <button
                          aria-label="Tăng số lượng"
                          className="text-secondary disabled:opacity-40"
                          disabled={quantity >= Math.min(99, product.stock ?? 99) || pending}
                          onClick={() => updateCart(product.id, quantity + 1)}
                        >
                          <Icon name="add" className="text-[18px]" />
                        </button>
                      </div>
                      <button
                        className="font-label-sm text-label-sm text-secondary underline"
                        disabled={pending}
                        onClick={async () => {
                          const saved = await favorite(product.id, true);
                          if (saved !== false) removeCart([product.id]);
                        }}
                      >
                        Lưu để mua sau
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            <div hidden={mode === 'api'} className="mx-4 mb-4 p-3 bg-surface-container-low rounded-xl flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2">
                <input
                  defaultChecked
                  className="w-4 h-4 rounded accent-primary"
                  type="checkbox"
                />
                <span className="font-body-sm text-body-sm">
                  Yêu cầu bọc màng khí tiệt trùng <strong>Mamihub</strong>
                </span>
              </label>
              <span className="font-label-sm text-label-sm text-primary">
                Miễn phí
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
