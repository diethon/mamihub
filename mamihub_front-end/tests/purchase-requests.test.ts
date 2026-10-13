import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../../mamihub_back-end/test/network-isolation.mjs';

import {
  CONTACT_POLICY_VERSION,
  type PurchaseRequest,
  type PurchaseRequestStatus,
  type SellerQuoteInput,
  type BuyerConfirmInput,
  type BuyerSelectionInput,
  type WithdrawConsentInput,
} from '../src/features/purchase-requests/types';

import {
  PurchaseRequestMockAdapter,
  PurchaseRequestConflictError,
  PurchaseRequestBadRequestError,
  createInitialMockData,
} from '../src/features/purchase-requests/mock/purchaseRequestMockAdapter';

import {
  RequestStatusBadge,
  DeliveryMethodBadge,
  CollectionTermsNotice,
  QuoteSummaryCard,
  ConsentDisclaimer,
  TimelineStatus,
} from '../src/features/purchase-requests/components';

// ============================================================================
// SUITE 1: Mock Adapter Business Logic & Model B Negotiation Protocol
// ============================================================================

test('Mock adapter initialization provides deterministic seed requests across all lifecycle states', async () => {
  const adapter = new PurchaseRequestMockAdapter();
  const buyerList = await adapter.getBuyerRequests('buyer-synth-01');

  assert.equal(buyerList.total, 6);
  assert.equal(buyerList.items.length, 6);

  const statuses = buyerList.items.map((r) => r.status);
  assert.ok(statuses.includes('PENDING'));
  assert.ok(statuses.includes('REJECTED'));
  assert.ok(statuses.includes('CANCELLED'));
  assert.ok(statuses.includes('EXPIRED'));

  // Request 1: Pending, no quote
  const req1 = await adapter.getBuyerRequestDetail('buyer-synth-01', 'req-001');
  assert.equal(req1.status, 'PENDING');
  assert.equal(req1.quoteRevision, 0);
  assert.equal(req1.quote, null);
  assert.equal(req1.buyerConfirmed, false);
  assert.equal(req1.confirmationRequired, false);

  // Request 2: Pending, quote waiting buyer confirmation
  const req2 = await adapter.getBuyerRequestDetail('buyer-synth-01', 'req-002');
  assert.equal(req2.status, 'PENDING');
  assert.equal(req2.quoteRevision, 1);
  assert.ok(req2.quote !== null);
  assert.equal(req2.buyerConfirmed, false);
  assert.equal(req2.confirmationRequired, true);
  assert.equal(req2.quote?.deliveryMethod, 'MANUAL_CARRIER');

  // Request 3: Pending, buyer confirmed quote
  const req3 = await adapter.getBuyerRequestDetail('buyer-synth-01', 'req-003');
  assert.equal(req3.status, 'PENDING');
  assert.equal(req3.buyerConfirmed, true);
  assert.equal(req3.confirmationRequired, false);
  assert.equal(req3.quote?.deliveryMethod, 'SELLER_DELIVERY');
  assert.equal(req3.quote?.requiresDeliveryAddress, false); // Meeting mode
});

test('Buyer can create a purchase request with 48-hour expiration and strict initial state', async () => {
  const adapter = new PurchaseRequestMockAdapter(createInitialMockData());
  const created = await adapter.createPurchaseRequest('buyer-001', {
    listingId: 'listing-abc',
    quantity: 3,
    requestKey: 'key-123',
    selectionId: 'sel-buyer-001',
    selectionVersion: 1,
    recipientKind: 'SELF',
    selfDeclared: true,
    consentGiven: true,
    policyVersion: CONTACT_POLICY_VERSION,
  });

  assert.ok(created.id.startsWith('req-'));
  assert.equal(created.quantity, 3);
  assert.equal(created.status, 'PENDING');
  assert.equal(created.version, 1);
  assert.equal(created.quoteRevision, 0);
  assert.equal(created.quote, null);
  assert.equal(created.buyerConfirmed, false);
  assert.equal(created.confirmationRequired, false);
  assert.equal(created.actions.cancel, true);

  const createdAt = new Date(created.createdAt).getTime();
  const expiresAt = new Date(created.expiresAt).getTime();
  const diffHours = (expiresAt - createdAt) / (1000 * 3600);
  assert.ok(Math.abs(diffHours - 48) < 0.1, `Expected ~48 hours expiration, got ${diffHours}`);
});

