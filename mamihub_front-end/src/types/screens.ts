import type { CartItem } from "./cart";
import type { OrderItem } from "./order";
import type { Order, Shipment, ShippingAddress } from "./order";
import type { Courier, Inspection } from "./inspection";
import type { Message } from "./message";
import type { Review } from "./review";
import type { ListingDraft } from "./listingDraft";
import type { ProfileSummary } from "./profile";
import type { Product } from "./product";
import type { User } from "./user";
import type { OrderTotals } from "./cart";

/** Named presentation snapshots preserve the approved Stitch screen content. */
export interface CartPageData {
  cartDescription: string;
  combinedShippingLocation: string;
  shippingSavings: number;
  readyItems: string;
}

export interface CartLeftColumnData {
  selectionCount: number;
  thuHang: User;
  thuHangRating: string;
  thuHangReviewCount: number;
  thuHangLocation: string;
  sellerDiscountAmount1: number;
  sellerDiscountAmount2: number;
  thuHangChatLabel: string;
  strollerImageAlt: string;
  stroller: Product;
  strollerDiscount: number;
  strollerTitle: string;
  strollerCondition: string;
  strollerSanitization: string;
  strollerOriginalPrice: number;
  strollerStock: string;
  strollerItem: CartItem;
  maiAnhAvatarAlt: string;
  maiAnhAvatar: string;
  maiAnhName: string;
  maiAnhRating: string;
  maiAnhLocation: string;
  maiAnhResponse: string;
  maiAnhChatLabel: string;
  bodySuitImageAlt: string;
  bodySuit: Product;
  bodySuitDiscount: number;
  bodySuitCondition: string;
  bodySuitVariant: string;
  bodySuitItem: CartItem;
  warmerImageAlt: string;
  warmer: Product;
  warmerDiscount: number;
  warmerWarranty: string;
  warmerAccessories: string;
  warmerItem: CartItem;
}

export interface CartRightColumnData {
  parcelCount: number;
  subtotalLabel: string;
  totals: OrderTotals;
  checkoutLabel: string;
}

export interface CartCrossSellRecommendationSectionData {
  nearbyAreaDescription: string;
}

export interface CheckoutAShippingAddressSectionData {
  address: ShippingAddress;
  addressLabel: string;
  quietHoursLabel: string;
  deliveryInstructions: string;
}

export interface CheckoutBPackagesByMotherSplitData {
  parcelCountLabel: number;
  thuHangAvatarDescription: string;
  thuHangAvatar: string;
  thuHangAvatarAlt: string;
  thuHang: User;
  thuHangRating: string;
  thuHangLocation: string;
  strollerImageDescription: string;
  strollerImage: string;
  strollerImageAlt: string;
  strollerTitle: string;
  strollerCondition: string;
  strollerSanitization: string;
  strollerAccessories: string;
  stroller: Product;
  strollerItem: CartItem;
  expressService: string;
  expressEstimateAt: string;
  expressEstimateEndAt: string;
  expressFee: number;
  maiAnhAvatarDescription: string;
  maiAnhAvatar: string;
  maiAnhAvatarAlt: string;
  maiAnhName: string;
  maiAnhRating: string;
  maiAnhLocation: string;
  bodySuitImageDescription: string;
  bodySuitImage: string;
  bodySuitImageAlt: string;
  bodySuitTitle: string;
  bodySuitCondition: string;
  bodySuitSize: string;
  bodySuit: Product;
  bodySuitItem: CartItem;
  warmerImageDescription: string;
  warmerImage: string;
  warmerImageAlt: string;
  warmerTitle: string;
  warmerCondition: string;
  warmerTemperature: string;
  warmer: Product;
  warmerItem: CartItem;
  standardService: string;
  standardEstimateAt: string;
  standardEstimateEndAt: string;
  standardFee: number;
  shippingDiscountLabel: number;
}

export interface CheckoutSummaryData {
  itemCountLabel: number;
  totals: OrderTotals;
  shippingLabel: string;
  voucherLabel: string;
  submitLabel: number;
}

