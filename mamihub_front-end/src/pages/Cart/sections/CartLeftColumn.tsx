import { ListingImage } from '../../../components/common/ListingImage';
import { Link } from "react-router";
import { formatCurrency } from "../../../utils/formatCurrency";
import { Icon } from "../../../components/common/Icon";
import { useDemo } from "../../../context/DemoContext";
import type { CartItemView } from "../../../types/cartView";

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
        <label className="inline-flex flex-wrap items-center gap-2.5 cursor-pointer select-none">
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
          <span className="text-[13px] text-secondary">Đã chọn {account.selected.length}/{items.length}</span>
        </label>
        <div className="flex items-center gap-4 font-label-md text-label-md">
          <button
            className="text-secondary hover:text-primary flex items-center gap-1 disabled:opacity-40"
            disabled={!account.selected.length || pending}
            onClick={() => account.selected.forEach((id) => favorite(id, true))}
          >
            <Icon name="favorite" className="text-[18px]" />
            Lưu vào Yêu thích
          </button>
          <span className="text-outline-variant">|</span>
          <button
            className="text-secondary hover:text-error flex items-center gap-1 disabled:opacity-40"
            disabled={!account.selected.length || pending}
            onClick={() => removeCart(account.selected)}
          >
            <Icon name="delete_outline" className="text-[18px]" />
            Xóa đã chọn
          </button>
        </div>
      </div>
      {sellers.map((sellerId) => {
        const group = items.filter((item) => item.seller.id === sellerId),
          seller = group[0].seller;
        return (
          <div
            key={sellerId}
            role="group"
            aria-label={`Sản phẩm của ${seller.name}`}
            className="bg-white border border-border rounded-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-surface-container-low/70 border-b border-border/60 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <div className="flex min-w-0 items-center gap-2.5">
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
                <div className="size-8 shrink-0 overflow-hidden rounded-full bg-secondary-fixed flex items-center justify-center text-primary text-sm font-semibold">
                  {seller.avatar ? <ListingImage src={seller.avatar} alt="" className="size-full object-cover" /> : seller.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <span className="block text-sm text-on-surface font-semibold break-words">
                    {seller.name}
                  </span>
                  <div className="text-[13px] leading-5 text-secondary break-words">
                    <span>{seller.location}</span>
                  </div>
                </div>
              </div>
              <div className="ml-auto flex flex-wrap items-center gap-3">
              <span className="text-xs text-secondary">{group.length} sản phẩm</span>
              <button
                className="py-1 text-secondary rounded-sm text-[13px] hover:text-primary flex items-center gap-1.5"
                onClick={() => openConversation(group[0].product.id)}
              >
                <Icon name="chat" className="text-[16px]" />
                Nhắn người bán
              </button>
              </div>
            </div>
            {group.map(({ product, quantity }) => (
              <div
                key={product.id}
                data-testid={`cart-item-${product.id}`}
                className="p-4 flex items-start gap-3 border-b border-surface-container last:border-0"
              >
                <div className="flex items-center gap-2.5 self-start shrink-0">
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
                    className="relative size-20 sm:size-24 rounded-xl bg-surface-container-low overflow-hidden shrink-0"
                  >
                    <ListingImage
                      alt={product.imageAlt}
                      className="w-full h-full object-cover"
                      src={product.images[0]}
                    />
                  </Link>
                </div>
                <div className="min-w-0 flex-1 flex flex-col gap-2">
                  <div className="stitch-space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm leading-5 text-on-surface font-semibold hover:text-primary line-clamp-2">
                        <Link to={`/products/${product.slug}`}>
                          {product.name}
                        </Link>
                      </h3>
                      <button
                        aria-label={`Xóa ${product.name}`}
                        className="shrink-0 rounded-sm text-secondary hover:text-error p-1 disabled:opacity-40"
                        disabled={pending}
                        onClick={() => removeCart([product.id])}
                      >
                        <Icon name="delete" className="text-[20px]" />
                      </button>
                    </div>
                    <span className="inline-block max-w-full px-2 py-0.5 bg-surface-container-low text-secondary text-xs leading-5 rounded-full">
                      {product.conditionDescription}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-end justify-between gap-2.5">
                    <div>
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span className="text-lg leading-6 text-primary font-bold whitespace-nowrap">
                          {formatCurrency(product.price, " đ")}
                        </span>
                        <span hidden={product.originalPrice <= product.price} className="text-xs text-secondary line-through whitespace-nowrap">
                          {formatCurrency(product.originalPrice, " đ")}
                        </span>
                      </div>
                      <span className="font-label-sm text-label-sm text-tertiary">
                        {product.status === "ACTIVE"
                          ? "Sẵn sàng bán"
                          : "Không còn sẵn sàng bán"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <div className="flex h-9 items-center bg-surface-container-low border border-border rounded-lg">
                        <button
                          aria-label="Giảm số lượng"
                          className="flex size-8 items-center justify-center rounded-lg text-secondary hover:bg-secondary-container disabled:opacity-40"
                          disabled={quantity <= 1 || pending}
                          onClick={() => updateCart(product.id, quantity - 1)}
                        >
                          <Icon name="remove" className="text-[18px]" />
                        </button>
                        <span aria-live="polite" className="text-sm font-medium min-w-5 text-center">
                          {quantity}
                        </span>
                        <button
                          aria-label="Tăng số lượng"
                          className="flex size-8 items-center justify-center rounded-lg text-secondary hover:bg-secondary-container disabled:opacity-40"
                          disabled={quantity >= Math.min(99, product.stock ?? 99) || pending}
                          onClick={() => updateCart(product.id, quantity + 1)}
                        >
                          <Icon name="add" className="text-[18px]" />
                        </button>
                      </div>
                      <button
                        className="rounded-sm text-[13px] leading-5 text-secondary hover:text-primary disabled:opacity-40"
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