test('Buyer can cancel pending request; cannot cancel terminal requests', async () => {
  const adapter = new PurchaseRequestMockAdapter(createInitialMockData());

  // Cancel pending req-001
  const cancelled = await adapter.cancelBuyerRequest('buyer-001', 'req-001');
  assert.equal(cancelled.status, 'CANCELLED');
  assert.equal(cancelled.version, 2);
  assert.deepEqual(cancelled.actions, {});

  // Cancelling an already cancelled request is idempotent
  const reCancelled = await adapter.cancelBuyerRequest('buyer-001', 'req-001');
  assert.equal(reCancelled.status, 'CANCELLED');

  // Cancelling a REJECTED request throws conflict error
  await assert.rejects(
    async () => adapter.cancelBuyerRequest('buyer-001', 'req-004'),
    PurchaseRequestConflictError
  );
});

test('Seller can reject pending request; cannot reject cancelled requests or reject with version mismatch', async () => {
  const adapter = new PurchaseRequestMockAdapter(createInitialMockData());

  // Rejecting with stale version on PENDING request throws 409 conflict
  await assert.rejects(
    async () =>
      adapter.rejectSellerRequest('seller-001', 'req-001', {
        expectedVersion: 99, // Mismatched version!
        expectedQuoteRevision: 0,
      }),
    PurchaseRequestConflictError
  );

  // Successfully reject pending req-001 with correct version
  const rejected = await adapter.rejectSellerRequest('seller-001', 'req-001', {
    expectedVersion: 1,
    expectedQuoteRevision: 0,
  });
  assert.equal(rejected.status, 'REJECTED');
  assert.equal(rejected.version, 2);
  assert.deepEqual(rejected.actions, {});

  // Rejecting an already rejected request returns it idempotently
  const reRejected = await adapter.rejectSellerRequest('seller-001', 'req-001', {
    expectedVersion: 2,
    expectedQuoteRevision: 0,
  });
  assert.equal(reRejected.status, 'REJECTED');

  // Rejecting a CANCELLED request (req-005) throws conflict error
  await assert.rejects(
    async () =>
      adapter.rejectSellerRequest('seller-001', 'req-005', {
        expectedVersion: 2,
        expectedQuoteRevision: 0,
      }),
    PurchaseRequestConflictError
  );
});

