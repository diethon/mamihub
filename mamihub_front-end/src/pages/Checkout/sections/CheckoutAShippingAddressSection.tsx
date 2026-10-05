import { SavedAddresses } from "../../../components/address/SavedAddresses";
import { formatPhone } from "../../../utils/formatPhone";
import type { CheckoutAShippingAddressSectionData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
import { useDemo } from '../../../context/DemoContext';
export function CheckoutAShippingAddressSection({
  data,
}: {
  data: CheckoutAShippingAddressSectionData;
}) {
  const { mode } = useDemo();
  if (mode === 'api') return <div className="bg-white border border-border rounded-2xl p-5 md:p-6"><SavedAddresses checkout /></div>;
  return (
    <section className="bg-surface-container-lowest rounded-2xl p-space-lg shadow-[0_4px_16px_rgba(241,120,153,0.06)] relative overflow-hidden">
      <div className="flex items-center justify-between pb-space-sm mb-space-sm">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-full bg-secondary-container flex items-center justify-center text-primary">
            <Icon name="location_on" className="text-[18px]" />
          </span>
          <h2 className="font-headline-md text-headline-md text-on-surface font-bold tracking-tight">
            {" Địa chỉ nhận hàng & Ghi chú cho mẹ "}
          </h2>
        </div>
        <button
          className="px-3.5 py-1 rounded-full bg-surface-container-low text-primary font-label-sm text-label-sm hover:bg-secondary-container transition-all flex items-center gap-1 active:scale-95"
          type="button"
          data-demo-action="edit-address"
        >
          <Icon name="edit" className="text-[14px]" />
          {" Thay đổi "}
        </button>
      </div>
      <div className="p-space-md rounded-xl bg-surface-container-low/70 stitch-space-y-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-label-lg text-label-lg text-on-surface font-bold">
            {data.address.recipientName}
          </span>
          <span className="text-outline text-label-sm">{"•"}</span>
          <span className="font-label-md text-label-md text-on-surface-variant">
            {formatPhone(data.address.phone)}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed-variant font-label-sm text-label-sm">
            {data.addressLabel}
          </span>
        </div>
        <p className="font-body-md text-body-md text-on-surface">
          {" " + data.address.address + " "}
        </p>
      </div>
      <div  className="mt-space-md pt-space-sm bg-surface-bright p-space-sm rounded-xl flex items-start gap-3 cursor-pointer select-none">
        <input
          defaultChecked
          className="mt-1 w-4 h-4 rounded text-primary focus:ring-primary accent-primary cursor-pointer"
          id="naptime-guard"
          disabled
          type="checkbox"
        />
        <label className="cursor-pointer" htmlFor="naptime-guard">
          <span className="font-label-md text-label-md text-on-surface font-semibold flex items-center gap-1.5">
            <Icon
              name="notifications_off"
              className="text-[16px] text-tertiary"
            />
            {data.quietHoursLabel}
          </span>
          <span className="block font-body-sm text-body-sm text-on-surface-variant">
            {data.deliveryInstructions}
          </span>
        </label>
      </div>
      {data.deliveryInstructions && <p className="mt-4 text-sm text-secondary">Ghi chú giao nhận: {data.deliveryInstructions}</p>}
    </section>
  );
}
