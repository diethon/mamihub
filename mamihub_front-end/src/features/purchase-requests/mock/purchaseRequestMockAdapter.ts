import {
  CONTACT_POLICY_VERSION,
  type BuyerConfirmInput,
  type BuyerSelectionInput,
  type ContactPayload,
  type ContactStagingAdapter,
  type CreatePurchaseRequestInput,
  type DeliveryMethod,
  type PrivateContactSelection,
  type PurchaseRequest,
  type PurchaseRequestListResponse,
  type SellerQuoteInput,
  type SellerRejectInput,
  type WithdrawConsentInput,
} from '../types';

export class PurchaseRequestConflictError extends Error {
  readonly status = 409;
  constructor(message: string) {
    super(message);
    this.name = 'PurchaseRequestConflictError';
  }
}

export class PurchaseRequestNotFoundError extends Error {
  readonly status = 404;
  constructor(message: string = 'Không tìm thấy yêu cầu mua hàng') {
    super(message);
    this.name = 'PurchaseRequestNotFoundError';
  }
}

export class PurchaseRequestBadRequestError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = 'PurchaseRequestBadRequestError';
  }
}

function computeSyntheticFingerprint(
  requestId: string,
  unitPrice: number,
  quantity: number,
  deliveryMethod: DeliveryMethod,
  shippingFee: number,
  revision: number
): string {
  // Return deterministic 64 lowercase hex string
  const raw = `${requestId}:${unitPrice}:${quantity}:${deliveryMethod}:${shippingFee}:${revision}:${CONTACT_POLICY_VERSION}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash << 5) - hash + raw.charCodeAt(i);
    hash |= 0;
  }
  const hexPart = Math.abs(hash).toString(16).padStart(8, '0');
  return (hexPart.repeat(8)).slice(0, 64);
}

export interface InternalStoreData {
  requests: Map<string, PurchaseRequest>;
  selections: Map<string, PrivateContactSelection & { payload: ContactPayload; ownerId: string }>;
}

const DEFAULT_BUYER_ID = 'buyer-synth-01';
const DEFAULT_SELLER_ID = 'seller-synth-01';

export function createInitialMockData(): InternalStoreData {
  const requests = new Map<string, PurchaseRequest>();
  const selections = new Map<string, PrivateContactSelection & { payload: ContactPayload; ownerId: string }>();

  // 1. Initial selection for buyer
  const buyerSel1: PrivateContactSelection & { payload: ContactPayload; ownerId: string } = {
    id: 'sel-buyer-001',
    version: 1,
    kind: 'BUYER_DELIVERY',
    boundRequestId: 'req-001',
    payload: {
      name: 'Nguyễn Thị Hương (Synthetic)',
      phone: '0901234567',
      requiresDeliveryAddress: true,
      deliveryAddress: 'Số 123 Đường Cầu Giấy, Phường Quan Hoa, Cầu Giấy, Hà Nội',
    },
    ownerId: DEFAULT_BUYER_ID,
  };
  selections.set(buyerSel1.id, buyerSel1);

  const buyerSel2: PrivateContactSelection & { payload: ContactPayload; ownerId: string } = {
    id: 'sel-buyer-002',
    version: 1,
    kind: 'BUYER_DELIVERY',
    boundRequestId: 'req-002',
    payload: {
      name: 'Trần Thu Hà (Synthetic)',
      phone: '0912345678',
      requiresDeliveryAddress: false, // Meeting mode
    },
    ownerId: DEFAULT_BUYER_ID,
  };
  selections.set(buyerSel2.id, buyerSel2);

  const sellerSel1: PrivateContactSelection & { payload: ContactPayload; ownerId: string } = {
    id: 'sel-seller-001',
    version: 1,
    kind: 'SELLER_HANDOVER',
    boundRequestId: 'req-002',
    payload: {
      name: 'Mẹ Bé Shop (Synthetic)',
      phone: '0987654321',
      requiresDeliveryAddress: false,
    },
    ownerId: DEFAULT_SELLER_ID,
  };
  selections.set(sellerSel1.id, sellerSel1);

  // Request 1: PENDING - Needs Seller Quote (Revision 0)
  const req1: PurchaseRequest = {
    id: 'req-001',
    product: {
      id: 'prod-001',
      name: 'Máy hút sữa điện đôi Medela Pump in Style',
      image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=500&auto=format&fit=crop&q=60',
    },
    quantity: 1,
    unitPrice: 1850000,
    status: 'PENDING',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    expiresAt: new Date(Date.now() + 47 * 3600000).toISOString(),
    effectiveExpired: false,
    version: 1,
    quoteRevision: 0,
    quoteFingerprint: null,
    quote: null,
    buyerConfirmed: false,
    confirmationRequired: false,
    deliveryArea: {
      provinceCode: '01',
      wardCode: '001',
    },
    actions: {
      cancel: true,
      quote: true,
      reject: true,
    },
  };
  requests.set(req1.id, req1);

  // Request 2: PENDING - Seller Quoted, waiting for Buyer Confirmation
  const fp2 = computeSyntheticFingerprint('req-002', 350000, 2, 'MANUAL_CARRIER', 35000, 1);
  const req2: PurchaseRequest = {
    id: 'req-002',
    product: {
      id: 'prod-002',
      name: 'Bộ bình sữa Comotomo Silicon 250ml (set 2)',
      image: 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=500&auto=format&fit=crop&q=60',
    },
    quantity: 2,
    unitPrice: 350000,
    status: 'PENDING',
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    expiresAt: new Date(Date.now() + 46 * 3600000).toISOString(),
    effectiveExpired: false,
    version: 2,
    quoteRevision: 1,
    quoteFingerprint: fp2,
    quote: {
      deliveryMethod: 'MANUAL_CARRIER',
      requiresDeliveryAddress: true,
      shippingFee: 35000,
      collectionTerms: {
        collector: 'CARRIER',
        sellerAdvancesShipping: true,
        buyerPaysConfirmedTotal: true,
        carrierCodSupportedDeclared: true,
      },
      subtotal: 700000,
      discountAmount: 0,
      total: 735000,
    },
    buyerConfirmed: false,
    confirmationRequired: true,
    deliveryArea: {
      provinceCode: '79',
      wardCode: '010',
    },
    actions: {
      cancel: true,
      confirm: true,
      quote: true,
      reject: true,
    },
  };
  requests.set(req2.id, req2);

  // Request 3: PENDING - Buyer Confirmed, Waiting for Seller Final Accept (PR-3A.2 preview)
  const fp3 = computeSyntheticFingerprint('req-003', 1200000, 1, 'SELLER_DELIVERY', 0, 1);
  const req3: PurchaseRequest = {
    id: 'req-003',
    product: {
      id: 'prod-003',
      name: 'Xe đẩy em bé Aprica Karoon Air nội địa Nhật',
      image: 'https://images.unsplash.com/photo-1591088398332-8a7791972843?w=500&auto=format&fit=crop&q=60',
    },
    quantity: 1,
    unitPrice: 1200000,
    status: 'PENDING',
    createdAt: new Date(Date.now() - 14400000).toISOString(),
    expiresAt: new Date(Date.now() + 44 * 3600000).toISOString(),
    effectiveExpired: false,
    version: 3,
    quoteRevision: 1,
    quoteFingerprint: fp3,
    quote: {
      deliveryMethod: 'SELLER_DELIVERY',
      requiresDeliveryAddress: false, // Meeting mode
      shippingFee: 0,
      collectionTerms: {
        collector: 'SELLER',
        sellerAdvancesShipping: true,
        buyerPaysConfirmedTotal: true,
      },
      subtotal: 1200000,
      discountAmount: 0,
      total: 1200000,
    },
    buyerConfirmed: true,
    confirmationRequired: false,
    deliveryArea: {
      provinceCode: '01',
      wardCode: '002',
    },
    actions: {
      cancel: true,
      quote: true,
      reject: true,
    },
  };
  requests.set(req3.id, req3);

  // Request 4: REJECTED by Seller
  const req4: PurchaseRequest = {
    id: 'req-004',
    product: {
      id: 'prod-004',
      name: 'Nôi cũi gỗ sồi đa năng cho bé sơ sinh',
      image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=500&auto=format&fit=crop&q=60',
    },
    quantity: 1,
    unitPrice: 2100000,
    status: 'REJECTED',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    expiresAt: new Date(Date.now() + 24 * 3600000).toISOString(),
    effectiveExpired: false,
    version: 2,
    quoteRevision: 0,
    quoteFingerprint: null,
    quote: null,
    buyerConfirmed: false,
    confirmationRequired: false,
    deliveryArea: {
      provinceCode: '48',
      wardCode: '005',
    },
    actions: {},
  };
  requests.set(req4.id, req4);

  // Request 5: CANCELLED by Buyer
  const req5: PurchaseRequest = {
    id: 'req-005',
    product: {
      id: 'prod-005',
      name: 'Địu em bé Ergobaby Omni 360 Cool Air Mesh',
      image: 'https://images.unsplash.com/photo-1519689680058-324335c77eba?w=500&auto=format&fit=crop&q=60',
    },
    quantity: 1,
    unitPrice: 850000,
    status: 'CANCELLED',
    createdAt: new Date(Date.now() - 50000000).toISOString(),
    expiresAt: new Date(Date.now() + 10 * 3600000).toISOString(),
    effectiveExpired: false,
    version: 2,
    quoteRevision: 0,
    quoteFingerprint: null,
    quote: null,
    buyerConfirmed: false,
    confirmationRequired: false,
    deliveryArea: {
      provinceCode: '79',
      wardCode: '015',
    },
    actions: {},
  };
  requests.set(req5.id, req5);

  // Request 6: EXPIRED
  const req6: PurchaseRequest = {
    id: 'req-006',
    product: {
      id: 'prod-006',
      name: 'Ghế ăn dặm Hanbei cao cấp điều chỉnh độ cao',
      image: 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=500&auto=format&fit=crop&q=60',
    },
    quantity: 1,
    unitPrice: 420000,
    status: 'EXPIRED',
    createdAt: new Date(Date.now() - 180000000).toISOString(),
    expiresAt: new Date(Date.now() - 7200000).toISOString(),
    effectiveExpired: true,
    version: 2,
    quoteRevision: 0,
    quoteFingerprint: null,
    quote: null,
    buyerConfirmed: false,
    confirmationRequired: false,
    deliveryArea: {
      provinceCode: '01',
      wardCode: '004',
    },
    actions: {},
  };
  requests.set(req6.id, req6);

  return { requests, selections };
}

export class PurchaseRequestMockAdapter implements ContactStagingAdapter {
  private data: InternalStoreData;
  private buyerSelectionIds = new Map<string, string>();

  constructor(initialData?: InternalStoreData) {
    this.data = initialData ?? createInitialMockData();
    this.resetBuyerSelectionReferences();
  }

  reset(initialData?: InternalStoreData): void {
    this.data = initialData ?? createInitialMockData();
    this.resetBuyerSelectionReferences();
  }

  private resetBuyerSelectionReferences(): void {
    this.buyerSelectionIds.clear();
    for (const selection of this.data.selections.values()) {
      if (selection.kind === 'BUYER_DELIVERY' && selection.boundRequestId) {
        this.buyerSelectionIds.set(selection.boundRequestId, selection.id);
      }
    }
  }

  // Preview-only own context; this is not a public HTTP contact capture endpoint.
  async getBuyerConfirmationSelection(actorId: string, requestId: string): Promise<PrivateContactSelection | null> {
    const id = this.buyerSelectionIds.get(requestId);
    if (!id) return null;
    const selection = await this.getOwnSelection(actorId, id);
    return selection?.kind === 'BUYER_DELIVERY' && selection.boundRequestId === requestId ? selection : null;
  }

  // Contact staging adapter (in-memory, no PII leakage to generic DTO)
  async stageSelection(
    actorId: string,
    requestId: string,
    side: 'buyer' | 'seller',
    payload: ContactPayload,
    addressId?: string
  ): Promise<PrivateContactSelection> {
    void addressId;
    const nextVersion = Array.from(this.data.selections.values())
      .filter((s) => s.ownerId === actorId && s.boundRequestId === requestId)
      .reduce((max, s) => Math.max(max, s.version), 0) + 1;

    const id = `sel-${side}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const selection: PrivateContactSelection & { payload: ContactPayload; ownerId: string } = {
      id,
      version: nextVersion,
      kind: side === 'buyer' ? 'BUYER_DELIVERY' : 'SELLER_HANDOVER',
      boundRequestId: requestId,
      payload,
      ownerId: actorId,
    };
    this.data.selections.set(id, selection);
    return {
      id: selection.id,
      version: selection.version,
      kind: selection.kind,
      boundRequestId: selection.boundRequestId,
    };
  }

  async getOwnSelection(
    actorId: string,
    selectionId: string
  ): Promise<PrivateContactSelection | null> {
    const found = this.data.selections.get(selectionId);
    if (!found || found.ownerId !== actorId) return null;
    return {
      id: found.id,
      version: found.version,
      kind: found.kind,
      boundRequestId: found.boundRequestId,
    };
  }

  // Buyer API
  async createPurchaseRequest(
    _buyerId: string,
    input: CreatePurchaseRequestInput
  ): Promise<PurchaseRequest> {
    const id = `req-${Date.now().toString(36)}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 48 * 3600000);

    const req: PurchaseRequest = {
      id,
      product: {
        id: input.listingId,
        name: 'Sản phẩm demo (Model B)',
        image: 'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=500&auto=format&fit=crop&q=60',
      },
      quantity: input.quantity,
      unitPrice: 500000,
      status: 'PENDING',
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      effectiveExpired: false,
      version: 1,
      quoteRevision: 0,
      quoteFingerprint: null,
      quote: null,
      buyerConfirmed: false,
      confirmationRequired: false,
      deliveryArea: {
        provinceCode: '01',
        wardCode: '001',
      },
      actions: {
        cancel: true,
      },
    };

    this.data.requests.set(id, req);
    return req;
  }

  async getBuyerRequests(
    _buyerId: string,
    page = 1,
    limit = 24
  ): Promise<PurchaseRequestListResponse> {
    const all = Array.from(this.data.requests.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const start = (page - 1) * limit;
    const items = all.slice(start, start + limit);
    return {
      items,
      total: all.length,
      page,
      limit,
    };
  }

  async getBuyerRequestDetail(
    _buyerId: string,
    id: string
  ): Promise<PurchaseRequest> {
    const req = this.data.requests.get(id);
    if (!req) throw new PurchaseRequestNotFoundError();
    return {
      ...req,
      actions: {
        cancel: req.status === 'PENDING',
        confirm: req.status === 'PENDING' && req.quoteRevision > 0 && !req.buyerConfirmed,
      },
    };
  }

  async cancelBuyerRequest(
    _buyerId: string,
    id: string
  ): Promise<PurchaseRequest> {
    const req = this.data.requests.get(id);
    if (!req) throw new PurchaseRequestNotFoundError();
    if (req.status !== 'PENDING') {
      if (['CANCELLED', 'EXPIRED'].includes(req.status)) return req;
      throw new PurchaseRequestConflictError('Yêu cầu không thể hủy ở trạng thái hiện tại.');
    }
    const updated: PurchaseRequest = {
      ...req,
      status: 'CANCELLED',
      version: req.version + 1,
      actions: {},
    };
    this.data.requests.set(id, updated);
    return updated;
  }

  async confirmBuyerQuote(
    buyerId: string,
    id: string,
    input: BuyerConfirmInput
  ): Promise<PurchaseRequest> {
    const req = this.data.requests.get(id);
    if (!req) throw new PurchaseRequestNotFoundError();
    if (req.status !== 'PENDING') throw new PurchaseRequestConflictError('Yêu cầu đã kết thúc.');
    if (req.version !== input.expectedVersion || req.quoteRevision !== input.expectedQuoteRevision) {
      throw new PurchaseRequestConflictError('Báo giá đã thay đổi bởi người bán. Vui lòng xem lại điều khoản mới.');
    }
    if (req.quoteFingerprint !== input.expectedQuoteFingerprint) {
      throw new PurchaseRequestConflictError('Chữ ký báo giá không khớp.');
    }
    const selection = await this.getBuyerConfirmationSelection(buyerId, id);
    if (!selection || selection.id !== input.expectedSelectionId || selection.version !== input.expectedSelectionVersion) {
      throw new PurchaseRequestConflictError('Lựa chọn giao nhận đã thay đổi.');
    }

    const updated: PurchaseRequest = {
      ...req,
      buyerConfirmed: true,
      confirmationRequired: false,
      version: req.version + 1,
      actions: {
        cancel: true,
      },
    };
    this.data.requests.set(id, updated);
    return updated;
  }

  async updateBuyerDeliverySelection(
    _buyerId: string,
    id: string,
    input: BuyerSelectionInput
  ): Promise<PurchaseRequest> {
    const req = this.data.requests.get(id);
    if (!req) throw new PurchaseRequestNotFoundError();
    if (req.status !== 'PENDING') throw new PurchaseRequestConflictError('Yêu cầu đã kết thúc.');
    if (req.version !== input.expectedVersion) {
      throw new PurchaseRequestConflictError('Phiên bản yêu cầu đã thay đổi.');
    }

    const nextQuoteRevision = req.quoteRevision > 0 ? req.quoteRevision + 1 : 0;
    this.buyerSelectionIds.set(id, input.selectionId);
    const updated: PurchaseRequest = {
      ...req,
      version: req.version + 1,
      quoteRevision: nextQuoteRevision,
      quoteFingerprint: null,
      buyerConfirmed: false,
      confirmationRequired: nextQuoteRevision > 0,
      actions: {
        cancel: true,
      },
    };
    this.data.requests.set(id, updated);
    return updated;
  }

  async withdrawConsent(
    actorId: string,
    id: string,
    input: WithdrawConsentInput,
    side: 'buyer' | 'seller'
  ): Promise<PurchaseRequest> {
    void actorId;
    void side;
    const req = this.data.requests.get(id);
    if (!req) throw new PurchaseRequestNotFoundError();
    if (req.status !== 'PENDING') throw new PurchaseRequestConflictError('Yêu cầu không còn hiệu lực.');
    if (req.version !== input.expectedVersion) {
      throw new PurchaseRequestConflictError('Phiên bản yêu cầu đã thay đổi.');
    }

    let updated: PurchaseRequest = {
      ...req,
      version: req.version + 1,
    };

    if (input.target === 'CONFIRMATION') {
      updated = {
        ...updated,
        buyerConfirmed: false,
        confirmationRequired: updated.quoteRevision > 0,
        actions: {
          cancel: true,
          confirm: updated.quoteRevision > 0,
        },
      };
    } else if (input.target === 'CONTACT') {
      // Withdrawing contact invalidates quote confirmation
      updated = {
        ...updated,
        buyerConfirmed: false,
        quoteFingerprint: null,
        confirmationRequired: updated.quoteRevision > 0,
        actions: {
          cancel: true,
        },
      };
    }

    this.data.requests.set(id, updated);
    return updated;
  }

  // Seller API
  async getSellerRequests(
    _sellerId: string,
    page = 1,
    limit = 24
  ): Promise<PurchaseRequestListResponse> {
    const all = Array.from(this.data.requests.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const start = (page - 1) * limit;
    const items = all.slice(start, start + limit).map((r) => ({
      ...r,
      actions: {
        quote: r.status === 'PENDING',
        reject: r.status === 'PENDING',
      },
    }));
    return {
      items,
      total: all.length,
      page,
      limit,
    };
  }

  async getSellerRequestDetail(
    _sellerId: string,
    id: string
  ): Promise<PurchaseRequest> {
    const req = this.data.requests.get(id);
    if (!req) throw new PurchaseRequestNotFoundError();
    return {
      ...req,
      actions: {
        quote: req.status === 'PENDING',
        reject: req.status === 'PENDING',
      },
    };
  }

  async rejectSellerRequest(
    _sellerId: string,
    id: string,
    input: SellerRejectInput
  ): Promise<PurchaseRequest> {
    const req = this.data.requests.get(id);
    if (!req) throw new PurchaseRequestNotFoundError();
    if (req.status === 'REJECTED') return req;
    if (req.status !== 'PENDING') throw new PurchaseRequestConflictError('Yêu cầu không thể từ chối.');
    if (req.version !== input.expectedVersion) {
      throw new PurchaseRequestConflictError('Phiên bản yêu cầu đã thay đổi.');
    }

    const updated: PurchaseRequest = {
      ...req,
      status: 'REJECTED',
      version: req.version + 1,
      actions: {},
    };
    this.data.requests.set(id, updated);
    return updated;
  }

  async quoteSellerRequest(
    _sellerId: string,
    id: string,
    input: SellerQuoteInput
  ): Promise<PurchaseRequest> {
    const req = this.data.requests.get(id);
    if (!req) throw new PurchaseRequestNotFoundError();
    if (req.status !== 'PENDING') throw new PurchaseRequestConflictError('Yêu cầu không thể báo giá.');
    if (req.version !== input.expectedVersion || req.quoteRevision !== input.expectedQuoteRevision) {
      throw new PurchaseRequestConflictError('Yêu cầu đã được cập nhật bởi người mua hoặc thay đổi.');
    }

    if (input.shippingFee < 0) {
      throw new PurchaseRequestBadRequestError('Phí vận chuyển phải là số không âm.');
    }

    if (input.deliveryMethod === 'MANUAL_CARRIER') {
      if (!input.requiresDeliveryAddress) {
        throw new PurchaseRequestBadRequestError('Giao hàng qua bưu điện/vận chuyển bắt buộc cần địa chỉ nhận hàng.');
      }
      if (input.collectionTerms.collector !== 'CARRIER' || input.collectionTerms.carrierCodSupportedDeclared !== true) {
        throw new PurchaseRequestBadRequestError('Phương thức vận chuyển qua bưu điện yêu cầu đơn vị vận chuyển thu hộ COD.');
      }
    } else if (input.deliveryMethod === 'SELLER_DELIVERY') {
      if (input.collectionTerms.collector !== 'SELLER') {
        throw new PurchaseRequestBadRequestError('Người bán trực tiếp giao hàng phải do người bán thu COD.');
      }
    }

    const nextQuoteRevision = req.quoteRevision + 1;
    const subtotal = req.unitPrice * req.quantity;
    const total = subtotal + input.shippingFee;
    const fingerprint = computeSyntheticFingerprint(
      req.id,
      req.unitPrice,
      req.quantity,
      input.deliveryMethod,
      input.shippingFee,
      nextQuoteRevision
    );

    const updated: PurchaseRequest = {
      ...req,
      version: req.version + 1,
      quoteRevision: nextQuoteRevision,
      quoteFingerprint: fingerprint,
      buyerConfirmed: false,
      confirmationRequired: true,
      quote: {
        deliveryMethod: input.deliveryMethod,
        requiresDeliveryAddress: input.requiresDeliveryAddress,
        shippingFee: input.shippingFee,
        collectionTerms: input.collectionTerms,
        subtotal,
        discountAmount: 0,
        total,
      },
      actions: {
        quote: true,
        reject: true,
      },
    };

    this.data.requests.set(id, updated);
    return updated;
  }
}

export const defaultMockAdapter = new PurchaseRequestMockAdapter();