test('Seller quote validation: rejects negative shipping fee and enforces correct collector rules', async () => {
  const adapter = new PurchaseRequestMockAdapter(createInitialMockData());

  // 1. Negative shipping fee is rejected with 400 Bad Request
  const negativeQuote: SellerQuoteInput = {
    expectedVersion: 1,
    expectedQuoteRevision: 0,
    deliveryMethod: 'SELLER_DELIVERY',
    requiresDeliveryAddress: false,
    shippingFee: -15000,
    collectionTerms: {
      collector: 'SELLER',
      sellerAdvancesShipping: true,
      buyerPaysConfirmedTotal: true,
    },
    selectionId: 'sel-seller-001',
    selectionVersion: 1,
    consentGiven: true,
    policyVersion: CONTACT_POLICY_VERSION,
  };

  await assert.rejects(
    async () => adapter.quoteSellerRequest('seller-001', 'req-001', negativeQuote),
    (err: unknown) => err instanceof PurchaseRequestBadRequestError && err.status === 400
  );

  // 2. MANUAL_CARRIER without delivery address is rejected
  const carrierNoAddress: SellerQuoteInput = {
    ...negativeQuote,
    deliveryMethod: 'MANUAL_CARRIER',
    requiresDeliveryAddress: false, // Invalid for carrier!
    shippingFee: 25000,
    collectionTerms: {
      collector: 'CARRIER',
      sellerAdvancesShipping: true,
      buyerPaysConfirmedTotal: true,
      carrierCodSupportedDeclared: true,
    },
  };

  await assert.rejects(
    async () => adapter.quoteSellerRequest('seller-001', 'req-001', carrierNoAddress),
    (err: unknown) => err instanceof PurchaseRequestBadRequestError && err.status === 400
  );

  // 3. MANUAL_CARRIER with SELLER collector is rejected
  const carrierWrongCollector: SellerQuoteInput = {
    ...carrierNoAddress,
    requiresDeliveryAddress: true,
    collectionTerms: {
      collector: 'SELLER', // Invalid for carrier!
      sellerAdvancesShipping: true,
      buyerPaysConfirmedTotal: true,
    },
  };

  await assert.rejects(
    async () => adapter.quoteSellerRequest('seller-001', 'req-001', carrierWrongCollector),
    (err: unknown) => err instanceof PurchaseRequestBadRequestError && err.status === 400
  );

  // 4. SELLER_DELIVERY with CARRIER collector is rejected
  const sellerWrongCollector: SellerQuoteInput = {
    ...negativeQuote,
    shippingFee: 15000,
    collectionTerms: {
      collector: 'CARRIER', // Invalid for seller delivery!
      sellerAdvancesShipping: true,
      buyerPaysConfirmedTotal: true,
    },
  };

  await assert.rejects(
    async () => adapter.quoteSellerRequest('seller-001', 'req-001', sellerWrongCollector),
    (err: unknown) => err instanceof PurchaseRequestBadRequestError && err.status === 400
  );
});

test('Seller quote successfully produces deterministic fingerprint, calculates total without discounts, and increments quoteRevision', async () => {
  const adapter = new PurchaseRequestMockAdapter(createInitialMockData());

  const validQuote: SellerQuoteInput = {
    expectedVersion: 1,
    expectedQuoteRevision: 0,
    deliveryMethod: 'MANUAL_CARRIER',
    requiresDeliveryAddress: true,
    shippingFee: 25000, // Custom shipping fee, not defaulting to 30.000đ
    collectionTerms: {
      collector: 'CARRIER',
      sellerAdvancesShipping: true,
      buyerPaysConfirmedTotal: true,
      carrierCodSupportedDeclared: true,
    },
    selectionId: 'sel-seller-001',
    selectionVersion: 1,
    consentGiven: true,
    policyVersion: CONTACT_POLICY_VERSION,
  };

  const quoted = await adapter.quoteSellerRequest('seller-001', 'req-001', validQuote);
  assert.equal(quoted.version, 2);
  assert.equal(quoted.quoteRevision, 1);
  assert.ok(quoted.quoteFingerprint !== null);
  assert.equal(quoted.buyerConfirmed, false);
  assert.equal(quoted.confirmationRequired, true);

  assert.ok(quoted.quote !== null);
  assert.equal(quoted.quote?.deliveryMethod, 'MANUAL_CARRIER');
  assert.equal(quoted.quote?.shippingFee, 25000);
  assert.equal(quoted.quote?.subtotal, 1850000 * 1);
  assert.equal(quoted.quote?.discountAmount, 0); // No discount/coupon
  assert.equal(quoted.quote?.total, 1850000 + 25000);
  assert.equal(quoted.quote?.collectionTerms?.collector, 'CARRIER');
});