export interface CheckoutCPaymentMethodsData {
  escrowMethod: string;
  codMethod: string;
  cardMethod: string;
}

export interface CheckoutPageData {
  sealFee: number;
}

export interface OrderSummaryData {
  itemCountLabel: number;
  subtotalLabel: string;
  totals: OrderTotals;
  shippingLabel: string;
}

export interface OrderTrackingSuccessHeaderCardData {
  order: Order;
  sellerAcknowledgement: string;
}

export interface OrderTrackingShippingBabySleepProtectionData {
  address: ShippingAddress;
  paymentMethod: string;
  totals: OrderTotals;
  paymentStatus: string;
  quietHoursLabel: string;
  deliveryInstructions: string;
}

export interface OrderTrackingMultiSellerShipmentsTrackingData {
  expressShipment: Shipment;
  standardShipment: Shipment;
  parcelHeading: string;
  parcelDescription: string;
  parcelCountLabel: number;
  thuHangInitials: string;
  thuHang: User;
  thuHangRating: string;
  thuHangLocation: string;
  expressParcelLabel: string;
  expressService: string;
  expressEstimateAt: string;
  expressEstimateEndAt: string;
  expressConfirmedDescription: string;
  expressProcessingSeller: string;
  expressProcessingActivity: string;
  expressPackingDescription: string;
  expressPickupDescription: string;
  expressDeliveryEndAt: string;
  expressDeliveryDescription: string;
  strollerImageAlt: string;
  stroller: Product;
  strollerCondition: string;
  strollerSanitization: string;
  strollerTitle: string;
  strollerItem: OrderItem;
  maiAnhInitials: string;
  maiAnhName: string;
  maiAnhBadge: string;
  maiAnhLocation: string;
  maiAnhChatLabel: string;
  standardParcelLabel: string;
  standardService: string;
  standardEstimateAt: string;
  standardEstimateEndAt: string;
  standardConfirmedDescription: string;
  standardProcessingSeller: string;
  standardPackaging: string;
  standardPackingDescription: string;
  standardPickupDescription: string;
  standardDeliveryDescription: string;
  standardItemCountLabel: number;
  bodySuitImageAlt: string;
  bodySuit: Product;
  bodySuitCondition: string;
  bodySuitSize: string;
  bodySuitTitle: string;
  bodySuitItem: OrderItem;
  warmerImageAlt: string;
  warmer: Product;
  warmerCondition: string;
  warmerWarranty: string;
  warmerTitle: string;
  warmerItem: OrderItem;
}

export interface InspectionTopHeroEscrowBannerBreadcrumbData {
  inspection: Inspection;
  orderLabel: string;
}

export interface InspectionPageData {
  courier: Courier;
  inspection: Inspection;
  successDescription: number;
  inspectionStatus: string;
  parcelLabel: string;
  courierService: string;
  deliveryCompliance: string;
  sealPhotoDescription: string;
  sealPhoto: string;
  sealPhotoAlt: string;
  exteriorPhotoAlt: string;
  exteriorPhoto: string;
  foldPhotoDescription: string;
  foldPhoto: string;
  foldPhotoAlt: string;
  sellerAvatarDescription: string;
  sellerAvatar: string;
  sellerAvatarAlt: string;
  thuHang: User;
  sellerRating: string;
  sellerLocation: string;
  sellerSupportLabel: string;
  strollerImageAlt: string;
  stroller: Product;
  strollerTitle: string;
  strollerVariant: string;
  strollerAge: string;
  strollerPackaging: string;
  escrowAmount: number;
  escrowReleaseDescription: string;
}

export interface InspectionSummaryData {
  escrowSellerDescription: string;
  subtotalLabel: string;
  subtotal: number;
  shipping: number;
  shippingDiscount: number;
  inspectionFeeLabel: number;
  total: number;
  paymentMethod: string;
  courierReviewLabel: string;
  sellerReviewLabel: string;
}

