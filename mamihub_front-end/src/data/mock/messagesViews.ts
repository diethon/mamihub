import { mockReferenceTime } from "./feeds";
import { requireMessage, requireProduct, requireUser } from "./selectors";
import type {
  MessagesPageData,
  ConversationListData,
  ConversationData,
  ConversationSellerData,
} from "../../types/screens";

export const mockMessagesPageData: MessagesPageData = {
  thuHang: requireUser("user-thu-hang"),
};

export const mockConversationListData: ConversationListData = {
  referenceTime: mockReferenceTime,
  unreadCountLabel: 3,
  buyingCountLabel: 2,
  sellingCountLabel: 3,
  thuHangAvatarDescription:
    "Warm portrait of a smiling young Asian mother wearing a cozy pink knit cardigan holding baby toys, soft studio natural light, mother baby community",
  thuHangAvatar: "/assets/images/0ed9227932b659ed.jpg",
  thuHangAvatarAlt:
    "Warm portrait of a smiling young Asian mother wearing a cozy pink knit cardigan holding baby toys, soft studio natural light, mother baby community",
  thuHangName: "Mẹ Thu Hằng",
  thuHangPreviewAt: "2026-10-02T08:00:00.000Z",
  thuHangSubject: "Bé Bắp · Xe Aprica Karoon Air",
  thuHangPreview:
    " Mom ơi xe Aprica có bớt tiền ship về Hà Đông không mom? Mình chuyển cọc luôn nha ",
  strollerThumbnailDescription:
    "Lightweight luxury pink baby stroller standing in a bright nursery setting, delicate warm tones, Japanese minimalist design",
  strollerThumbnail: "/assets/images/9c938655f1dc05ec.jpg",
  strollerThumbnailAlt:
    "Lightweight luxury pink baby stroller standing in a bright nursery setting, delicate warm tones, Japanese minimalist design",
  linhNgaAvatarDescription:
    "Portrait of a friendly Vietnamese mother wearing light cream pastel clothes, cozy home environment, soft warm background",
  linhNgaAvatar: "/assets/images/86bda87b9281e56b.jpg",
  linhNgaAvatarAlt:
    "Portrait of a friendly Vietnamese mother wearing light cream pastel clothes, cozy home environment, soft warm background",
  linhNgaName: "Mẹ Linh Nga (Bé Sữa)",
  linhNgaPreviewAt: "2026-10-02T07:42:00.000Z",
  linhNgaSubject: "Hỏi máy hâm sữa Mamalove",
  linhNgaPreview:
    " Máy còn bảo hành không mẹ ơi? Phụ kiện có khay tiệt trùng núm ti không? ",
  linhNgaUnread: 1,
  phuongThaoAvatarDescription:
    "Close up gentle portrait of a mother with subtle smile, cozy natural setting with soft sunlight",
  phuongThaoAvatar: "/assets/images/b8d43c2ae7e8eeac.jpg",
  phuongThaoAvatarAlt:
    "Close up gentle portrait of a mother with subtle smile, cozy natural setting with soft sunlight",
  phuongThaoName: "Mẹ Phương Thảo (Cầu Giấy)",
  phuongThaoPreviewAt: "2026-10-02T07:00:00.000Z",
  phuongThaoSubject: "Set 5 bodysuit sợi tre Organic",
  phuongThaoPreview:
    " Đã nhận được đồ rồi mom nhé, vải thơm mềm cưng xỉu luôn! Đã vote 5 sao cho mom nha ",
  bodySuitThumbnailDescription:
    "Folded organic baby clothes with bear pattern neatly laid on clean linen table with small baby bib",
  bodySuitThumbnail: "/assets/images/1132899e9a18cc76.jpg",
  bodySuitThumbnailAlt:
    "Folded organic baby clothes with bear pattern neatly laid on clean linen table with small baby bib",
  minhAnAvatarDescription:
    "Portrait of an elegant young mom in a comfortable pastel pink sweater holding a baby book",
  minhAnAvatar: "/assets/images/468ab4fb84d9612d.jpg",
  minhAnAvatarAlt:
    "Portrait of an elegant young mom in a comfortable pastel pink sweater holding a baby book",
  minhAnName: "Mẹ Minh An (Bé Ken)",
  minhAnPreviewAt: "2026-10-01T08:00:00.000Z",
  minhAnSubject: "Nôi rung tự động Mastela",
  minhAnPreview: " Bạn có ship cod về Hải Phòng được trong ngày mai không ạ? ",
};