test('Buyer quote confirmation: verifies quoteFingerprint and rejects 409 conflict on version/revision mismatch', async () => {
  const adapter = new PurchaseRequestMockAdapter(createInitialMockData());
  const req2 = await adapter.getBuyerRequestDetail('buyer-synth-01', 'req-002');

  assert.ok(req2.quoteFingerprint);

  // 1. Confirm with wrong fingerprint -> 409 Conflict
  const wrongFpInput: BuyerConfirmInput = {
    expectedVersion: req2.version,
    expectedQuoteRevision: req2.quoteRevision,
    expectedQuoteFingerprint: 'invalid-tampered-fingerprint-hex',
    expectedSelectionId: 'sel-buyer-002',
    expectedSelectionVersion: 1,
    confirmationGiven: true,
    policyVersion: CONTACT_POLICY_VERSION,
  };

  await assert.rejects(
    async () => adapter.confirmBuyerQuote('buyer-synth-01', 'req-002', wrongFpInput),
    (err: unknown) => err instanceof PurchaseRequestConflictError && err.status === 409
  );

  // 2. Confirm with stale version -> 409 Conflict
  const staleVersionInput: BuyerConfirmInput = {
    ...wrongFpInput,
    expectedVersion: req2.version - 1,
    expectedQuoteFingerprint: req2.quoteFingerprint,
  };

  await assert.rejects(
    async () => adapter.confirmBuyerQuote('buyer-synth-01', 'req-002', staleVersionInput),
    (err: unknown) => err instanceof PurchaseRequestConflictError && err.status === 409
  );

  // 3. Confirm with valid matching parameters succeeds
  const validConfirmInput: BuyerConfirmInput = {
    expectedVersion: req2.version,
    expectedQuoteRevision: req2.quoteRevision,
    expectedQuoteFingerprint: req2.quoteFingerprint,
    expectedSelectionId: 'sel-buyer-002',
    expectedSelectionVersion: 1,
    confirmationGiven: true,
    policyVersion: CONTACT_POLICY_VERSION,
  };

  const confirmed = await adapter.confirmBuyerQuote('buyer-synth-01', 'req-002', validConfirmInput);
  assert.equal(confirmed.buyerConfirmed, true);
  assert.equal(confirmed.confirmationRequired, false);
  assert.equal(confirmed.version, req2.version + 1);
});

test('Buyer updating delivery selection invalidates active quote confirmation and requires re-negotiation', async () => {
  const adapter = new PurchaseRequestMockAdapter(createInitialMockData());

  // req-003 is already confirmed by buyer
  const req3Before = await adapter.getBuyerRequestDetail('buyer-synth-01', 'req-003');
  assert.equal(req3Before.buyerConfirmed, true);

  const selectionUpdate: BuyerSelectionInput = {
    expectedVersion: req3Before.version,
    expectedQuoteRevision: req3Before.quoteRevision,
    selectionId: 'sel-buyer-new',
    selectionVersion: 2,
    recipientKind: 'SELF',
    selfDeclared: true,
    consentGiven: true,
    policyVersion: CONTACT_POLICY_VERSION,
  };

  const updated = await adapter.updateBuyerDeliverySelection('buyer-synth-01', 'req-003', selectionUpdate);
  assert.equal(updated.version, req3Before.version + 1);
  assert.equal(updated.buyerConfirmed, false);
  assert.equal(updated.quoteFingerprint, null); // Previous fingerprint invalidated
  assert.equal(updated.confirmationRequired, true); // Re-confirmation required
});

