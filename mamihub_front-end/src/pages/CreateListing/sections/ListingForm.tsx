import { useRef } from "react";
import { Button } from "../../../components/ui/button";
import { LocationSelect } from "../../../components/address/LocationSelect";
import type { UseFormReturn } from "react-hook-form";
import type { ListingInput, ListingValues } from "../listingSchema";
import type { ProductStatus, Category } from "../../../types";
import type { ListingFormData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
import { useDemo } from '../../../context/DemoContext';
export function ListingForm({
  data,
  form,
  categories,
  onSave,
  onUpload,
  onVideo,
  onRemovePhoto,
  pending,
}: {
  data: ListingFormData;
  form: UseFormReturn<ListingInput, unknown, ListingValues>;
  categories: Category[];
  onSave: (values: ListingValues, status: ProductStatus) => void | Promise<void>;
  onUpload: (files: FileList | null) => void;
  onVideo: (files: FileList | null) => void;
  onRemovePhoto: (index: number) => void;
  pending?: boolean;
}) {
  const { mode } = useDemo();
  const photoInput = useRef<HTMLInputElement>(null);
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = form;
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
        <label className="block space-y-2">Loại tin đăng<select aria-label="Loại tin đăng" className="w-full h-12 px-4 rounded-xl bg-surface-container-low" {...register('listingType', { onChange: event => { if (event.target.value === 'FREE_EXCHANGE') setValue('price', '0', { shouldValidate: true }); } })}><option value="SALE">Bán sản phẩm</option><option value="FREE_EXCHANGE">Cho tặng 0đ</option></select></label>
        <div className="bg-surface-container-lowest p-5 md:p-6 rounded-2xl border border-border stitch-space-y-space-md">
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
              onChange={(event) => onUpload(event.target.files)}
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
                onClick={() => onRemovePhoto(index)}
              >
                <Icon name="close" className="text-[16px]" />
              </button>
            </div>)}
            <button type="button" onClick={() => photoInput.current?.click()}
              className="aspect-square rounded-xl bg-surface-container-low flex flex-col items-center justify-center text-center p-space-xs cursor-pointer hover:bg-secondary-container/40 transition-colors border border-dashed border-secondary-container"
            >
              <Icon
                name="add_a_photo"
                className="text-[32px] text-primary mb-1"
              />
              <span className="font-label-md text-label-md text-on-surface font-semibold">
                {"Thêm ảnh"}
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
          <div>
            <label className="font-label-lg text-label-lg text-on-surface flex items-center gap-1 mb-2">
              <span>{"Tình trạng thực tế"}</span>
              <span className="text-primary">{"*"}</span>
            </label>
            <div
              className="grid grid-cols-2 sm:grid-cols-4 gap-space-xs"
              id="condition-group"
            >
              <button
                className="condition-btn py-2.5 px-3 rounded-full font-label-md text-label-md text-center transition-all bg-surface-container-low text-secondary hover:bg-secondary-container"
                data-condition="Mới nguyên tem"
                type="button"
                aria-pressed={getValues("condition") === "NEW"}
                onClick={() =>
                  setValue("condition", "NEW", { shouldDirty: true })
                }
              >
                {data.newConditionLabel}
              </button>
              <button
                className="condition-btn py-2.5 px-3 rounded-full font-label-md text-label-md text-center transition-all bg-secondary-container text-primary font-bold shadow-xs flex items-center justify-center gap-1"
                data-condition="Như mới (95-99%)"
                type="button"
                aria-pressed={getValues("condition") === "LIKE_NEW"}
                onClick={() =>
                  setValue("condition", "LIKE_NEW", { shouldDirty: true })
                }
              >
                <Icon name="check" className="text-[16px]" />
                <span>{data.likeNewConditionLabel}</span>
              </button>
              <button
                className="condition-btn py-2.5 px-3 rounded-full font-label-md text-label-md text-center transition-all bg-surface-container-low text-secondary hover:bg-secondary-container"
                data-condition="Tốt (80-90%)"
                type="button"
                aria-pressed={getValues("condition") === "GOOD"}
                onClick={() =>
                  setValue("condition", "GOOD", { shouldDirty: true })
                }
              >
                {data.goodConditionLabel}
              </button>
              <button
                className="condition-btn py-2.5 px-3 rounded-full font-label-md text-label-md text-center transition-all bg-surface-container-low text-secondary hover:bg-secondary-container"
                data-condition="Đã dùng nhiều"
                type="button"
                aria-pressed={getValues("condition") === "USED"}
                onClick={() =>
                  setValue("condition", "USED", { shouldDirty: true })
                }
              >
                {data.usedConditionLabel}
              </button>
            </div>
            <div className="mt-3 pt-3 flex flex-wrap items-center gap-2">
              <span className="font-label-sm text-label-sm text-tertiary">
                {"Độ tuổi gợi ý:"}
              </span>
              <button
                type="button"
                className="px-2.5 py-1 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-sm text-label-sm"
                aria-pressed={getValues("ageRange") === "INFANT"}
                onClick={() => setValue("ageRange", "INFANT")}
              >
                {data.selectedAgeLabel}
              </button>
              <button
                type="button"
                className="px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant font-label-sm text-label-sm hover:bg-secondary-container"
                aria-pressed={getValues("ageRange") === "NEWBORN"}
                onClick={() => setValue("ageRange", "NEWBORN")}
              >
                {data.newbornAgeLabel}
              </button>
              <button
                type="button"
                className="px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant font-label-sm text-label-sm hover:bg-secondary-container"
                aria-pressed={getValues("ageRange") === "OLDER"}
                onClick={() => setValue("ageRange", "OLDER")}
              >
                {data.olderAgeLabel}
              </button>
            </div>
          </div>
        </div>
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
                <span>{"Giá bán thanh lý"}</span>
                <span className="text-primary">{"*"}</span>
              </label>
              <div className="relative flex items-center">
                <input
                  className="w-full h-12 pl-4 pr-16 bg-surface-container-low rounded-xl font-headline-md text-headline-md text-primary font-bold focus:bg-surface-container-lowest focus:outline-primary transition-all shadow-xs"
                  id="price-input"
                  readOnly={getValues('listingType') === 'FREE_EXCHANGE'}
                  type="text"
                  {...register("price")}
                  aria-invalid={Boolean(errors.price)}
                />
                <span className="absolute right-4 font-label-md text-label-md text-primary font-bold">
                  {"VNĐ"}
                </span>
              </div>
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
              <div className="relative flex items-center">
                <input
                  className="w-full h-12 pl-4 pr-16 bg-surface-container-low rounded-xl font-body-md text-body-md text-on-surface focus:bg-surface-container-lowest focus:outline-primary transition-all shadow-xs"
                  id="original-price"
                  placeholder="0"
                  type="text"
                  {...register("originalPrice")}
                  aria-invalid={Boolean(errors.originalPrice)}
                />
                <span className="absolute right-4 font-label-md text-label-md text-secondary">
                  {"VNĐ"}
                </span>
              </div>
            </div>
          </div>
          <div
            className="bg-surface-container-low p-space-sm rounded-xl flex items-center justify-between text-on-surface"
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
              {data.discountLabel}
            </span>
          </div>
        </div>
        <div className="bg-surface-container-lowest p-5 md:p-6 rounded-2xl border border-border stitch-space-y-space-md">
          <div>
            <label
              className="font-label-lg text-label-lg text-on-surface flex items-center gap-1 mb-1"
              htmlFor="product-desc"
            >
              <span>{"Mô tả chi tiết sản phẩm"}</span>
              <span className="text-primary">{"*"}</span>
            </label>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              {
                "Chia sẻ tình trạng giặt sấy, bé mặc mấy lần, chất liệu cotton hay thun để các mẹ yên tâm chốt đơn."
              }
            </p>
          </div>
          <textarea
            className="w-full p-4 bg-surface-container-low rounded-xl font-body-md text-body-md text-on-surface placeholder:text-outline focus:bg-surface-container-lowest focus:outline-primary transition-all shadow-xs leading-relaxed"
            id="product-desc"
            placeholder="Ví dụ: Bé nhà mình trộm vía tăng cân nhanh nên chỉ mặc đúng 2 lần đi tiêm phòng. Chất vải cotton organic 100% mềm mịn, thấm hút tốt, không bai dão. Đã giặt bằng nước giặt chuyên dụng Dnee thơm tho sạch sẽ..."
            rows={5}
            {...register("description")}
            aria-invalid={Boolean(errors.description)}
          ></textarea>
          <div className="stitch-space-y-1">
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {"Thêm nhanh đặc tính sản phẩm:"}
            </span>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                className="quick-tag px-3 py-1 bg-surface-container rounded-full font-label-sm text-label-sm text-secondary hover:bg-secondary-container transition-colors"
                type="button"
                onClick={() =>
                  setValue(
                    "description",
                    getValues("description") +
                      "\n" +
                      data.sanitizationAttribute,
                    { shouldDirty: true },
                  )
                }
              >
                {data.sanitizationAttribute}
              </button>
              <button
                className="quick-tag px-3 py-1 bg-surface-container rounded-full font-label-sm text-label-sm text-secondary hover:bg-secondary-container transition-colors"
                type="button"
                onClick={() =>
                  setValue(
                    "description",
                    getValues("description") + "\n" + data.boxAttribute,
                    { shouldDirty: true },
                  )
                }
              >
                {data.boxAttribute}
              </button>
              <button
                className="quick-tag px-3 py-1 bg-secondary-container text-primary rounded-full font-label-sm text-label-sm font-semibold transition-colors"
                type="button"
                onClick={() =>
                  setValue(
                    "description",
                    getValues("description") + "\n" + data.cleaningAttribute,
                    { shouldDirty: true },
                  )
                }
              >
                {data.cleaningAttribute}
              </button>
              <button
                className="quick-tag px-3 py-1 bg-surface-container rounded-full font-label-sm text-label-sm text-secondary hover:bg-secondary-container transition-colors"
                type="button"
                onClick={() =>
                  setValue(
                    "description",
                    getValues("description") +
                      "\n" +
                      data.authenticityAttribute,
                    { shouldDirty: true },
                  )
                }
              >
                {data.authenticityAttribute}
              </button>
            </div>
          </div>
        </div>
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
          <LocationSelect provinceCode={form.watch('provinceCode')} wardCode={form.watch('wardCode')} onChange={(provinceCode, wardCode) => { setValue('provinceCode', provinceCode, { shouldValidate: true }); setValue('wardCode', wardCode, { shouldValidate: true }); }} />
          {errors.provinceCode && <p role="alert">{errors.provinceCode.message}</p>}
          {errors.wardCode && <p role="alert">{errors.wardCode.message}</p>}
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
            disabled={isSubmitting || pending}
          >
            <Icon name="send" className="text-[24px]" />
            <span>{pending ? "Đang xử lý..." : "Đăng tin ngay"}</span>
          </Button>
          <button
            className="w-full sm:w-auto h-14 px-6 bg-surface-container text-secondary rounded-2xl font-label-lg text-label-lg hover:bg-secondary-container transition-colors"
            type="button"
            onClick={handleSubmit((values) => onSave(values, "DRAFT"))}
            disabled={isSubmitting || pending}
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
