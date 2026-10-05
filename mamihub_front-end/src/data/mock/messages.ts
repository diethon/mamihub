import type { Message, Conversation } from "../../types/message";

export const mockMessages: Message[] = [
  {
    id: "message-001",
    conversationId: "conversation-thu-hang",
    senderId: "user-thu-ha",
    content:
      " Chào mom nha! Xe đẩy Aprica bé nhà mình dùng mấy tháng rồi mom? Khung xe và bánh xe còn êm không mom ơi? ",
    sentAt: "2026-10-02T14:26:00+07:00",
    offeredPrice: 1350000,
  },
  {
    id: "message-002",
    conversationId: "conversation-thu-hang",
    senderId: "user-thu-hang",
    content:
      " Dạ chào mom Bắp nha! Xe bé nhà mình chỉ đẩy đi dạo quanh sảnh chung cư tầm 3 tháng hè thôi mom ạ. Bánh xe xoay 360 độ cực êm ru, đệm Mamolu bảo vệ đầu chống gù nguyên bản chưa hề dính bẩn hay sờn vải gì hết nhé mom. ",
    sentAt: "2026-10-02T14:28:00+07:00",
    readAt: "2026-10-02T14:29:00+07:00",
    attachments: [
      {
        image: "/assets/images/1d56f110267931a8.jpg",
        alt: "Close up view of clean baby stroller wheel mechanism and spotless frame, pristine condition, soft warm lighting",
      },
      {
        image: "/assets/images/dcde904c8380c365.jpg",
        alt: "Close up photograph of soft Mamolu baby head support cushion inside a stroller, pristine clean condition",
      },
    ],
  },
  {
    id: "message-003",
    conversationId: "conversation-thu-hang",
    senderId: "user-thu-ha",
    content:
      " Dạ êm thế thì thích quá nè! Mom ơi xe Aprica có bớt tiền ship về Hà Đông không mom? Mình cọc luôn qua sàn để chiều mom giao nhé. ",
    sentAt: "2026-10-02T14:31:00+07:00",
  },
  {
    id: "message-004",
    conversationId: "conversation-linh-nga",
    senderId: "user-linh-nga",
    content:
      " Máy còn bảo hành không mẹ ơi? Phụ kiện có khay tiệt trùng núm ti không? ",
    sentAt: "2026-10-02T14:42:00+07:00",
  },
  {
    id: "message-005",
    conversationId: "conversation-phuong-thao",
    senderId: "user-phuong-thao",
    content:
      " Đã nhận được đồ rồi mom nhé, vải thơm mềm cưng xỉu luôn! Đã vote 5 sao cho mom nha ",
    sentAt: "2026-10-02T14:00:00+07:00",
  },
  {
    id: "message-006",
    conversationId: "conversation-minh-an",
    senderId: "user-minh-an",
    content: " Bạn có ship cod về Hải Phòng được trong ngày mai không ạ? ",
    sentAt: "2026-10-01T15:00:00+07:00",
  },
];
export const mockConversations: Conversation[] = [
  {
    id: "conversation-thu-hang",
    participantIds: ["user-thu-ha", "user-thu-hang"],
    productId: "product-aprica-karoon",
    updatedAt: "2026-10-02T15:00:00+07:00",
    unreadCount: 0,
    messageIds: ["message-001", "message-002", "message-003"],
  },
  {
    id: "conversation-linh-nga",
    participantIds: ["user-thu-ha", "user-linh-nga"],
    productId: "product-mamalove-cart",
    updatedAt: "2026-10-02T14:42:00+07:00",
    unreadCount: 1,
    messageIds: ["message-004"],
  },
  {
    id: "conversation-phuong-thao",
    participantIds: ["user-thu-ha", "user-phuong-thao"],
    productId: "product-nous-profile",
    updatedAt: "2026-10-02T14:00:00+07:00",
    unreadCount: 0,
    messageIds: ["message-005"],
  },
  {
    id: "conversation-minh-an",
    participantIds: ["user-thu-ha", "user-minh-an"],
    productId: "product-review-002",
    updatedAt: "2026-10-01T15:00:00+07:00",
    unreadCount: 0,
    messageIds: ["message-006"],
  },
];