test('Consent withdrawal: withdrawing confirmation vs withdrawing contact operates safely', async () => {
  const adapter = new PurchaseRequestMockAdapter(createInitialMockData());

  // Target CONFIRMATION
  const req3 = await adapter.getBuyerRequestDetail('buyer-synth-01', 'req-003');
  const withdrawConfInput: WithdrawConsentInput = {
    expectedVersion: req3.version,
    expectedQuoteRevision: req3.quoteRevision,
    target: 'CONFIRMATION',
  };

  const afterWithdrawConf = await adapter.withdrawConsent('buyer-synth-01', 'req-003', withdrawConfInput, 'buyer');
  assert.equal(afterWithdrawConf.buyerConfirmed, false);
  assert.equal(afterWithdrawConf.version, req3.version + 1);

  // Target CONTACT clears quote fingerprint
  const withdrawContactInput: WithdrawConsentInput = {
    expectedVersion: afterWithdrawConf.version,
    expectedQuoteRevision: afterWithdrawConf.quoteRevision,
    target: 'CONTACT',
  };

  const afterWithdrawContact = await adapter.withdrawConsent('buyer-synth-01', 'req-003', withdrawContactInput, 'buyer');
  assert.equal(afterWithdrawContact.buyerConfirmed, false);
  assert.equal(afterWithdrawContact.quoteFingerprint, null);
});

test('Privacy-L2 staging adapter: stores PII internally and never leaks sensitive contact payload in public selection projection', async () => {
  const adapter = new PurchaseRequestMockAdapter();

  const staged = await adapter.stageSelection(
    'buyer-001',
    'req-999',
    'buyer',
    {
      name: 'Phạm Thị Lan',
      phone: '0933445566',
      requiresDeliveryAddress: true,
      deliveryAddress: 'Số 456 Hoàng Hoa Thám, Ba Đình, Hà Nội',
    }
  );

  // 1. Returned selection contains only public reference IDs, NEVER raw contact fields
  assert.ok(staged.id.startsWith('sel-buyer-'));
  assert.equal(staged.version, 1);
  assert.equal(staged.kind, 'BUYER_DELIVERY');
  assert.equal(staged.boundRequestId, 'req-999');
  assert.equal((staged as unknown as Record<string, unknown>).name, undefined);
  assert.equal((staged as unknown as Record<string, unknown>).phone, undefined);
  assert.equal((staged as unknown as Record<string, unknown>).deliveryAddress, undefined);

  // 2. Cross-actor privacy check: another actor cannot retrieve this selection
  const crossActorResult = await adapter.getOwnSelection('seller-999', staged.id);
  assert.equal(crossActorResult, null);

  // 3. Owner actor can retrieve public selection projection
  const ownerResult = await adapter.getOwnSelection('buyer-001', staged.id);
  assert.ok(ownerResult !== null);
  assert.equal(ownerResult?.id, staged.id);
  assert.equal((ownerResult as unknown as Record<string, unknown>).phone, undefined);
});

// ============================================================================
// SUITE 2: React Component Static Markup Render & Accessibility Tests
// ============================================================================

test('RequestStatusBadge renders accurate Vietnamese text and semantic styling for all states', () => {
  const cases: Array<{ status: PurchaseRequestStatus; effectiveExpired?: boolean; expectedText: string; expectedColorClass: string }> = [
    { status: 'PENDING', expectedText: 'Đang chờ xử lý', expectedColorClass: 'amber' },
    { status: 'ACCEPTED', expectedText: 'Đã chấp nhận', expectedColorClass: 'emerald' },
    { status: 'REJECTED', expectedText: 'Người bán từ chối', expectedColorClass: 'red' },
    { status: 'CANCELLED', expectedText: 'Người mua đã hủy', expectedColorClass: 'slate' },
    { status: 'EXPIRED', expectedText: 'Đã quá hạn (48h)', expectedColorClass: 'gray' },
    // effectiveExpired overrides status
    { status: 'PENDING', effectiveExpired: true, expectedText: 'Đã quá hạn (48h)', expectedColorClass: 'gray' },
  ];

  for (const c of cases) {
    const html = renderToStaticMarkup(
      React.createElement(RequestStatusBadge, {
        status: c.status,
        effectiveExpired: c.effectiveExpired,
      })
    );
    assert.ok(html.includes(c.expectedText), `Expected badge to contain "${c.expectedText}", got: ${html}`);
    assert.ok(html.includes(c.expectedColorClass), `Expected badge to include color class "${c.expectedColorClass}", got: ${html}`);
  }
});

