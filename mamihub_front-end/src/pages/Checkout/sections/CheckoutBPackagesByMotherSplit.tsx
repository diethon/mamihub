import { ListingImage } from '../../../components/common/ListingImage';
import type { CartItemView } from "../../../types/cartView";
import { formatCurrency } from "../../../utils/formatCurrency";
import { Icon } from "../../../components/common/Icon";
import { Link } from "react-router";
import { useDemo } from '../../../context/DemoContext';

export function CheckoutBPackagesByMotherSplit({
  items,
}: {
  items: CartItemView[];
}) {
  const sellers = [...new Set(items.map((item) => item.seller.id))];
  const { mode } = useDemo();
  return (
    <section className="bg-white border border-border rounded-2xl p-5 md:p-6 space-y-4">
      <div className="flex items-center gap-2.5">
        <span className="w-8 h-8 rounded-full bg-secondary-container flex items-center justify-center text-primary">
          B
        </span>
        <h2 className="font-headline-md text-headline-md font-bold">
          Kiện hàng từ các mẹ ({sellers.length})
        </h2>
      </div>
      {!items.length && (
        <p role="status">
          Chưa chọn sản phẩm thanh toán.{" "}
          <Link className="text-primary underline" to="/cart">
            Quay lại giỏ hàng
          </Link>
        </p>
      )}
      {sellers.map((sellerId, index) => {
        const group = items.filter((item) => item.seller.id === sellerId);
        return (
          <div
            key={sellerId}
            className="bg-surface-container-low rounded-2xl p-space-md stitch-space-y-3"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-title-sm text-title-sm font-bold">
                Kiện {index + 1} • {group[0].seller.name}
              </h3>
              <button
                hidden={mode === 'api'}
                className="text-primary text-sm flex items-center gap-1"
                data-demo-action="chat"
                data-demo-id={group[0].product.id}
              >
                <Icon name="chat_bubble_outline" className="text-[16px]" />
                Nhắn người bán
              </button>
            </div>
            {group.map(({ product, quantity }) => (
              <div key={product.id} className="flex gap-3">
                <ListingImage
                  className="w-20 h-20 rounded-xl object-cover"
                  src={product.images[0]}
                  alt={product.imageAlt}
                />
                <div className="flex-1">
                  <Link
                    className="font-title-sm text-title-sm"
                    to={`/products/${product.slug}`}
                  >
                    {product.name}
                  </Link>
                  <p className="text-sm text-secondary">
                    {product.conditionDescription} • Số lượng: {quantity}
                  </p>
                  <p className="font-semibold text-primary">
                    {formatCurrency(product.price * quantity)}
                  </p>
                </div>
              </div>
            ))}
            <p className="text-sm text-secondary flex items-center gap-2">
              <Icon name="local_shipping" className="text-[18px]" />
              Phí giao nhận được hiển thị trong tóm tắt đơn hàng.
            </p>
          </div>
        );
      })}
    </section>
  );
}