export interface InspectionInteractiveCoInspectionChecklistCardData {
  criteriaCountDescription: number;
  criteriaProgressLabel: string;
}

export interface ProductDetailPageData {
  categoryLabel: string;
  breadcrumbTitle: string;
  viewerCountLabel: number;
  listingCodeLabel: string;
}

export interface ProductDetailRightColumnData {
  conditionLabel: string;
  location: string;
  product: Product;
  brandDescription: string;
  discount: number;
  sellerAvatarDescription: string;
  sellerAvatar: string;
  sellerAvatarAlt: string;
  sellerName: string;
  sellerRating: string;
  sellerBio: string;
  sellerResponse: string;
  sellerChatLabel: string;
}

export interface ProductDetailLeftColumnData {
  referenceTime: string;
  firstReviewProduct: Product;
  secondReviewProduct: Product;
  firstReview: Review;
  secondReview: Review;
  mainImageAlt: string;
  product: Product;
  photoAuthenticity: string;
  sanitization: string;
  galleryCountLabel: string;
  overviewImageAlt: string;
  fabricImageDescription: string;
  fabricImage: string;
  fabricImageAlt: string;
  wheelImageDescription: string;
  wheelImage: string;
  wheelImageAlt: string;
  foldImageDescription: string;
  foldImage: string;
  foldImageAlt: string;
  approvedAt: string;
  exteriorCondition: string;
  exteriorInspection: string;
  frameCondition: string;
  frameInspection: string;
  sanitizationMethod: string;
  sanitizationInspection: string;
  accessoryCondition: string;
  accessoryInspection: string;
  sellerStoryTitle: string;
  sellerStoryIntro: string;
  sellerStoryWeight: string;
  sellerStoryTravel: string;
  sellerStoryConclusion: string;
  cleaningMethod: string;
  householdConditions: string;
  includedGift: string;
  weight: string;
  ageRange: string;
  reclineAngle: string;
  maximumLoad: string;
  foldMechanism: string;
  frameMaterial: string;
  canopyProtection: string;
  foldedDimensions: string;
  sellerReviewsDescription: string;
  sellerRating: number;
  sellerReviewCount: number;
  firstReviewerInitials: string;
  firstReviewerName: string;
  secondReviewerInitials: string;
  secondReviewerName: string;
}

export interface ProductDetailBottomSectionData {
  sellerListingsTitle: string;
  sellerListingsDescription: string;
  sellerListingCountLabel: number;
}

export interface ProfilePageData {
  profile: ProfileSummary;
  purchaseCountLabel: number;
  newOrdersLabel: string;
  favoriteCountLabel: number;
  reviewCountLabel: number;
}

export interface ProfileUserProfileHeaderCardData {
  profile: ProfileSummary;
  maiAnh: User;
  reviewCountLabel: number;
  location: string;
  responseLabel: string;
  activeListingCount: number;
  satisfaction: number;
}

export interface ProfileListingsData {
  allCountLabel: number;
  activeCountLabel: number;
  depositCountLabel: number;
  strollerImageAlt: string;
  stroller: Product;
  strollerCondition: string;
  strollerSanitization: string;
  strollerTitle: string;
  strollerStatus: string;
  strollerDescription: string;
  strollerDiscount: number;
  strollerViewsLabel: string;
  strollerFavoriteCountLabel: number;
  strollerInquiryCountLabel: number;
  warmerImageAlt: string;
  warmer: Product;
  warmerCondition: string;
  warmerWarranty: string;
  warmerTitle: string;
  warmerStatus: string;
  warmerDescription: string;
  warmerDiscount: number;
  warmerViewsLabel: string;
  warmerFavoriteCountLabel: number;
  warmerMessageCountLabel: number;
  bodySuitImageDescription: string;
  bodySuit: Product;
  bodySuitImageAlt: string;
  bodySuitCondition: string;
  bodySuitDeposit: string;
  bodySuitTitle: string;
  bodySuitStatus: string;
  bodySuitDescription: string;
  bodySuitViewsLabel: string;
  bodySuitFavoriteCountLabel: number;
}

