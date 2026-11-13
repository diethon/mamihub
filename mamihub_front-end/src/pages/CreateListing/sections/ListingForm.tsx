import { LoadingMark } from '../../../components/common/LoadingIndicator';
import { FREE_EXCHANGE_ENABLED } from '../../../lib/features';
import { useRef } from "react";

import { Button } from "../../../components/ui/button";
import { Input } from '../../../components/ui/input';
import { Label } from '../../../components/ui/label';
import { LocationSelect } from "../../../components/address/LocationSelect";
import type { UseFormReturn } from "react-hook-form";
import type { ListingInput, ListingValues } from "../listingSchema";
import type { ProductStatus, Category } from "../../../types";
import type { ListingFormData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
import { useDemo } from '../../../context/DemoContext';
import { ListingIdentityFields, ListingConditionFields, ListingAdditionalFields } from './ListingMetadataFields';
import { ListingPriceInput } from './ListingPriceInput';
import { ListingDescription } from './ListingDescription';
import { PricingSuggestionCard } from './PricingSuggestionCard';
import { ListingChoiceFields } from './ListingChoiceFields';
import { priceDigits, savingPercent } from '../listingPrice';
export function ListingForm({
  data,
  form,
  categories,
  onSave,
  onUpload,
  onVideo,
  onRemovePhoto,
  pending,
  uploading = false,
  disabled = false,
}: {
  data: ListingFormData;
  form: UseFormReturn<ListingInput, unknown, ListingValues>;
  categories: Category[];
  onSave: (values: ListingValues, status: ProductStatus) => void | Promise<void>;
  onUpload: (files: FileList | null) => void;
  onVideo: (files: FileList | null) => void;
  onRemovePhoto: (index: number) => void;
  pending?: boolean;
  uploading?: boolean;
  disabled?: boolean;
}) {
  const { mode } = useDemo();
  const photoInput = useRef<HTMLInputElement>(null);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = form;
  const salePrice = Number(priceDigits(form.watch('price')));
  const originalPrice = Number(priceDigits(form.watch('originalPrice')));
  const isSale = form.watch('listingType') === 'SALE';
  const savings = isSale ? savingPercent(salePrice, originalPrice) : null;
  return (
    <section className="lg:col-span-7 stitch-space-y-space-lg">
      <div className="stitch-space-y-1">
        <h2 className="text-xl font-semibold">
          {"Thông tin sản phẩm"}
        </h2>
        <p className="font-body-md text-body-md text-on-surface-variant">
          {
            "Điền đầy đủ thông tin chuẩn xác để tin đăng được admin xét duyệt và tăng tỉ lệ tiếp cận các mẹ khác."
          }
        </p>
      </div>
      <form
        className="stitch-space-y-space-lg"
        noValidate
        onSubmit={handleSubmit((values) => onSave(values, "PENDING"))}
      >
        <label className="block space-y-2">Loại tin đăng<select aria-label="Loại tin đăng" className="w-full h-12 px-4 rounded-xl bg-surface-container-low" {...register('listingType', { onChange: event => { if (event.target.value === 'FREE_EXCHANGE') { setValue('price', '0', { shouldValidate: true }); setValue('stock', 1, { shouldValidate: true }); setValue('negotiable', false); } } })}><option value="SALE">Bán sản phẩm</option>{FREE_EXCHANGE_ENABLED && <option value="FREE_EXCHANGE">Cho tặng 0đ</option>}</select></label>
        <div role="region" aria-label="Hình ảnh sản phẩm" aria-busy={uploading} className="bg-surface-container-lowest p-5 md:p-6 rounded-2xl border border-border stitch-space-y-space-md">
          <div className="flex items-center justify-between">
            <div>
              <label className="font-label-lg text-label-lg text-on-surface flex items-center gap-1.5">
                <span>{"Hình ảnh sản phẩm"}</span>
                <span className="text-primary">{"*"}</span>
              </label>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {
                  "Thêm tối đa 8 ảnh. Hình chụp thực tế, sáng rõ góc cạnh sẽ bán nhanh hơn."
                }
              </p>
            </div>
            <span className="font-label-sm text-label-sm bg-secondary-container text-primary px-2.5 py-1 rounded-full font-semibold">
              {data.product.images.length + " / 8 ảnh"}
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-space-sm">
            <input
              id="listing-video"
              className="hidden"
              type="file"
              accept="video/*"
              onChange={(event) => onVideo(event.target.files)}
            />
            <input
              id="listing-photo" ref={photoInput}
              className="hidden"
              type="file"
              accept="image/*"
              multiple
              disabled={pending || uploading || data.product.images.length >= 8}
              onChange={(event) => { onUpload(event.target.files); event.target.value = ''; }}
            />
            {data.product.images.map((url, index) => <div key={url + index} className="relative group aspect-square rounded-xl overflow-hidden bg-surface-container shadow-xs">
              <img
                alt={data.imageAlt}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                src={url}
              />
              <span className="absolute top-1.5 left-1.5 bg-primary/85 text-on-primary font-label-sm text-[10px] px-2 py-0.5 rounded-full backdrop-blur-xs">
                {index === 0 ? 'Ảnh bìa' : `Ảnh ${index + 1}`}
              </span>
              <button
                aria-label="Xóa ảnh"
                className="absolute top-1.5 right-1.5 bg-surface-container-lowest/90 text-on-surface-variant hover:text-error w-6 h-6 rounded-full flex items-center justify-center transition-colors shadow-xs"
                title="Xóa ảnh"
                type="button"
                disabled={pending || uploading}
                onClick={() => onRemovePhoto(index)}
              >
                <Icon name="close" className="text-[16px]" />
              </button>
            </div>)}
            <button type="button" onClick={() => photoInput.current?.click()} disabled={pending || uploading || data.product.images.length >= 8}
              className="aspect-square rounded-xl bg-surface-container-low flex flex-col items-center justify-center text-center p-space-xs cursor-pointer hover:bg-secondary-container/40 transition-colors border border-dashed border-secondary-container disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
            >
              {uploading ? <LoadingMark className="size-8 mb-1   text-action" aria-hidden="true" /> : <Icon
                name="add_a_photo"
                className="text-[32px] text-primary mb-1"
              />}
              <span className="font-label-md text-label-md text-on-surface font-semibold">
                {uploading ? 'Đang tải ảnh...' : 'Thêm ảnh'}
              </span>
              <span className="font-label-sm text-[10px] text-on-surface-variant">
                {"Tối đa " + String(data.maximumPhotoSize) + "MB"}
              </span>
            </button>
            <label
              hidden={mode === 'api'}
              htmlFor="listing-video"
              className="aspect-square rounded-xl bg-surface-container-low/60 flex flex-col items-center justify-center text-center p-space-xs cursor-pointer hover:bg-secondary-container/40 transition-colors"
            >
              <Icon
                name="videocam"
                className="text-[26px] text-secondary mb-1"
              />
              <span className="font-label-sm text-label-sm text-secondary">
                {"Thêm video"}
              </span>
            </label>
            <div className="aspect-square rounded-xl bg-surface-container-low/40 flex flex-col items-center justify-center text-center p-space-xs text-outline">
              <Icon name="collections" className="text-[24px]" />
              <span className="font-label-sm text-[10px] mt-1">
                {"Còn trống " + String(data.remainingPhotosLabel) + ""}
              </span>
            </div>
          </div>
          {uploading && <div role="status" className="space-y-2 rounded-xl bg-secondary-container/30 px-3 py-2.5 text-sm text-on-surface">
            <p>Đang tải ảnh lên, vui lòng chờ...</p>
            <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-secondary-container">
              <div className="h-full w-full rounded-full bg-action animate-pulse motion-reduce:animate-none" />
            </div>
          </div>}
          {data.product.video && (
            <video
              controls
              className="max-h-48 rounded-xl"
              src={data.product.video}
            />
          )}
          <div className="flex items-center gap-2 pt-1 text-tertiary font-body-sm text-body-sm">
            <Icon name="verified" className="text-[18px]" />
            <span>
              {"Khuyến nghị chụp nhãn mác, chất vải và các chi tiết khuy bấm."}
            </span>
          </div>
        </div>
        <div className="bg-surface-container-lowest p-5 md:p-6 rounded-2xl border border-border stitch-space-y-space-md">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                className="font-label-lg text-label-lg text-on-surface flex items-center gap-1"
                htmlFor="product-name"
              >
                <span>{"Tên sản phẩm"}</span>
                <span className="text-primary">{"*"}</span>
              </label>
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                <span id="title-char-count">
                  {String(data.product.name.length)}
                </span>
                {"/100"}
              </span>
            </div>
            <input
              className="w-full h-12 px-4 bg-surface-container-low rounded-xl font-body-md text-body-md text-on-surface placeholder:text-outline focus:bg-surface-container-lowest focus:outline-primary transition-all shadow-xs"
              id="product-name"
              placeholder="Ví dụ: Xe đẩy du lịch Joie gấp gọn nhẹ cho bé..."
              type="text"
              {...register("name")}
              aria-invalid={Boolean(errors.name)}
            />
          </div>
          <div>
            <label
              className="font-label-lg text-label-lg text-on-surface flex items-center gap-1 mb-1"
              htmlFor="category-select"
            >
              <span>{"Danh mục sản phẩm"}</span>
              <span className="text-primary">{"*"}</span>
            </label>
            <div className="relative">
              <select
                className="w-full h-12 px-4 pr-10 bg-surface-container-low rounded-xl font-body-md text-body-md text-on-surface appearance-none focus:bg-surface-container-lowest focus:outline-primary transition-all shadow-xs cursor-pointer"
                id="category-select"
                {...register("categoryId")}
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <Icon
                name="expand_more"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary pointer-events-none text-[22px]"
              />
            </div>
          </div>
          <ListingIdentityFields form={form} />
        </div>
        <div className="bg-white p-5 md:p-6 rounded-2xl border border-border">
          <ListingChoiceFields form={form} />
          <ListingConditionFields form={form} />
        </div>
        <ListingAdditionalFields form={form} category={categories.find(category => category.id === form.watch('categoryId'))} />
        <div className="bg-surface-container-lowest p-5 md:p-6 rounded-2xl border border-border stitch-space-y-space-md">
          <div>
            <span className="font-label-lg text-label-lg text-on-surface block mb-1">
              {"Giá bán & Định giá"}
            </span>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {
                "Mẹ có thể tham khảo giá mua ban đầu để hệ thống hiển thị % hời cho người mua."
              }
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
            <div>
              <label
                className="font-label-md text-label-md text-on-surface flex items-center gap-1 mb-1"
                htmlFor="price-input"
              >
                <span>{form.watch('listingType') === 'FREE_EXCHANGE' ? 'Giá cho tặng' : 'Giá bán mỗi sản phẩm'}</span>
                {form.watch('listingType') === 'SALE' && <span className="text-primary">{"*"}</span>}
              </label>
              <ListingPriceInput form={form} name="price" id="price-input" readOnly={!isSale} />
            </div>
            <div>
              <label
                className="font-label-md text-label-md text-on-surface flex items-center gap-1 mb-1"
                htmlFor="original-price"
              >
                <span>{"Giá mua mới ban đầu"}</span>
                <span className="font-body-sm text-outline">
                  {"(Tùy chọn)"}
                </span>
              </label>
              <ListingPriceInput form={form} name="originalPrice" id="original-price" />
            </div>
            {isSale && <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="listing-stock">Số lượng có sẵn <span className="text-primary">*</span></Label>
              <Input id="listing-stock" type="number" inputMode="numeric" min={1} max={999} step={1}
                className="h-12 rounded-xl bg-surface-container-low sm:max-w-xs"
                aria-invalid={Boolean(errors.stock)} aria-describedby={`listing-stock-help${errors.stock ? ' listing-stock-error' : ''}`}
                {...register('stock', { valueAsNumber: true, onChange: () => { void form.trigger('stock'); } })} />
              <p id="listing-stock-help" className="text-sm text-secondary">Nhập số sản phẩm bạn có thể bán. Nếu chỉ có một món, để số lượng là 1. Giá bán áp dụng cho mỗi sản phẩm.</p>
              {errors.stock && <p id="listing-stock-error" role="alert" className="text-sm text-error">{errors.stock.message}</p>}
            </div>}
          </div>
          {savings !== null && <div
            className="bg-surface-container-low p-space-sm rounded-xl flex flex-wrap items-center justify-between gap-2 text-on-surface"
            id="savings-badge"
          >
            <div className="flex items-center gap-2">
              <Icon name="percent" className="text-primary text-[20px]" />
              <span className="font-body-sm text-body-sm">
                {"Tiết kiệm cho mẹ mua khác:"}
              </span>
            </div>
            <span
              className="font-label-lg text-label-lg text-primary font-bold bg-secondary-container px-3 py-0.5 rounded-full"
              id="savings-percent"
            >
              {`Ti\u1ebft ki\u1ec7m ${savings}%`}
            </span>
          </div>}
          {isSale && Number.isFinite(salePrice) && Number.isFinite(originalPrice) && originalPrice > 0 && salePrice > originalPrice && <p role="status" className="text-sm text-secondary">{'Gi\u00e1 hi\u1ec7n t\u1ea1i cao h\u01a1n gi\u00e1 mua m\u1edbi ban \u0111\u1ea7u'}</p>}
          {isSale && <PricingSuggestionCard form={form} />}
        </div>
        <ListingDescription form={form} category={categories.find(category => category.id === form.watch('categoryId'))} />
        <div className="bg-surface-container-lowest p-5 md:p-6 rounded-2xl border border-border stitch-space-y-space-md">
          <div>
            <span className="font-label-lg text-label-lg text-on-surface block mb-1">
              {"Địa chỉ & Giao nhận an toàn"}
            </span>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {
                "Nhập khu vực nhận hàng để người mua biết nơi giao nhận. Phương án giao hàng được thỏa thuận với người mua."
              }
            </p>
          </div>
          <LocationSelect provinceCode={form.watch('provinceCode')} wardCode={form.watch('wardCode')} onChange={(provinceCode, wardCode) => { setValue('provinceCode', provinceCode, { shouldValidate: true, shouldDirty: true }); setValue('wardCode', wardCode, { shouldValidate: true, shouldDirty: true }); }} />
          <p className="text-sm text-on-surface-variant">Địa chỉ được nhớ cho lần đăng tin tiếp theo trên trình duyệt này. Bạn có thể đổi khi cần.</p>
          {errors.provinceCode && <p role="alert">{errors.provinceCode.message}</p>}
          {errors.wardCode && <p role="alert">{errors.wardCode.message}</p>}
          <div className="space-y-2">
            <label htmlFor="listing-address-line" className="block text-sm font-medium text-on-surface">Địa chỉ cụ thể <span className="font-normal text-secondary">(Tùy chọn)</span></label>
            <input id="listing-address-line" type="text" autoComplete="address-line1" maxLength={300} placeholder="Ví dụ: Số 12, ngõ 34, đường Nguyễn Trãi, tòa nhà A…" className="min-h-12 w-full rounded-xl border border-border bg-surface-container-low px-4 text-sm text-on-surface focus-visible:outline-2 focus-visible:outline-primary" {...register('addressLine')} aria-invalid={Boolean(errors.addressLine)} aria-describedby="listing-address-help" />
            <p id="listing-address-help" className="text-xs leading-5 text-secondary">Nhập số nhà, tên đường hoặc tòa nhà. Địa chỉ cụ thể không hiển thị công khai trên tin đăng.</p>
            {errors.addressLine && <p role="alert" className="text-sm text-error">{errors.addressLine.message}</p>}
          </div>
          <div className="pt-2 stitch-space-y-2.5">
            <label className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low cursor-pointer hover:bg-secondary-container/40 transition-colors">
              <input
                className="w-5 h-5 rounded accent-primary text-primary focus:ring-0 cursor-pointer"
                type="checkbox"
                {...register("allowInspection")}
                aria-invalid={Boolean(errors.allowInspection)}
              />
              <div className="flex-1">
                <span className="font-label-md text-label-md text-on-surface block">
                  {"Hỗ trợ đồng kiểm khi nhận"}
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  {"Mẹ mua được mở bưu kiện kiểm tra đồ trước khi thanh toán."}
                </span>
              </div>
              <Icon name="verified" className="text-primary text-[20px]" />
            </label>
            <label className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low cursor-pointer hover:bg-secondary-container/40 transition-colors">
              <input
                className="w-5 h-5 rounded accent-primary text-primary focus:ring-0 cursor-pointer"
                type="checkbox"
                {...register("allowCod")}
                aria-invalid={Boolean(errors.allowCod)}
              />
              <div className="flex-1">
                <span className="font-label-md text-label-md text-on-surface block">
                  {"Hỗ trợ ship COD toàn quốc"}
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  {
                    "Thanh toán COD theo thỏa thuận giao nhận."
                  }
                </span>
              </div>
              <Icon
                name="local_shipping"
                className="text-secondary text-[20px]"
              />
            </label>
          </div>
        </div>
        <div className="pt-2 pb-space-lg flex flex-col sm:flex-row items-center gap-space-md">
          <Button
            className="w-full sm:flex-1 h-12 rounded-xl"
            id="btn-submit"
            type="submit"
            disabled={isSubmitting || pending || disabled}
          >
            <Icon name="send" className="text-[24px]" />
            <span>{disabled ? "Đã đạt giới hạn tin đăng" : pending ? "Đang xử lý..." : "Đăng tin ngay"}</span>
          </Button>
          <button
            className="w-full sm:w-auto h-14 px-6 bg-surface-container text-secondary rounded-2xl font-label-lg text-label-lg hover:bg-secondary-container transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            type="button"
            onClick={handleSubmit((values) => onSave(values, "DRAFT"))}
            disabled={isSubmitting || pending || disabled}
          >
            {" Lưu bản nháp "}
          </button>
        </div>
        {Object.keys(errors).length > 0 && (
          <div role="alert" className="text-danger text-sm">
            {Object.values(errors)
              .map((error) => error.message)
              .filter(Boolean)
              .join(" ")}
          </div>
        )}
      </form>
    </section>
  );
}