export const mockConversationData: ConversationData = {
  firstMessage: requireMessage("message-001"),
  secondMessage: requireMessage("message-002"),
  thirdMessage: requireMessage("message-003"),
  thuHang: requireUser("user-thu-hang"),
  stroller: requireProduct("product-aprica-karoon"),
  sellerAvatarDescription:
    "Young Asian mother smiling tenderly, bright studio portrait, soft pastel warmth",
  sellerAvatar: "/assets/images/276db8aea113b409.jpg",
  sellerAvatarAlt:
    "Young Asian mother smiling tenderly, bright studio portrait, soft pastel warmth",
  presenceLabel: "Đang hoạt động",
  responseLabel: "Phản hồi < 3 phút",
  sellerLocation: "Hà Đông, Hà Nội",
  strollerImageDescription:
    "High quality Aprica Karoon Air baby stroller in pristine blush pink and beige tone, clean studio shot on linen floor",
  strollerImage: "/assets/images/e1c29f9af0eb1fed.jpg",
  strollerImageAlt:
    "High quality Aprica Karoon Air baby stroller in pristine blush pink and beige tone, clean studio shot on linen floor",
  strollerTitle: " Xe đẩy du lịch gấp gọn Aprica Karoon Air siêu nhẹ 3.9kg ",
  strollerOriginalPrice: 3800000,
  strollerCondition: " Mới 98% · Đã tiệt trùng UV ",
  conversationDateAt: "2026-10-02T14:25:00+07:00",
  firstMessageAvatarDescription:
    "Avatar profile of a mother wearing soft pink attire, bright ambient lighting",
  firstMessageAvatar: "/assets/images/e20a283bc698f208.jpg",
  firstMessageAvatarAlt:
    "Avatar profile of a mother wearing soft pink attire, bright ambient lighting",

  offerSavings: 100000,

  wheelPhotoDescription:
    "Close up view of clean baby stroller wheel mechanism and spotless frame, pristine condition, soft warm lighting",
  wheelPhoto: "/assets/images/1d56f110267931a8.jpg",
  wheelPhotoAlt:
    "Close up view of clean baby stroller wheel mechanism and spotless frame, pristine condition, soft warm lighting",
  cushionPhotoDescription:
    "Close up photograph of soft Mamolu baby head support cushion inside a stroller, pristine clean condition",
  cushionPhoto: "/assets/images/dcde904c8380c365.jpg",
  cushionPhotoAlt:
    "Close up photograph of soft Mamolu baby head support cushion inside a stroller, pristine clean condition",

  thirdMessageAvatarDescription:
    "Warm mother portrait in gentle indoor setting",
  thirdMessageAvatar: "/assets/images/857b29fe5fa1cdf7.jpg",
  thirdMessageAvatarAlt: "Warm mother portrait in gentle indoor setting",

  shippingQuickReply: " Hỗ trợ freeship Hà Đông mom nhé ",
  sanitizationQuickReply: " Xe đã tiệt trùng UV sẵn sàng giao ",
  checkoutQuickReply: " Mom cứ đặt đơn Mamihub là shipper lấy ngay ",
  giftQuickReply: " Tặng kèm màn che chống bụi cho bé ",
  draftMessage:
    "Dạ được mom nha, mình hỗ trợ freeship Hà Đông và gửi tặng thêm màn chống muỗi cho bé Bắp nhé!",
};

export const mockConversationSellerData: ConversationSellerData = {
  sellerAvatarDescription:
    "Warm mother portrait in gentle indoor setting, soft pastel warmth",
  sellerAvatar: "/assets/images/6ad58a3acb8827f5.jpg",
  sellerAvatarAlt:
    "Warm mother portrait in gentle indoor setting, soft pastel warmth",
  sellerName: "Mẹ Thu Hằng",
  sellerBio: "Mẹ bé Bắp (7 tháng tuổi)",
  sellerRating: 5,
  sellerReviewCountLabel: 24,
  responseRate: "99%",
  completedOrderCountLabel: 16,
  sharedMediaCountLabel: 4,
  wheelPhotoDescription: "Baby stroller wheel detailing",
  wheelPhoto: "/assets/images/5ac96ad09853ca5a.jpg",
  wheelPhotoAlt: "Baby stroller wheel detailing",
  cushionPhotoDescription: "Stroller cushion head support closeup",
  cushionPhoto: "/assets/images/8f83beb88e85e5ef.jpg",
  cushionPhotoAlt: "Stroller cushion head support closeup",
  foldPhotoDescription: "Stroller folded mechanism showing compact size",
  foldPhoto: "/assets/images/e3ca405d12532fed.jpg",
  foldPhotoAlt: "Stroller folded mechanism showing compact size",
  additionalPhotoCountLabel: 2,
};
