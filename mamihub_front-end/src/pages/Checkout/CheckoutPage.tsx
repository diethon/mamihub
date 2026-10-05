import { useDemo } from "../../context/DemoContext";
import { resolveCartItems } from "../../lib/cartViews";
import {
  mockCheckoutAShippingAddressSectionData,
  mockCheckoutSummaryData,
  mockCheckoutCPaymentMethodsData,
  mockCheckoutPageData,
} from "../../data/mock/checkoutViews";
import { formatCurrency } from "../../utils/formatCurrency";
import { Icon } from "../../components/common/Icon";
import { CheckoutBreadcrumbProgressStepper } from "./sections/CheckoutBreadcrumbProgressStepper";
import { CheckoutAShippingAddressSection } from "./sections/CheckoutAShippingAddressSection";
import { CheckoutBPackagesByMotherSplit } from "./sections/CheckoutBPackagesByMotherSplit";
import { CheckoutCPaymentMethods } from "./sections/CheckoutCPaymentMethods";
import { CheckoutSummary } from "./sections/CheckoutSummary";
export function CheckoutPage() {
  const { state, account, totals, mode } = useDemo();
  const items = resolveCartItems(
    account.cart.filter((item) => account.selected.includes(item.productId)),
    state.products,
    state.users,
  );
  const summary = {
    ...mockCheckoutSummaryData,
    totals,
    itemCountLabel: items.length,
    shippingLabel: `Phí vận chuyển (${new Set(items.map((item) => item.seller.id)).size} kiện)`,
    voucherLabel: account.voucher
      ? "Voucher demo MAMI50"
      : "Chưa áp dụng voucher",
    submitLabel: totals.total,
    subtotalLabel: `Tạm tính (${account.selected.length} món)`,
  };
  const addressData = {
    ...mockCheckoutAShippingAddressSectionData,
    address: state.address,
    deliveryInstructions: state.address.instructions,
  };
  const data = mockCheckoutPageData;
  return (
    <main className="w-full pt-28 bg-surface">
      <div className="flex flex-col w-full">
        <div className="max-w-[1320px] w-full mx-auto px-4 md:px-6 py-6 md:py-8">
          <h1 className="mb-5 font-display text-3xl md:text-4xl font-bold">Thanh toán</h1>
          <CheckoutBreadcrumbProgressStepper />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
            <div className="lg:col-span-8 min-w-0 space-y-6">
              <CheckoutAShippingAddressSection data={addressData} />
              <CheckoutBPackagesByMotherSplit items={items} />
              <CheckoutCPaymentMethods data={mockCheckoutCPaymentMethodsData} />
              <section className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_16px_rgba(241,120,153,0.06)] stitch-space-y-space-md">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-2xl bg-primary-fixed flex items-center justify-center text-primary shrink-0">
                    <Icon name="shield_with_heart" className="text-[22px]" />
                  </div>
                  <div className="stitch-space-y-1">
                    <h3 className="font-title-sm text-title-sm text-on-surface font-bold">
                      {
                        " Lưu ý khi nhận sản phẩm "
                      }
                    </h3>
                    <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                      {
                        " Đọc mô tả và trao đổi yêu cầu vệ sinh, đóng gói với người bán. Ghi chú tại địa chỉ nhận hàng để người bán theo dõi. "
                      }
                    </p>
                  </div>
                </div>
                <div hidden={mode === 'api'} className="p-space-sm bg-surface-container-low rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <input
                      defaultChecked
                      className="w-4 h-4 rounded text-primary focus:ring-primary accent-primary cursor-pointer"
                      id="shield-seal"
                      type="checkbox"
                      disabled
                    />
                    <label
                      className="font-label-md text-label-md text-on-surface cursor-pointer"
                      htmlFor="shield-seal"
                    >
                      {
                        " Yêu cầu đóng gói theo thỏa thuận (chưa hỗ trợ tự động) "
                      }
                    </label>
                  </div>
                  <span className="text-primary font-label-sm text-label-sm font-semibold">
                    {formatCurrency(data.sealFee, " đ")}
                  </span>
                </div>
              </section>
            </div>
            <CheckoutSummary data={summary} />
          </div>
        </div>
      </div>
    </main>
  );
}