test('DeliveryMethodBadge distinguishes meeting mode vs direct delivery vs manual carrier', () => {
  // 1. Missing method
  const htmlEmpty = renderToStaticMarkup(React.createElement(DeliveryMethodBadge, { method: null }));
  assert.ok(htmlEmpty.includes('Chưa có phương thức'));

  // 2. SELLER_DELIVERY with meeting mode (requiresDeliveryAddress = false)
  const htmlMeeting = renderToStaticMarkup(
    React.createElement(DeliveryMethodBadge, {
      method: 'SELLER_DELIVERY',
      requiresDeliveryAddress: false,
    })
  );
  assert.ok(htmlMeeting.includes('Gặp mặt trực tiếp (Khu vực thỏa thuận)'));
  assert.ok(htmlMeeting.includes('emerald'));

  // 3. SELLER_DELIVERY with direct delivery (requiresDeliveryAddress = true)
  const htmlDirect = renderToStaticMarkup(
    React.createElement(DeliveryMethodBadge, {
      method: 'SELLER_DELIVERY',
      requiresDeliveryAddress: true,
    })
  );
  assert.ok(htmlDirect.includes('Người bán tự giao tận nơi'));
  assert.ok(htmlDirect.includes('blue'));

  // 4. MANUAL_CARRIER
  const htmlCarrier = renderToStaticMarkup(
    React.createElement(DeliveryMethodBadge, {
      method: 'MANUAL_CARRIER',
      requiresDeliveryAddress: true,
    })
  );
  assert.ok(htmlCarrier.includes('Đơn vị vận chuyển (Bưu cục / Shipper)'));
  assert.ok(htmlCarrier.includes('purple'));
});

test('CollectionTermsNotice emphasizes COD disclaimer: never asserts "Đã thanh toán" as an affirmative confirmation', () => {
  // 1. Null terms returns empty
  const htmlNull = renderToStaticMarkup(React.createElement(CollectionTermsNotice, { terms: null }));
  assert.equal(htmlNull, '');

  // 2. Carrier COD terms
  const htmlCarrier = renderToStaticMarkup(
    React.createElement(CollectionTermsNotice, {
      terms: {
        collector: 'CARRIER',
        sellerAdvancesShipping: true,
        buyerPaysConfirmedTotal: true,
        carrierCodSupportedDeclared: true,
      },
    })
  );
  assert.ok(htmlCarrier.includes('Shipper/Bưu tá thu hộ'));
  assert.ok(htmlCarrier.includes('Người bán tạm ứng trước chi phí gửi bưu điện'));
  assert.ok(htmlCarrier.includes('chưa phải là đã thanh toán'));
  assert.ok(!htmlCarrier.includes('Đã thanh toán thành công'));

  // 3. Seller COD terms
  const htmlSeller = renderToStaticMarkup(
    React.createElement(CollectionTermsNotice, {
      terms: {
        collector: 'SELLER',
        sellerAdvancesShipping: true,
        buyerPaysConfirmedTotal: true,
      },
    })
  );
  assert.ok(htmlSeller.includes('Người bán thu trực tiếp'));
  assert.ok(htmlSeller.includes('chưa phải là đã thanh toán'));
});

