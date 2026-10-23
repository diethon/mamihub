import { ListingImage } from '../../../components/common/ListingImage';
import type { CartItemView } from "../../../types/cartView";
import { formatCurrency } from "../../../utils/formatCurrency";
import { Link } from "react-router";
import { Package, Truck, ShieldCheck } from "lucide-react";

export function CheckoutBPackagesByMotherSplit({
  items,
}: {
  items: CartItemView[];
}) {
  const sellers = [...new Set(items.map((item) => item.seller.id))];

  return (
    <section className="bg-white border border-border rounded-2xl p-5 md:p-6 space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-border/40">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-full bg-secondary-container flex items-center justify-center text-primary font-bold">
            B
          </span>
          <h2 className="font-headline-md text-headline-md font-bold">
            Kiện hàng từ các mẹ ({sellers.length} kiện)
          </h2>
        </div>
        <span className="text-xs text-secondary flex items-center gap-1">
          <Truck className="w-3.5 h-3.5 text-primary" />
          Tách kiện theo từng người bán
        </span>
      </div>

      {!items.length && (
        <div role="status" className="p-4 rounded-xl bg-surface-container-low text-center">
          <p className="text-secondary">
            Chưa có sản phẩm nào được chọn để thanh toán.{" "}
            <Link className="text-primary underline font-semibold ml-1" to="/cart">
              Quay lại giỏ hàng
            </Link>
          </p>
        </div>
      )}

      {sellers.map((sellerId, index) => {
        const group = items.filter((item) => item.seller.id === sellerId);
        const groupSubtotal = group.reduce(
          (sum, item) => sum + item.product.price * item.quantity,
          0,
        );
        const groupShipping = 30000;
        const groupTotal = groupSubtotal + groupShipping;

        return (
          <div
            key={sellerId}
            className="bg-surface-container-low/80 border border-border/60 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-border/40">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-primary" />
                <h3 className="font-title-sm text-title-sm font-bold text-on-surface">
                  Kiện {index + 1} • {group[0].seller.name}
                </h3>
              </div>
              <span className="text-xs bg-primary/10 text-primary font-medium px-2.5 py-1 rounded-full">
                {group.reduce((acc, i) => acc + i.quantity, 0)} món đồ
              </span>
            </div>

            <div className="space-y-3">
              {group.map(({ product, quantity }) => (
                <div key={product.id} className="flex gap-3.5 items-center">
                  <ListingImage
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-border/50"
                    src={product.images[0]}
                    alt={product.imageAlt}
                  />
                  <div className="flex-1 min-w-0">
                    <Link
                      className="font-title-sm text-sm font-medium hover:text-primary transition-colors line-clamp-1"
                      to={`/products/${product.slug}`}
                    >
                      {product.name}
                    </Link>
                    <p className="text-xs text-secondary mt-0.5">
                      {product.conditionDescription} • SL: {quantity}
                    </p>
                    <p className="text-sm font-semibold text-primary mt-0.5">
                      {formatCurrency(product.price * quantity)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Quote details per package */}
            <div className="pt-3 border-t border-border/40 space-y-1.5 text-xs text-secondary">
              <div className="flex justify-between">
                <span>Tiền hàng kiện {index + 1}:</span>
                <span className="font-medium text-on-surface">{formatCurrency(groupSubtotal)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-primary" />
                  Phí giao nhận (Đồng kiểm):
                </span>
                <span className="font-medium text-on-surface">{formatCurrency(groupShipping)}</span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-border/30 text-sm font-semibold text-on-surface">
                <span>Tổng kiện {index + 1}:</span>
                <span className="text-primary">{formatCurrency(groupTotal)}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] text-secondary bg-surface/50 rounded-lg p-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Được đồng kiểm cùng shipper trước khi thanh toán COD.</span>
            </div>
          </div>
        );
      })}
    </section>
  );
}
