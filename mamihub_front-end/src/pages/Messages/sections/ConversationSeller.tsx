import type { MessageAttachment } from "../../../types";
import { formatCurrency } from "../../../utils/formatCurrency";
import type { ConversationSellerData } from "../../../types/screens";
import { Icon } from "../../../components/common/Icon";
export function ConversationSeller({
  data,
  attachments = [],
}: {
  data: ConversationSellerData;
  attachments?: MessageAttachment[];
}) {
  return (
    <aside className="w-full lg:w-[280px] shrink-0 bg-surface-bright border-l border-secondary-container/50 p-4 overflow-y-auto stitch-space-y-4">
      <div className="text-center p-3.5 rounded-2xl bg-surface-container-lowest border border-secondary-container/60 shadow-xs">
        <div className="relative w-16 h-16 mx-auto mb-2">
          <div className="w-16 h-16 rounded-full overflow-hidden ring-2 ring-primary-container/40">
            <img
              className="w-full h-full object-cover"
              data-alt={data.sellerAvatarDescription}
              src={data.sellerAvatar}
              alt={data.sellerAvatarAlt}
            />
          </div>
          <span className="absolute bottom-0 right-0 p-0.5 rounded-full bg-primary-container text-on-primary">
            <Icon name="favorite" className="text-[14px]" />
          </span>
        </div>
        <h4 className="font-headline-md text-headline-md text-on-surface font-bold">
          {data.sellerName}
        </h4>
        <p className="font-body-sm text-body-sm text-secondary">
          {data.sellerBio}
        </p>
        <div className="inline-flex items-center gap-1 px-2.5 py-0.5 mt-2 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-semibold">
          <Icon name="star" className="text-[14px] text-amber-500 fill-1" />
          <span>{data.sellerRating.toFixed(1)}</span>
          <span className="text-secondary">
            {"(" +
              formatCurrency(data.sellerReviewCountLabel, " đ") +
              "ánh giá tốt)"}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-secondary-container/40 text-center">
          <div>
            <div className="font-label-sm text-label-sm text-secondary">
              {"Phản hồi"}
            </div>
            <div className="font-label-md text-label-md text-primary font-bold">
              {data.responseRate}
            </div>
          </div>
          <div>
            <div className="font-label-sm text-label-sm text-secondary">
              {"Giao dịch xong"}
            </div>
            <div className="font-label-md text-label-md text-on-surface font-bold">
              {"" + formatCurrency(data.completedOrderCountLabel, " đ") + "ơn"}
            </div>
          </div>
        </div>
      </div>
      <div className="p-3.5 rounded-2xl bg-surface-container-low border border-secondary-container/60 stitch-space-y-2.5">
        <div className="flex items-center gap-2 text-primary font-label-md text-label-md font-bold">
          <Icon name="verified" className="text-[18px]" />
          {" Bảo chứng giao dịch "}
        </div>
        <div className="stitch-space-y-2 font-body-sm text-body-sm text-secondary">
          <div className="flex items-start gap-2">
            <Icon
              name="lock"
              className="text-primary text-[16px] mt-0.5 shrink-0"
            />
            <span>
              <strong>{"Giữ tiền 48h:"}</strong>
              {
                " Tiền chưa chuyển cho người bán cho tới khi mom kiểm tra ưng ý."
              }
            </span>
          </div>
          <div className="flex items-start gap-2">
            <Icon
              name="schedule"
              className="text-primary text-[16px] mt-0.5 shrink-0"
            />
            <span>
              <strong>{"Giao hẹn giờ:"}</strong>
              {" Shipper giao theo đúng giấc ngủ và cữ sữa của bé."}
            </span>
          </div>
          <div className="flex items-start gap-2">
            <Icon
              name="cleaning_services"
              className="text-primary text-[16px] mt-0.5 shrink-0"
            />
            <span>
              <strong>{"Tiệt trùng chuẩn:"}</strong>
              {" Hỗ trợ túi bọc màng khí chống khuẩn trước khi giao."}
            </span>
          </div>
        </div>
      </div>
      <div className="p-3.5 rounded-2xl bg-surface-container-lowest border border-secondary-container/60 stitch-space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-label-md text-label-md text-on-surface font-bold">
            {"Ảnh & Video đã gửi"}
          </span>
          <span className="font-label-sm text-label-sm text-primary font-semibold cursor-pointer hover:underline">
            {"Xem " + String(data.sharedMediaCountLabel) + " ảnh"}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {attachments.map((attachment, index) => (
            <button
              key={index}
              aria-label={"Xem tệp " + attachment.alt}
              data-demo-action="view-media"
              data-demo-id={attachment.image}
              className="aspect-square rounded-lg overflow-hidden bg-surface-container"
            >
              {attachment.image.startsWith("data:video") ? (
                <video
                  className="w-full h-full object-cover"
                  src={attachment.image}
                />
              ) : (
                <img
                  className="w-full h-full object-cover"
                  src={attachment.image}
                  alt={attachment.alt}
                />
              )}
            </button>
          ))}
        </div>
      </div>
      <div className="pt-2 flex flex-col gap-1.5 font-label-sm text-label-sm">
        <button
          className="w-full py-2 px-3 rounded-xl bg-surface-container hover:bg-secondary-container text-secondary font-medium transition-colors flex items-center justify-center gap-1.5"
          type="button"
          data-demo-action="mute"
        >
          <Icon name="notifications_off" className="text-[16px]" />
          {" Tắt thông báo đoạn chat này "}
        </button>
        <button
          className="w-full py-2 px-3 rounded-xl hover:bg-error-container/40 text-error font-medium transition-colors flex items-center justify-center gap-1.5"
          type="button"
          data-demo-action="report"
        >
          <Icon name="block" className="text-[16px]" />
          {" Chặn hoặc Báo cáo vi phạm "}
        </button>
      </div>
    </aside>
  );
}
