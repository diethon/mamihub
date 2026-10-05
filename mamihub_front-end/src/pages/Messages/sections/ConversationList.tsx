import { useState } from "react";
import { Link } from "react-router";
import type { Conversation, Message, Product, User } from "../../../types";
import { Icon } from "../../../components/common/Icon";
export function ConversationList({
  conversations,
  messages,
  products,
  users,
  userId,
  selectedId,
}: {
  conversations: Conversation[];
  messages: Message[];
  products: Product[];
  users: User[];
  userId: string;
  selectedId: string;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const visible = conversations.filter((conversation) => {
    const product = products.find(
      (product) => product.id === conversation.productId,
    );
    const peer = users.find(
      (user) =>
        user.id !== userId && conversation.participantIds.includes(user.id),
    );
    return (
      (peer?.name + " " + product?.name)
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (filter === "ALL" ||
        (filter === "UNREAD" && conversation.unreadCount > 0) ||
        (filter === "SELLING" && product?.sellerId === userId) ||
        (filter === "BUYING" && product?.sellerId !== userId))
    );
  });
  return (
    <aside className="w-full lg:w-[300px] shrink-0 flex flex-col bg-surface-container-lowest border-r border-secondary-container/50 max-h-72 lg:max-h-none">
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h1 className="font-headline-md text-headline-md font-bold">
            Tin nhắn
          </h1>
          <button
            aria-label="Đánh dấu tất cả đã đọc"
            data-demo-action="mark-read"
          >
            <Icon name="done_all" className="text-[20px] text-primary" />
          </button>
        </div>
        <input
          className="w-full px-3 py-2 rounded-xl bg-surface-container-low text-sm"
          aria-label="Tìm cuộc trò chuyện"
          placeholder="Tìm mẹ, sản phẩm..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="flex gap-1 mt-3 flex-wrap">
          {[
            ["ALL", "Tất cả"],
            ["BUYING", "Mua đồ"],
            ["SELLING", "Bán đồ"],
            ["UNREAD", "Chưa đọc"],
          ].map(([value, label]) => (
            <button
              key={value}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className="rounded-full p-2 text-xs bg-surface-container-low"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-y-auto flex-1">
        {visible.map((conversation) => {
          const product = products.find(
            (product) => product.id === conversation.productId,
          );
          const peer = users.find(
            (user) =>
              user.id !== userId &&
              conversation.participantIds.includes(user.id),
          );
          const last = messages
            .filter((message) => message.conversationId === conversation.id)
            .at(-1);
          return (
            <Link
              key={conversation.id}
              className={`flex items-start gap-3 p-4 ${selectedId === conversation.id ? "bg-secondary-container/40" : "hover:bg-surface-container-low"}`}
              to={`/messages?conversation=${conversation.id}`}
            >
              <img
                className="w-10 h-10 rounded-full object-cover"
                src={peer?.avatar}
                alt={peer?.name ?? "Người dùng"}
              />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm truncate">
                  {peer?.name ?? "Người dùng"}
                  {conversation.unreadCount > 0 && (
                    <span className="ml-2 text-primary">
                      ({conversation.unreadCount})
                    </span>
                  )}
                </p>
                <p className="text-xs text-primary truncate">{product?.name}</p>
                <p className="text-xs text-secondary truncate">
                  {last?.content ?? "Gửi lời chào đầu tiên"}
                </p>
              </div>
            </Link>
          );
        })}
        {!visible.length && (
          <p role="status" className="p-4 text-sm text-secondary">
            Chưa có cuộc trò chuyện phù hợp.
          </p>
        )}
      </div>
    </aside>
  );
}