export interface ProfileCommunityData {
  referenceTime: string;
  firstReview: Review;
  secondReview: Review;
  unreadCountLabel: number;
  thuHangInitials: string;
  thuHang: User;
  thuHangPreviewAt: string;
  thuHangPreview: string;
  discountOfferLabel: number;
  linhNgaInitials: string;
  linhNgaName: string;
  linhNgaPreviewAt: string;
  linhNgaPreview: string;
  phuongThaoInitials: string;
  phuongThaoName: string;
  phuongThaoPreviewAt: string;
  phuongThaoPreview: string;
  reviewCountLabel: number;
  rating: number;
  satisfaction: number;
  firstReviewerName: string;
  firstReviewProduct: Product;
  secondReviewerName: string;
  secondReviewProduct: Product;
  reuseImpactDescription: string;
}

export interface MessagesPageData {
  thuHang: User;
}

export interface ConversationListData {
  referenceTime: string;
  unreadCountLabel: number;
  buyingCountLabel: number;
  sellingCountLabel: number;
  thuHangAvatarDescription: string;
  thuHangAvatar: string;
  thuHangAvatarAlt: string;
  thuHangName: string;
  thuHangPreviewAt: string;
  thuHangSubject: string;
  thuHangPreview: string;
  strollerThumbnailDescription: string;
  strollerThumbnail: string;
  strollerThumbnailAlt: string;
  linhNgaAvatarDescription: string;
  linhNgaAvatar: string;
  linhNgaAvatarAlt: string;
  linhNgaName: string;
  linhNgaPreviewAt: string;
  linhNgaSubject: string;
  linhNgaPreview: string;
  linhNgaUnread: number;
  phuongThaoAvatarDescription: string;
  phuongThaoAvatar: string;
  phuongThaoAvatarAlt: string;
  phuongThaoName: string;
  phuongThaoPreviewAt: string;
  phuongThaoSubject: string;
  phuongThaoPreview: string;
  bodySuitThumbnailDescription: string;
  bodySuitThumbnail: string;
  bodySuitThumbnailAlt: string;
  minhAnAvatarDescription: string;
  minhAnAvatar: string;
  minhAnAvatarAlt: string;
  minhAnName: string;
  minhAnPreviewAt: string;
  minhAnSubject: string;
  minhAnPreview: string;
}

export interface ConversationData {
  firstMessage: Message;
  secondMessage: Message;
  thirdMessage: Message;
  sellerAvatarDescription: string;
  sellerAvatar: string;
  sellerAvatarAlt: string;
  thuHang: User;
  presenceLabel: string;
  responseLabel: string;
  sellerLocation: string;
  strollerImageDescription: string;
  strollerImage: string;
  strollerImageAlt: string;
  strollerTitle: string;
  stroller: Product;
  strollerOriginalPrice: number;
  strollerCondition: string;
  conversationDateAt: string;
  firstMessageAvatarDescription: string;
  firstMessageAvatar: string;
  firstMessageAvatarAlt: string;
  offerSavings: number;
  wheelPhotoDescription: string;
  wheelPhoto: string;
  wheelPhotoAlt: string;
  cushionPhotoDescription: string;
  cushionPhoto: string;
  cushionPhotoAlt: string;
  thirdMessageAvatarDescription: string;
  thirdMessageAvatar: string;
  thirdMessageAvatarAlt: string;
  shippingQuickReply: string;
  sanitizationQuickReply: string;
  checkoutQuickReply: string;
  giftQuickReply: string;
  draftMessage: string;
}