test('QuoteSummaryCard displays subtotal, shipping fee, total in VND, handles zero discount, and renders confirmation state', () => {
  const dummyRequest: PurchaseRequest = {
    id: 'req-test-01',
    product: {
      id: 'prod-01',
      name: 'Xe đẩy Graco',
      image: 'https://example.com/graco.jpg',
    },
    quantity: 2,
    unitPrice: 500000,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 48 * 3600000).toISOString(),
    effectiveExpired: false,
    version: 2,
    quoteRevision: 1,
    quoteFingerprint: 'abcd1234efgh5678901234567890123456789012345678901234567890123456',
    quote: {
      deliveryMethod: 'SELLER_DELIVERY',
      requiresDeliveryAddress: false,
      shippingFee: 0,
      collectionTerms: {
        collector: 'SELLER',
        sellerAdvancesShipping: true,
        buyerPaysConfirmedTotal: true,
      },
      subtotal: 1000000,
      discountAmount: 0,
      total: 1000000,
    },
    buyerConfirmed: true,
    confirmationRequired: false,
    deliveryArea: {
      provinceCode: '01',
      wardCode: '001',
    },
    actions: { cancel: true },
  };

  const html = renderToStaticMarkup(React.createElement(QuoteSummaryCard, { request: dummyRequest }));

  // Header details
  assert.ok(html.includes('Chi tiết báo giá'));
  assert.ok(html.includes('Phiên bản #1'));
  assert.ok(html.includes('Người mua đã xác nhận'));

  // Financial breakdown
  assert.ok(html.includes('500.000')); // unit price
  assert.ok(html.includes('1.000.000')); // subtotal and total
  assert.ok(html.includes('0 đ (Miễn phí / Tự túc)')); // free shipping notice
  assert.ok(html.includes('Giảm giá / Voucher:'));
  assert.ok(html.includes('0 đ')); // zero discount verified
  assert.ok(html.includes('Tổng thanh toán dự kiến:'));
  assert.ok(html.includes('#c7446b')); // Primary Dark CTA color verified

  // Safe fingerprint hint rendered (masked)
  assert.ok(html.includes('Mã bảo mật báo giá:'));
  assert.ok(html.includes('abcd1234efgh5678...'));

  // Empty quote case
  const emptyQuoteRequest: PurchaseRequest = {
    ...dummyRequest,
    quote: null,
    quoteRevision: 0,
  };
  const htmlEmpty = renderToStaticMarkup(React.createElement(QuoteSummaryCard, { request: emptyQuoteRequest }));
  assert.ok(htmlEmpty.includes('Chưa có báo giá từ người bán'));
  assert.ok(htmlEmpty.includes('Người bán sẽ xem xét yêu cầu'));
});

test('ConsentDisclaimer renders policy version and Privacy-L2 protections in both compact and full variants', () => {
  // Compact variant
  const htmlCompact = renderToStaticMarkup(React.createElement(ConsentDisclaimer, { variant: 'compact' }));
  assert.ok(htmlCompact.includes(CONTACT_POLICY_VERSION));
  assert.ok(htmlCompact.includes('Bảo mật thông tin riêng tư'));
  assert.ok(htmlCompact.includes('chỉ được cấp quyền xem liên lạc khi đơn hàng được chấp nhận chính thức'));

  // Full variant
  const htmlFull = renderToStaticMarkup(React.createElement(ConsentDisclaimer, { variant: 'full' }));
  assert.ok(htmlFull.includes('Chính sách bảo mật liên lạc giao dịch (Privacy-L2)'));
  assert.ok(htmlFull.includes(CONTACT_POLICY_VERSION));
  assert.ok(htmlFull.includes('không thể xem số điện thoại hoặc địa chỉ chi tiết'));
  assert.ok(htmlFull.includes('mã lựa chọn (selection)'));
});

