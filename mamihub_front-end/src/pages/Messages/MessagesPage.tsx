import { useDemo } from "../../context/DemoContext";
import { Link, useSearchParams } from "react-router";
import { ConversationList } from "./sections/ConversationList";
import { Conversation } from "./sections/Conversation";
import { mockConversationSellerData } from "../../data/mock/messagesViews";
import { Icon } from "../../components/common/Icon";
import { ConversationSeller } from "./sections/ConversationSeller";
export function MessagesPage() {
  const { state, user, mode } = useDemo();
  const [params] = useSearchParams();
  if (mode === 'api') return <main className="pt-28 px-margin pb-16"><h1 className="text-2xl font-semibold">Tin nhắn</h1><p className="mt-4">Chat chưa khả dụng trong MVP.</p><Link className="text-primary underline" to="/products">Quay lại khám phá</Link></main>;
  const conversations = state.conversations.filter((conversation) =>
    conversation.participantIds.includes(user?.id ?? ""),
  );
  const conversation =
    conversations.find(
      (conversation) => conversation.id === params.get("conversation"),
    ) ?? conversations[0];
  const product = state.products.find(
    (product) => product.id === conversation?.productId,
  );
  const peer = state.users.find(
    (person) =>
      person.id !== user?.id &&
      conversation?.participantIds.includes(person.id),
  );
  const messages = state.messages.filter(
    (message) => message.conversationId === conversation?.id,
  );
  const seller = {
    ...mockConversationSellerData,
    sellerName: peer?.name ?? "",
    sellerAvatar: peer?.avatar ?? "",
    sellerAvatarAlt: peer?.name ?? "",
    sellerRating: peer?.rating ?? 0,
    sharedMediaCountLabel: messages.reduce(
      (sum, message) => sum + (message.attachments?.length ?? 0),
      0,
    ),
  };
  if (!user)
    return (
      <main className="pt-36 px-margin">
        <Link className="text-primary underline" to="/login">
          Đăng nhập để xem tin nhắn demo
        </Link>
      </main>
    );
  return (
    <main className="w-full pt-28 bg-surface">
      <div className="flex flex-col w-full">
        <div className="max-w-[1240px] w-full mx-auto px-margin py-space-md">
          <div className="flex items-center justify-between pb-3 text-secondary">
            <div className="flex items-center gap-2 font-label-md text-label-md">
              <Icon name="forum" className="text-[18px] text-primary" />
              <span className="hover:text-primary cursor-pointer transition-colors">
                {"Hộp thư kết nối mẹ bỉm"}
              </span>
              <span className="text-outline-variant">{"/"}</span>
              <span className="text-on-surface font-semibold">
                {"Trao đổi mua bán"}
              </span>
              <span className="text-outline-variant">{"/"}</span>
              <span className="text-primary font-bold">
                {peer?.name ?? "Tin nhắn"}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                {" Hệ thống bảo vệ giao dịch Mamihub 24/7 đang kích hoạt "}
              </span>
            </div>
          </div>
          <div className="w-full bg-surface-container-lowest rounded-[20px] shadow-[0_4px_24px_rgba(241,120,153,0.08)] overflow-hidden flex flex-col lg:flex-row h-[790px]">
            <ConversationList
              conversations={conversations}
              messages={state.messages}
              products={state.products}
              users={state.users}
              userId={user.id}
              selectedId={conversation?.id ?? ""}
            />
            {conversation && product && peer ? (
              <Conversation
                key={conversation.id}
                conversation={conversation}
                messages={messages}
                product={product}
                peer={peer}
                userId={user.id}
              />
            ) : (
              <div role="status" className="flex-1 p-space-lg">
                Chọn sản phẩm và nhắn người bán để bắt đầu.
              </div>
            )}
            {peer && (
              <ConversationSeller
                data={seller}
                attachments={messages.flatMap(
                  (message) => message.attachments ?? [],
                )}
              />
            )}
          </div>
          <div className="mt-3 flex flex-col sm:flex-row items-center justify-between text-secondary font-body-sm text-body-sm px-2 gap-2">
            <div className="flex items-center gap-2">
              <Icon name="favorite" className="text-primary text-[18px]" />
              <span>
                {
                  "Mamihub đồng hành xây dựng cộng đồng sẻ chia đồ dùng mẹ và bé văn minh, tiết kiệm và yêu thương."
                }
              </span>
            </div>
            <div className="flex items-center gap-4 font-label-sm text-label-sm">
              <a
                className="hover:text-primary transition-colors"
                href="#"
                data-demo-action="info"
              >
                {"Quy chuẩn đồ thanh trùng"}
              </a>
              <a
                className="hover:text-primary transition-colors"
                href="#"
                data-demo-action="info"
              >
                {"Quy trình hoàn tiền 48h"}
              </a>
              <a
                className="hover:text-primary transition-colors"
                href="#"
                data-demo-action="info"
              >
                {"Hotline Mẹ Bé sản phẩm"}
              </a>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
