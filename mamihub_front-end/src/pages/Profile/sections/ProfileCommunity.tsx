import { formatRelativeLabel } from "../../../utils/formatDate";
import type { ProfileCommunityData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
export function ProfileCommunity({ data }: { data: ProfileCommunityData }) {
  return (
    <div className="lg:col-span-4 stitch-space-y-space-md">
      <div className="bg-surface-container-lowest rounded-2xl p-space-md shadow-xs">
        <div className="flex items-center justify-between pb-space-sm border-t-0">
          <div className="flex items-center gap-2">
            <Icon
              name="mark_chat_unread"
              className="text-primary text-[20px]"
            />
            <h3 className="font-headline-md text-headline-md text-on-surface font-bold">
              {" Tin nhắn người mua "}
            </h3>
          </div>
          <span className="px-2 py-0.5 rounded-full text-label-sm bg-primary-container text-on-primary font-bold">
            {"" + String(data.unreadCountLabel) + " mới"}
          </span>
        </div>
        <div className="stitch-space-y-space-sm pt-2">
          <div className="p-space-sm rounded-xl bg-surface-container-low hover:bg-secondary-container/40 transition-colors cursor-pointer">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-secondary-container flex items-center justify-center font-label-md font-bold text-primary shrink-0">
                {data.thuHangInitials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-label-md text-label-md text-on-surface font-bold truncate">
                    {data.thuHang.name}
                  </span>
                  <span className="font-label-sm text-label-sm text-outline">
                    {formatRelativeLabel(
                      data.thuHangPreviewAt,
                      data.referenceTime,
                      "p",
                    )}
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant truncate">
                  {data.thuHangPreview}
                </p>
              </div>
            </div>
            <div className="mt-2 flex gap-1.5 pl-12">
              <button
                className="px-2.5 py-1 rounded-lg bg-action text-on-primary text-label-sm font-label-sm hover:bg-primary transition-colors"
                type="button"
                data-demo-action="chat"
              >
                {" Trả lời ngay "}
              </button>
              <button
                className="px-2.5 py-1 rounded-lg bg-surface-container-lowest text-secondary text-label-sm font-label-sm hover:text-on-surface transition-colors"
                type="button"
                data-demo-action="chat"
              >
                {" Giảm giá " +
                  String(data.discountOfferLabel / 1000) +
                  "k" +
                  " "}
              </button>
            </div>
          </div>
          <div className="p-space-sm rounded-xl bg-surface-container-low hover:bg-secondary-container/40 transition-colors cursor-pointer">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-tertiary-fixed flex items-center justify-center font-label-md font-bold text-on-tertiary-fixed shrink-0">
                {data.linhNgaInitials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-label-md text-label-md text-on-surface font-bold truncate">
                    {data.linhNgaName}
                  </span>
                  <span className="font-label-sm text-label-sm text-outline">
                    {formatRelativeLabel(
                      data.linhNgaPreviewAt,
                      data.referenceTime,
                      "p",
                    )}
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant truncate">
                  {data.linhNgaPreview}
                </p>
              </div>
            </div>
            <div className="mt-2 flex gap-1.5 pl-12">
              <button
                className="px-2.5 py-1 rounded-lg bg-action text-on-primary text-label-sm font-label-sm hover:bg-primary transition-colors"
                type="button"
                data-demo-action="chat"
              >
                {" Trả lời ngay "}
              </button>
            </div>
          </div>
          <div className="p-space-sm rounded-xl bg-surface-container-low hover:bg-secondary-container/40 transition-colors cursor-pointer">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-secondary-fixed flex items-center justify-center font-label-md font-bold text-on-secondary-fixed shrink-0">
                {data.phuongThaoInitials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-label-md text-label-md text-on-surface font-bold truncate">
                    {data.phuongThaoName}
                  </span>
                  <span className="font-label-sm text-label-sm text-outline">
                    {formatRelativeLabel(
                      data.phuongThaoPreviewAt,
                      data.referenceTime,
                      " giờ",
                    )}
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant truncate">
                  {data.phuongThaoPreview}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="bg-surface-container-lowest rounded-2xl p-space-md shadow-xs">
        <div className="flex items-center justify-between mb-space-sm">
          <h3 className="font-headline-md text-headline-md text-on-surface font-bold flex items-center gap-1.5">
            <Icon
              name="favorite"
              className="text-primary text-[20px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            />
            {" Đánh giá từ các mẹ "}
          </h3>
          <a
            className="font-label-sm text-label-sm text-primary hover:underline font-bold"
            href="#"
            data-demo-action="chat"
          >
            {"Xem tất cả " + String(data.reviewCountLabel) + ""}
          </a>
        </div>
        <div className="p-space-sm rounded-xl bg-surface-container-low mb-space-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-headline-xl text-headline-xl text-primary font-bold">
              {data.rating.toFixed(1)}
            </span>
            <div>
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
              <span className="font-label-sm text-label-sm text-on-surface-variant">
                {"100% đánh giá thật từ mẹ bé"}
              </span>
            </div>
          </div>
          <div className="text-right">
            <span className="font-label-sm text-label-sm font-bold text-on-surface">
              {"Độ hài lòng"}
            </span>
            <div className="text-label-sm text-primary font-bold">
              {"" + String(data.satisfaction) + "%"}
            </div>
          </div>
        </div>
        <div className="stitch-space-y-space-sm">
          <div className="stitch-space-y-1 bg-surface-container-low/50 p-space-sm rounded-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="font-label-md text-label-md text-on-surface font-bold">
                  {data.firstReviewerName}
                </span>
                <Icon
                  name="verified"
                  className="text-primary text-[14px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                />
              </div>
              <span className="font-label-sm text-label-sm text-outline">
                {formatRelativeLabel(
                  data.firstReview.createdAt,
                  data.referenceTime,
                  "Hôm qua",
                )}
              </span>
            </div>
            <div className="flex text-primary">
              <Icon
                name="star"
                className="text-[14px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              />
              <Icon
                name="star"
                className="text-[14px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              />
              <Icon
                name="star"
                className="text-[14px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              />
              <Icon
                name="star"
                className="text-[14px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              />
              <Icon
                name="star"
                className="text-[14px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              />
            </div>
            <p className="font-body-sm text-body-sm text-on-surface">
              {data.firstReview.content}
            </p>
            <div className="font-label-sm text-label-sm text-on-surface-variant pt-1">
              {" Đã mua: "}
              <span className="text-secondary font-medium">
                {data.firstReviewProduct.name}
              </span>
            </div>
          </div>
          <div className="stitch-space-y-1 bg-surface-container-low/50 p-space-sm rounded-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="font-label-md text-label-md text-on-surface font-bold">
                  {data.secondReviewerName}
                </span>
                <Icon
                  name="verified"
                  className="text-primary text-[14px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                />
              </div>
              <span className="font-label-sm text-label-sm text-outline">
                {formatRelativeLabel(
                  data.secondReview.createdAt,
                  data.referenceTime,
                  " ngày trước",
                )}
              </span>
            </div>
            <div className="flex text-primary">
              <Icon
                name="star"
                className="text-[14px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              />
              <Icon
                name="star"
                className="text-[14px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              />
              <Icon
                name="star"
                className="text-[14px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              />
              <Icon
                name="star"
                className="text-[14px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              />
              <Icon
                name="star"
                className="text-[14px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              />
            </div>
            <p className="font-body-sm text-body-sm text-on-surface">
              {data.secondReview.content}
            </p>
            <div className="font-label-sm text-label-sm text-on-surface-variant pt-1">
              {" Đã mua: "}
              <span className="text-secondary font-medium">
                {data.secondReviewProduct.name}
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="bg-linear-to-br from-secondary-container to-surface-container-high rounded-2xl p-space-md text-on-secondary-container">
        <div className="flex items-center gap-2 mb-1">
          <Icon name="eco" className="text-primary text-[22px]" />
          <span className="font-label-md text-label-md font-bold text-on-surface">
            {"MamiHub Green Loop"}
          </span>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          {data.reuseImpactDescription}
        </p>
      </div>
    </div>
  );
}