export interface ConversationSellerData {
  sellerAvatarDescription: string;
  sellerAvatar: string;
  sellerAvatarAlt: string;
  sellerName: string;
  sellerBio: string;
  sellerRating: number;
  sellerReviewCountLabel: number;
  responseRate: string;
  completedOrderCountLabel: number;
  sharedMediaCountLabel: number;
  wheelPhotoDescription: string;
  wheelPhoto: string;
  wheelPhotoAlt: string;
  cushionPhotoDescription: string;
  cushionPhoto: string;
  cushionPhotoAlt: string;
  foldPhotoDescription: string;
  foldPhoto: string;
  foldPhotoAlt: string;
  additionalPhotoCountLabel: number;
}

export interface ListingFormData {
  draft: ListingDraft;
  photoCountLabel: string;
  imageAlt: string;
  product: Product;
  maximumPhotoSize: number;
  remainingPhotosLabel: number;
  titleCharacterCount: number;
  clothingCategoryLabel: string;
  travelCategoryLabel: string;
  feedingCategoryLabel: string;
  toyCategoryLabel: string;
  nutritionCategoryLabel: string;
  motherCategoryLabel: string;
  hygieneCategoryLabel: string;
  newConditionLabel: string;
  likeNewConditionLabel: string;
  goodConditionLabel: string;
  usedConditionLabel: string;
  selectedAgeLabel: string;
  newbornAgeLabel: string;
  olderAgeLabel: string;
  discountLabel: string;
  sanitizationAttribute: string;
  boxAttribute: string;
  cleaningAttribute: string;
  authenticityAttribute: string;
  hanoiOption: string;
  hcmOption: string;
  danangOption: string;
  haiphongOption: string;
  canthoOption: string;
  caugiayOption: string;
  badinhOption: string;
  dongdaOption: string;
  thanhxuanOption: string;
  namtuliemOption: string;
}

export interface ListingPreviewData {
  imageAlt: string;
  product: Product;
  conditionLabel: string;
  sizeLabel: string;
  discountLabel: string;
  descriptionExcerpt: string;
  location: string;
  sanitizationLabel: string;
  sellerAvatarAlt: string;
  sellerAvatar: string;
  sellerName: string;
  sellerRatingLabel: number;
}

export interface ExplorePageData {
  queryLabel: string;
  resultCountLabel: number;
  selectedCategoryLabel: string;
  maximumPriceLabel: number;
  conditionLabel: string;
  rangeLabel: string;
  currentPage: number;
  nextPage: number;
  thirdPage: number;
  lastPage: number;
}

export interface FilterSidebarData {
  travelCategoryLabel: string;
  travelCount: number;
  clothingCategoryLabel: string;
  clothingCount: number;
  equipmentCategoryLabel: string;
  equipmentCount: number;
  feedingCategoryLabel: string;
  feedingCount: number;
  nutritionCategoryLabel: string;
  nutritionCount: number;
  selectedMaximumPrice: number;
  minimumPrice: number;
  maximumPrice: number;
  priceCeilingLabel: number;
  minimumPriceInput: number;
  maximumPriceInput: number;
  newConditionLabel: string;
  likeNewConditionLabel: string;
  goodConditionLabel: string;
  usedConditionLabel: string;
  hanoiLabel: string;
  hcmLabel: string;
  centralRegionLabel: string;
  nationwideLabel: string;
  perfectRatingCount: number;
  highRatingCount: number;
  applyFilterLabel: string;
}

export interface HomeHeroSectionData {
  memberCountLabel: number;
  fiveStarPercentage: number;
}

export interface HomeFlashDealsData {
  countdownHours: number;
  countdownMinutes: number;
  countdownSeconds: number;
}

export interface HomeProductFeedData {
  nearbyListingCountLabel: number;
}

export interface GuestExploreEditorialHeroSectionData {
  memberCountLabel: number;
}

export interface GuestExploreInteractivePersonalizationCardSecondsSurveyData {
  newbornOption: string;
  infantOption: string;
  olderInfantOption: string;
  toddlerOption: string;
  motherOption: string;
  hanoiOption: string;
  hcmOption: string;
  danangOption: string;
  otherLocationOption: string;
  matchingCountLabel: number;
}

export interface GuestExploreMarketplaceShowcaseData {
  listingCountLabel: number;
}