test('TimelineStatus visualizes 4-step negotiation flow and terminal state alerts', () => {
  // Active state: PENDING, quoteRevision 1, waiting buyer confirmation
  const pendingReq: PurchaseRequest = {
    id: 'req-tl-01',
    product: { id: 'p1', name: 'Nôi em bé', image: '' },
    quantity: 1,
    unitPrice: 800000,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
    expiresAt: new Date().toISOString(),
    effectiveExpired: false,
    version: 2,
    quoteRevision: 1,
    quoteFingerprint: 'dummy',
    quote: null,
    buyerConfirmed: false,
    confirmationRequired: true,
    deliveryArea: { provinceCode: '01', wardCode: '001' },
    actions: {},
  };

  const htmlPending = renderToStaticMarkup(React.createElement(TimelineStatus, { request: pendingReq }));
  assert.ok(htmlPending.includes('Tạo yêu cầu'));
  assert.ok(htmlPending.includes('Báo giá'));
  assert.ok(htmlPending.includes('Xác nhận điều khoản'));
  assert.ok(htmlPending.includes('Chấp nhận &amp; Khởi tạo đơn'));
  assert.ok(htmlPending.includes('Chờ người mua xác nhận'));

  // Terminal states
  const rejectedReq: PurchaseRequest = { ...pendingReq, status: 'REJECTED' };
  const htmlRejected = renderToStaticMarkup(React.createElement(TimelineStatus, { request: rejectedReq }));
  assert.ok(htmlRejected.includes('Yêu cầu mua hàng đã bị người bán từ chối.'));

  const cancelledReq: PurchaseRequest = { ...pendingReq, status: 'CANCELLED' };
  const htmlCancelled = renderToStaticMarkup(React.createElement(TimelineStatus, { request: cancelledReq }));
  assert.ok(htmlCancelled.includes('Người mua đã chủ động hủy yêu cầu mua hàng.'));

  const expiredReq: PurchaseRequest = { ...pendingReq, status: 'EXPIRED' };
  const htmlExpired = renderToStaticMarkup(React.createElement(TimelineStatus, { request: expiredReq }));
  assert.ok(htmlExpired.includes('Yêu cầu đã quá hạn thời gian hiệu lực (48 giờ) và tự động đóng.'));
});


test('Confirmation uses the request-specific own selection reference without disclosing contact', async () => {
  const adapter = new PurchaseRequestMockAdapter();
  const selection = await adapter.getBuyerConfirmationSelection('buyer-synth-01', 'req-002');
  assert.equal(selection?.id, 'sel-buyer-002');
  assert.equal(selection?.version, 1);
  assert.equal(await adapter.getBuyerConfirmationSelection('foreign-buyer', 'req-002'), null);
  assert.ok(!JSON.stringify(selection).includes('phone'));
  assert.ok(!JSON.stringify(selection).includes('payload'));
});

test('Stale selection IDs/versions fail; staged choices become confirmation context only after replacement', async () => {
  const adapter = new PurchaseRequestMockAdapter();
  const request = await adapter.getBuyerRequestDetail('buyer-synth-01', 'req-002');
  const input: BuyerConfirmInput = { expectedVersion: request.version, expectedQuoteRevision: request.quoteRevision,
    expectedQuoteFingerprint: request.quoteFingerprint!, expectedSelectionId: 'sel-buyer-002', expectedSelectionVersion: 1,
    confirmationGiven: true, policyVersion: CONTACT_POLICY_VERSION };
  await assert.rejects(adapter.confirmBuyerQuote('buyer-synth-01', request.id, { ...input, expectedSelectionId: 'sel-buyer-001' }), PurchaseRequestConflictError);
  await assert.rejects(adapter.confirmBuyerQuote('buyer-synth-01', request.id, { ...input, expectedSelectionVersion: 2 }), PurchaseRequestConflictError);
  const staged = await adapter.stageSelection('buyer-synth-01', request.id, 'buyer', { name: 'Synthetic buyer', phone: '0900000000', requiresDeliveryAddress: false });
  assert.equal((await adapter.getBuyerConfirmationSelection('buyer-synth-01', request.id))?.id, 'sel-buyer-002');
  await adapter.updateBuyerDeliverySelection('buyer-synth-01', request.id, { expectedVersion: request.version,
    expectedQuoteRevision: request.quoteRevision, selectionId: staged.id, selectionVersion: staged.version,
    recipientKind: 'SELF', selfDeclared: true, consentGiven: true, policyVersion: CONTACT_POLICY_VERSION });
  assert.deepEqual(await adapter.getBuyerConfirmationSelection('buyer-synth-01', request.id), staged);
});
