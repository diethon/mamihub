import { useState } from "react";
import { useDemo } from "../../../context/DemoContext";
import { formatDate, formatRelativeLabel } from "../../../utils/formatDate";
import type { ProductDetailLeftColumnData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
import { ListingImage } from '../../../components/common/ListingImage';
export function ProductDetailLeftColumn({
  data,
}: {
  data: ProductDetailLeftColumnData;
}) {
  const { account, mode } = useDemo();
  const [selectedImage, setSelectedImage] = useState(data.product.images[0]);
  const selectedIndex = Math.max(0, data.product.images.indexOf(selectedImage));
  return (
    <div className="lg:col-span-7 min-w-0 flex flex-col gap-6">
      <div className="bg-white rounded-2xl border border-border p-3 md:p-4 flex flex-col gap-3">
        <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-surface-container-low flex items-center justify-center group">
          <ListingImage
            alt={data.mainImageAlt}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            id="main-gallery-view"
            src={selectedImage}
          />
          {data.product.images.length > 1 && <div className="absolute inset-x-3 top-1/2 flex justify-between"><button type="button" aria-label="Ảnh trước" className="rounded-full bg-surface-container-lowest p-2" onClick={() => setSelectedImage(data.product.images[(selectedIndex - 1 + data.product.images.length) % data.product.images.length])}><Icon name="chevron_left" /></button><button type="button" aria-label="Ảnh tiếp theo" className="rounded-full bg-surface-container-lowest p-2" onClick={() => setSelectedImage(data.product.images[(selectedIndex + 1) % data.product.images.length])}><Icon name="chevron_right" /></button></div>}
          <div className={`absolute top-3 left-3 flex flex-col gap-1.5 items-start ${mode === 'api' ? 'hidden' : ''}`}>
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-surface-container-lowest/90 backdrop-blur-md rounded-full text-primary font-label-sm text-label-sm shadow-xs font-semibold">
              <Icon
                name="photo_camera"
                className="text-[15px] text-primary"
                style={{ fontVariationSettings: "'FILL' 1" }}
              />
              {data.photoAuthenticity}
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-secondary-container/95 backdrop-blur-md rounded-full text-on-secondary-container font-label-sm text-label-sm shadow-xs">
              <Icon
                name="sanitizer"
                className="text-[15px] text-primary"
                style={{ fontVariationSettings: "'FILL' 1" }}
              />
              {data.sanitization}
            </span>
          </div>
          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            <button
              aria-label="Chia sẻ bài"
              className="w-9 h-9 rounded-full bg-surface-container-lowest/90 backdrop-blur-md flex items-center justify-center text-on-surface-variant hover:text-primary transition-colors shadow-xs"
              title="Chia sẻ bài"
              type="button"
              data-demo-action="share"
              data-demo-id={data.product.id}
            >
              <Icon name="share" className="text-[18px]" />
            </button>
            <button
              aria-label="Lưu yêu thích"
              className="w-9 h-9 rounded-full bg-surface-container-lowest/90 backdrop-blur-md flex items-center justify-center text-primary transition-transform active:scale-90 shadow-xs"
              id="like-btn"
              title="Lưu yêu thích"
              type="button"
              data-demo-action="favorite"
              data-demo-id={data.product.id}
              aria-pressed={account.favorites.includes(data.product.id)}
            >
              <Icon
                name="favorite"
                className="text-[20px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              />
            </button>
          </div>
          <div className="absolute bottom-3 right-3 bg-surface-container-highest/80 backdrop-blur-xs text-on-surface px-2.5 py-1 rounded-full font-label-sm text-label-sm">
            {data.galleryCountLabel}
          </div>
        </div>
        {mode !== 'api' && data.product.slug === "aprica-karoon" ? (
          <>
            <div className="grid grid-cols-5 gap-space-xs pt-1">
              <button
                className="thumb-trigger relative aspect-square rounded-lg overflow-hidden ring-2 ring-primary-container bg-surface-container-low transition-all"
                type="button"
                aria-label="Xem ảnh sản phẩm"
                onClick={() => setSelectedImage(data.product.images[0])}
              >
                <img
                  alt={data.overviewImageAlt}
                  className="w-full h-full object-cover"
                  src={data.product.images[0]}
                />
              </button>
              <button
                className="thumb-trigger relative aspect-square rounded-lg overflow-hidden bg-surface-container-low opacity-80 hover:opacity-100 transition-all"
                type="button"
                aria-label="Xem ảnh sản phẩm"
                onClick={() => setSelectedImage(data.fabricImage)}
              >
                <img
                  className="w-full h-full object-cover"
                  data-alt={data.fabricImageDescription}
                  src={data.fabricImage}
                  alt={data.fabricImageAlt}
                />
              </button>
              <button
                className="thumb-trigger relative aspect-square rounded-lg overflow-hidden bg-surface-container-low opacity-80 hover:opacity-100 transition-all"
                type="button"
                aria-label="Xem ảnh sản phẩm"
                onClick={() => setSelectedImage(data.wheelImage)}
              >
                <img
                  className="w-full h-full object-cover"
                  data-alt={data.wheelImageDescription}
                  src={data.wheelImage}
                  alt={data.wheelImageAlt}
                />
              </button>
              <button
                className="thumb-trigger relative aspect-square rounded-lg overflow-hidden bg-surface-container-low opacity-80 hover:opacity-100 transition-all"
                type="button"
                aria-label="Xem ảnh sản phẩm"
                onClick={() => setSelectedImage(data.foldImage)}
              >
                <img
                  className="w-full h-full object-cover"
                  data-alt={data.foldImageDescription}
                  src={data.foldImage}
                  alt={data.foldImageAlt}
                />
              </button>
              <button
                className="thumb-trigger relative aspect-square rounded-lg overflow-hidden bg-surface-container-high flex flex-col items-center justify-center text-primary hover:bg-secondary-container transition-all group"
                type="button"
                data-demo-action="info"
                data-demo-id={data.product.id}
              >
                <Icon
                  name="play_circle"
                  className="text-[26px] group-hover:scale-110 transition-transform"
                />
                <span className="font-label-sm text-label-sm mt-0.5 font-semibold">
                  {"Video gấp"}
                </span>
              </button>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-5 gap-space-xs pt-1">
            {data.product.images.map((image, index) => (
              <button
                key={image + index}
                aria-pressed={selectedImage === image}
                aria-label={"Xem ảnh " + (index + 1)}
                className="aspect-square rounded-lg overflow-hidden bg-surface-container-low"
                onClick={() => setSelectedImage(image)}
              >
                <img
                  className="w-full h-full object-cover"
                  src={image}
                  alt={data.product.imageAlt}
                />
              </button>
            ))}
          </div>
        )}
      </div>
      {mode !== 'api' && data.product.slug === "aprica-karoon" ? (
        <>
          <div className="bg-surface-container-low rounded-xl p-space-lg shadow-xs">
            <div className="flex items-center justify-between pb-space-sm mb-space-sm">
              <div className="flex items-center gap-space-xs">
                <Icon
                  name="verified_user"
                  className="text-primary text-[24px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                />
                <h3 className="font-headline-md text-headline-md text-on-surface font-bold">
                  {"Kiểm định an toàn MamiHub Check"}
                </h3>
              </div>
              <span className="font-label-sm text-label-sm px-2.5 py-1 bg-secondary-container text-on-secondary-container rounded-full font-semibold">
                {"Đã duyệt " + formatDate(data.approvedAt) + ""}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-space-sm pt-2">
              <div className="bg-surface-container-lowest p-space-sm rounded-lg flex flex-col gap-1 shadow-xs">
                <div className="flex items-center gap-1.5 text-primary">
                  <Icon name="check_circle" className="text-[18px]" />
                  <span className="font-label-md text-label-md font-bold">
                    {data.exteriorCondition}
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  {data.exteriorInspection}
                </p>
              </div>
              <div className="bg-surface-container-lowest p-space-sm rounded-lg flex flex-col gap-1 shadow-xs">
                <div className="flex items-center gap-1.5 text-primary">
                  <Icon name="check_circle" className="text-[18px]" />
                  <span className="font-label-md text-label-md font-bold">
                    {data.frameCondition}
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  {data.frameInspection}
                </p>
              </div>
              <div className="bg-surface-container-lowest p-space-sm rounded-lg flex flex-col gap-1 shadow-xs">
                <div className="flex items-center gap-1.5 text-primary">
                  <Icon name="check_circle" className="text-[18px]" />
                  <span className="font-label-md text-label-md font-bold">
                    {data.sanitizationMethod}
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  {data.sanitizationInspection}
                </p>
              </div>
              <div className="bg-surface-container-lowest p-space-sm rounded-lg flex flex-col gap-1 shadow-xs">
                <div className="flex items-center gap-1.5 text-primary">
                  <Icon name="check_circle" className="text-[18px]" />
                  <span className="font-label-md text-label-md font-bold">
                    {data.accessoryCondition}
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  {data.accessoryInspection}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-[0_4px_16px_rgba(241,120,153,0.06)] relative overflow-hidden">
            <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-secondary-container/30 rounded-full blur-2xl pointer-events-none"></div>
            <div className="flex items-center gap-space-sm mb-space-md">
              <span className="p-2 bg-secondary-container text-primary rounded-xl flex items-center justify-center">
                <Icon name="format_quote" className="text-[22px]" />
              </span>
              <div>
                <h3 className="font-headline-md text-headline-md text-on-surface font-bold">
                  {data.sellerStoryTitle}
                </h3>
                <p className="font-body-sm text-body-sm text-secondary">
                  {"Truyền lại yêu thương cho tổ ấm tiếp theo"}
                </p>
              </div>
            </div>
            <div className="stitch-space-y-space-sm font-body-md text-body-md text-on-surface-variant leading-relaxed">
              <p>
                {data.sellerStoryIntro}
                <strong className="text-on-surface font-semibold">
                  {data.sellerStoryWeight}
                </strong>
                {data.sellerStoryTravel}
              </p>
              <p>{data.sellerStoryConclusion}</p>
            </div>
            <div className="mt-space-md pt-space-sm flex flex-wrap items-center gap-space-sm text-on-surface">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-high rounded-full font-label-sm text-label-sm">
                <Icon name="eco" className="text-[16px] text-primary" />
                {data.cleaningMethod}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-high rounded-full font-label-sm text-label-sm">
                <Icon name="home" className="text-[16px] text-primary" />
                {data.householdConditions}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-high rounded-full font-label-sm text-label-sm">
                <Icon
                  name="card_giftcard"
                  className="text-[16px] text-primary"
                />
                {data.includedGift}
              </span>
            </div>
          </div>
          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-[0_4px_16px_rgba(241,120,153,0.06)]">
            <h3 className="font-headline-md text-headline-md text-on-surface font-bold mb-space-md flex items-center gap-2">
              <Icon name="tune" className="text-primary text-[22px]" />
              {" Thông số kỹ thuật sản phẩm "}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm font-body-md text-body-md">
              <div className="p-space-sm bg-surface-container-low rounded-lg flex items-center justify-between">
                <span className="text-on-surface-variant font-medium">
                  {"Trọng lượng xe"}
                </span>
                <span className="text-on-surface font-bold text-primary">
                  {data.weight}
                </span>
              </div>
              <div className="p-space-sm bg-surface-container-low rounded-lg flex items-center justify-between">
                <span className="text-on-surface-variant font-medium">
                  {"Độ tuổi thích hợp"}
                </span>
                <span className="text-on-surface font-semibold">
                  {data.ageRange}
                </span>
              </div>
              <div className="p-space-sm bg-surface-container-low rounded-lg flex items-center justify-between">
                <span className="text-on-surface-variant font-medium">
                  {"Góc ngả lưng"}
                </span>
                <span className="text-on-surface font-semibold">
                  {data.reclineAngle}
                </span>
              </div>
              <div className="p-space-sm bg-surface-container-low rounded-lg flex items-center justify-between">
                <span className="text-on-surface-variant font-medium">
                  {"Tải trọng khuyến nghị"}
                </span>
                <span className="text-on-surface font-semibold">
                  {data.maximumLoad}
                </span>
              </div>
              <div className="p-space-sm bg-surface-container-low rounded-lg flex items-center justify-between">
                <span className="text-on-surface-variant font-medium">
                  {"Cơ chế gập"}
                </span>
                <span className="text-on-surface font-semibold">
                  {data.foldMechanism}
                </span>
              </div>
              <div className="p-space-sm bg-surface-container-low rounded-lg flex items-center justify-between">
                <span className="text-on-surface-variant font-medium">
                  {"Chất liệu khung"}
                </span>
                <span className="text-on-surface font-semibold">
                  {data.frameMaterial}
                </span>
              </div>
              <div className="p-space-sm bg-surface-container-low rounded-lg flex items-center justify-between">
                <span className="text-on-surface-variant font-medium">
                  {"Mái che nắng"}
                </span>
                <span className="text-on-surface font-semibold">
                  {data.canopyProtection}
                </span>
              </div>
              <div className="p-space-sm bg-surface-container-low rounded-lg flex items-center justify-between">
                <span className="text-on-surface-variant font-medium">
                  {"Kích thước khi gập"}
                </span>
                <span className="text-on-surface font-semibold">
                  {data.foldedDimensions}
                </span>
              </div>
            </div>
          </div>
          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-[0_4px_16px_rgba(241,120,153,0.06)]">
            <div className="flex items-center justify-between mb-space-md">
              <div>
                <h3 className="font-headline-md text-headline-md text-on-surface font-bold">
                  {"Đánh giá từ cộng đồng mẹ bỉm"}
                </h3>
                <p className="font-body-sm text-body-sm text-secondary">
                  {data.sellerReviewsDescription}
                </p>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1 bg-surface-container-low rounded-full">
                <Icon
                  name="star"
                  className="text-[18px] text-primary"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                />
                <span className="font-label-lg text-label-lg font-bold text-on-surface">
                  {data.sellerRating.toFixed(1)}
                </span>
                <span className="text-secondary font-label-sm text-label-sm">
                  {"(" + String(data.sellerReviewCount) + " lượt giao lưu)"}
                </span>
              </div>
            </div>
            <div className="stitch-space-y-space-md">
              <div className="p-space-md bg-surface-container-low rounded-xl flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-space-sm">
                    <div className="w-9 h-9 rounded-full bg-secondary-container text-primary flex items-center justify-center font-bold text-label-md">
                      {data.firstReviewerInitials}
                    </div>
                    <div>
                      <h5 className="font-label-md text-label-md text-on-surface font-bold">
                        {data.firstReviewerName}
                      </h5>
                      <p className="font-body-sm text-body-sm text-outline">
                        {"Đã mua " +
                          data.firstReviewProduct.name +
                          " • " +
                          formatRelativeLabel(
                            data.firstReview.createdAt,
                            data.referenceTime,
                            " tuần trước",
                          )}
                      </p>
                    </div>
                  </div>
                  <div className="flex text-primary">
                    <Icon
                      name="star"
                      className="text-[16px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    />
                    <Icon
                      name="star"
                      className="text-[16px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    />
                    <Icon
                      name="star"
                      className="text-[16px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    />
                    <Icon
                      name="star"
                      className="text-[16px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    />
                    <Icon
                      name="star"
                      className="text-[16px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    />
                  </div>
                </div>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  {data.firstReview.content}
                </p>
              </div>
              <div className="p-space-md bg-surface-container-low rounded-xl flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-space-sm">
                    <div className="w-9 h-9 rounded-full bg-secondary-container text-primary flex items-center justify-center font-bold text-label-md">
                      {data.secondReviewerInitials}
                    </div>
                    <div>
                      <h5 className="font-label-md text-label-md text-on-surface font-bold">
                        {data.secondReviewerName}
                      </h5>
                      <p className="font-body-sm text-body-sm text-outline">
                        {"Đã mua " +
                          data.secondReviewProduct.name +
                          " • " +
                          formatRelativeLabel(
                            data.secondReview.createdAt,
                            data.referenceTime,
                            " tháng trước",
                          )}
                      </p>
                    </div>
                  </div>
                  <div className="flex text-primary">
                    <Icon
                      name="star"
                      className="text-[16px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    />
                    <Icon
                      name="star"
                      className="text-[16px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    />
                    <Icon
                      name="star"
                      className="text-[16px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    />
                    <Icon
                      name="star"
                      className="text-[16px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    />
                    <Icon
                      name="star"
                      className="text-[16px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    />
                  </div>
                </div>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  {data.secondReview.content}
                </p>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white border border-border rounded-2xl p-6">
          <h2 className="font-headline-md text-headline-md mb-3">
            Thông tin sản phẩm
          </h2>
          <p className="text-body-md whitespace-pre-line">
            {/* Sellers mix "-", "*" and "•" bullets; show one style. */}
            {data.product.description?.replace(/^[ \t]*[-*•][ \t]+/gm, "• ") ||
              data.product.name +
                ". " +
                data.product.conditionDescription +
                ". Người bán tại " +
                data.product.location +
                "."}
          </p>
        </div>
      )}
    </div>
  );
}
