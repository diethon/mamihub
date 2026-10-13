export const CONTACT_POLICY_VERSION = 'mamihub-transaction-contact-v1';

export type PurchaseRequestStatus =
  | 'PENDING'
  | 'REJECTED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'ACCEPTED';

export type DeliveryMethod = 'SELLER_DELIVERY' | 'MANUAL_CARRIER';

export type CollectorType = 'SELLER' | 'CARRIER';

export interface CollectionTerms {
  collector: CollectorType;
  sellerAdvancesShipping: true;
  buyerPaysConfirmedTotal: true;
  carrierCodSupportedDeclared?: boolean;
}

export interface QuoteFinancials {
  subtotal: number;
  discountAmount: 0;
  total: number;
}

export interface QuoteDetails {
  deliveryMethod: DeliveryMethod;
  requiresDeliveryAddress: boolean;
  shippingFee: number;
  collectionTerms: CollectionTerms | null;
  subtotal: number;
  discountAmount: 0;
  total: number;
}

export interface DeliveryArea {
  provinceCode: string | null;
  wardCode: string | null;
}

export interface PurchaseRequestProduct {
  id: string;
  name: string;
  image: string;
}

export interface PurchaseRequestActions {
  cancel?: boolean;
  confirm?: boolean;
  quote?: boolean;
  reject?: boolean;
}

export interface PurchaseRequest {
  id: string;
  product: PurchaseRequestProduct;
  quantity: number;
  unitPrice: number;
  status: PurchaseRequestStatus;
  createdAt: string; // ISO date
  expiresAt: string; // ISO date
  effectiveExpired: boolean;
  version: number;
  quoteRevision: number;
  quoteFingerprint: string | null;
  quote: QuoteDetails | null;
  buyerConfirmed: boolean;
  confirmationRequired: boolean;
  deliveryArea: DeliveryArea;
  actions: PurchaseRequestActions;
}

export interface CreatePurchaseRequestInput {
  listingId: string;
  quantity: number;
  requestKey: string;
  selectionId: string;
  selectionVersion: number;
  recipientKind: 'SELF';
  selfDeclared: true;
  consentGiven: true;
  policyVersion: typeof CONTACT_POLICY_VERSION;
  deliveryAddressId?: string;
}

export interface RevisionBaseInput {
  expectedVersion: number;
  expectedQuoteRevision: number;
}

export interface SellerQuoteInput extends RevisionBaseInput {
  deliveryMethod: DeliveryMethod;
  requiresDeliveryAddress: boolean;
  shippingFee: number;
  collectionTerms: CollectionTerms;
  selectionId: string;
  selectionVersion: number;
  consentGiven: true;
  policyVersion: typeof CONTACT_POLICY_VERSION;
}

export interface BuyerConfirmInput extends RevisionBaseInput {
  expectedQuoteFingerprint: string;
  expectedSelectionId: string;
  expectedSelectionVersion: number;
  confirmationGiven: true;
  policyVersion: typeof CONTACT_POLICY_VERSION;
}

export interface BuyerSelectionInput extends RevisionBaseInput {
  selectionId: string;
  selectionVersion: number;
  deliveryAddressId?: string;
  recipientKind: 'SELF';
  selfDeclared: true;
  consentGiven: true;
  policyVersion: typeof CONTACT_POLICY_VERSION;
}

export interface WithdrawConsentInput extends RevisionBaseInput {
  target: 'CONTACT' | 'CONFIRMATION';
}

export type SellerRejectInput = RevisionBaseInput;

export interface PurchaseRequestListResponse {
  items: PurchaseRequest[];
  total: number;
  page: number;
  limit: number;
}

export interface ContactPayload {
  name: string;
  phone: string;
  requiresDeliveryAddress: boolean;
  deliveryAddress?: string;
  instructions?: string;
}

export interface PrivateContactSelection {
  id: string;
  version: number;
  kind: 'BUYER_DELIVERY' | 'SELLER_HANDOVER';
  boundRequestId: string | null;
  createdAt?: string;
}

export interface ContactStagingAdapter {
  stageSelection(
    actorId: string,
    requestId: string,
    side: 'buyer' | 'seller',
    payload: ContactPayload,
    addressId?: string
  ): Promise<PrivateContactSelection>;
  getOwnSelection(
    actorId: string,
    selectionId: string
  ): Promise<PrivateContactSelection | null>;
}
