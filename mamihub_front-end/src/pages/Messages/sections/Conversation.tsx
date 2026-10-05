import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import type { Conversation, Message, Product, User } from "../../../types";
import { useDemo } from "../../../context/DemoContext";
import { Icon } from "../../../components/common/Icon";
import { formatCurrency } from "../../../utils/formatCurrency";
import { formatTime } from "../../../utils/formatDate";

export function Conversation({
  conversation,
  messages,
  product,
  peer,
  userId,
}: {
  conversation: Conversation;
  messages: Message[];
  product: Product;
  peer: User;
  userId: string;
}) {
  const { sendMessage, state } = useDemo();
  const [text, setText] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);
  const blocked = state.blocked.includes(conversation.id);
  const send = () => {
    if (!text.trim()) return;
    sendMessage(conversation.id, text);
    setText("");
  };
  return (
    <section className="flex-1 min-w-0 flex flex-col h-full border-r border-secondary-container/50 bg-surface-container-lowest">
      <div className="p-4 border-b border-secondary-container/50 flex items-center justify-between gap-2">
        <div className="flex gap-3 items-center">
          <img
            className="w-10 h-10 rounded-full object-cover"
            src={peer.avatar}
            alt={peer.name}
          />
          <div>
            <h2 className="font-title-sm text-title-sm font-bold">
              {peer.name}
            </h2>
            <p className="font-body-sm text-body-sm text-secondary">
              {blocked ? "Đã chặn trong demo" : "Trao đổi trong bản demo"}
            </p>
          </div>
        </div>
        <div className="flex gap-1">
          <button
            aria-label="Gọi người bán"
            className="p-2 text-secondary"
            data-demo-action="info"
          >
            <Icon name="phone_in_talk" className="text-[20px]" />
          </button>
          <button
            aria-label="Xem khu vực người bán"
            className="p-2 text-secondary"
            data-demo-action="info"
          >
            <Icon name="pin_drop" className="text-[20px]" />
          </button>
          <button
            aria-label="Chặn hoặc báo cáo"
            className="p-2 text-secondary"
            data-demo-action="report"
          >
            <Icon name="flag" className="text-[20px]" />
          </button>
        </div>
      </div>
      <div className="m-3 p-3 bg-surface-container-low rounded-xl flex items-start gap-3">
        <Link to={`/products/${product.slug}`}>
          <img
            className="w-16 h-16 object-cover rounded-xl"
            src={product.images[0]}
            alt={product.imageAlt}
          />
        </Link>
        <div className="flex-1 min-w-0">
          <Link
            className="font-semibold text-sm line-clamp-1"
            to={`/products/${product.slug}`}
          >
            {product.name}
          </Link>
          <p className="text-primary font-semibold text-sm">
            {formatCurrency(product.price)}
          </p>
          <div className="flex gap-2 mt-1">
            <button className="text-xs text-primary" data-demo-action="offer">
              Trả giá
            </button>
            <button
              className="text-xs text-primary"
              data-demo-action="buy"
              data-demo-id={product.id}
            >
              Chốt đơn & Tạo đơn Mamihub
            </button>
          </div>
        </div>
      </div>
      <div
        className="flex-1 overflow-y-auto p-4 stitch-space-y-4"
        aria-label="Nội dung cuộc trò chuyện"
      >
        {!messages.length && (
          <p role="status" className="text-sm text-secondary text-center">
            Chưa có tin nhắn. Gửi lời chào tới người bán nhé!
          </p>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.senderId === userId ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl p-3 ${message.senderId === userId ? "bg-secondary-container" : "bg-surface-container-low"}`}
            >
              <p className="font-body-sm text-body-sm whitespace-pre-wrap break-words">
                {message.content}
              </p>
              {message.attachments?.map((attachment, index) =>
                attachment.image.startsWith("data:video") ? (
                  <video
                    key={index}
                    className="max-h-56 rounded-xl mt-2"
                    src={attachment.image}
                    controls
                  />
                ) : (
                  <img
                    key={index}
                    className="max-h-56 rounded-xl mt-2 object-cover"
                    src={attachment.image}
                    alt={attachment.alt}
                  />
                ),
              )}
              {message.offeredPrice !== undefined && (
                <div className="mt-2 p-2 bg-surface-container-lowest rounded-xl">
                  <p className="text-sm font-semibold">
                    Giá đề nghị: {formatCurrency(message.offeredPrice)}
                  </p>
                  {message.senderId !== userId && (
                    <div className="flex gap-3 mt-2">
                      <button
                        className="text-sm text-secondary"
                        data-demo-action="offer-reject"
                      >
                        Từ chối
                      </button>
                      <button
                        className="text-sm text-primary"
                        data-demo-action="offer-accept"
                      >
                        Đồng ý giá này
                      </button>
                    </div>
                  )}
                </div>
              )}
              <p className="mt-1 text-[12px] text-secondary text-right">
                {formatTime(message.sentAt)}
              </p>
            </div>
          </div>
        ))}
        <div ref={bottom} />
      </div>
      <div className="px-3 py-2 flex gap-2 overflow-x-auto">
        {[
          "Mom có freeship không?",
          "Đồ đã được vệ sinh chưa mom?",
          "Mình muốn chốt đơn qua Mamihub",
          "Mom có tặng kèm phụ kiện không?",
        ].map((reply) => (
          <button
            key={reply}
            className="px-3 py-1 rounded-full bg-surface-container-low text-secondary text-xs whitespace-nowrap"
            disabled={blocked}
            onClick={() => {
              sendMessage(conversation.id, reply);
            }}
          >
            {reply}
          </button>
        ))}
      </div>
      <form
        className="p-3.5 bg-surface-bright border-t border-secondary-container/50 flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <button
          type="button"
          aria-label="Gửi ảnh"
          className="p-2 text-secondary"
          disabled={blocked}
          data-demo-action="photo"
        >
          <Icon name="photo_camera" className="text-[22px]" />
        </button>
        <button
          type="button"
          aria-label="Gửi video"
          className="p-2 text-secondary"
          disabled={blocked}
          data-demo-action="video"
        >
          <Icon name="videocam" className="text-[22px]" />
        </button>
        <button
          type="button"
          aria-label="Gửi voucher demo"
          className="p-2 text-secondary"
          disabled={blocked}
          onClick={() => sendMessage(conversation.id, "Mã ưu đãi demo: MAMI50")}
        >
          <Icon name="confirmation_number" className="text-[22px]" />
        </button>
        <input
          aria-label="Tin nhắn"
          className="flex-1 min-w-0 px-4 py-2.5 bg-surface-container-low rounded-xl font-body-md text-body-md border border-secondary-container outline-none"
          value={text}
          onChange={(event) => setText(event.target.value)}
          disabled={blocked}
          placeholder="Nhập tin nhắn tâm tình cùng mom..."
        />
        <button
          aria-label="Gửi tin nhắn"
          disabled={blocked || !text.trim()}
          className="w-11 h-11 rounded-xl bg-action text-on-primary flex items-center justify-center disabled:opacity-40"
          type="submit"
        >
          <Icon name="send" className="text-[20px]" />
        </button>
      </form>
    </section>
  );
}
