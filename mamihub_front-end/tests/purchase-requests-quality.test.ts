import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../../mamihub_back-end/test/network-isolation.mjs';

import {
  RequestStatusBadge,
  DeliveryMethodBadge,
  QuoteSummaryCard,
  TimelineStatus,
  PurchaseRequestPreview,
} from '../src/features/purchase-requests';

import type { PurchaseRequest } from '../src/features/purchase-requests/types';

test('UI Design Tokens: Semantic status colors strictly follow AGENTS.md rules', () => {
  // PENDING uses Amber (warning)
  const pendingHtml = renderToStaticMarkup(React.createElement(RequestStatusBadge, { status: 'PENDING' }));
  assert.ok(pendingHtml.includes('text-amber-700'));
  assert.ok(pendingHtml.includes('bg-amber-50'));

  // ACCEPTED uses Emerald (success)
  const acceptedHtml = renderToStaticMarkup(React.createElement(RequestStatusBadge, { status: 'ACCEPTED' }));
  assert.ok(acceptedHtml.includes('text-emerald-700'));
  assert.ok(acceptedHtml.includes('bg-emerald-50'));

  // REJECTED uses Red (error/danger)
  const rejectedHtml = renderToStaticMarkup(React.createElement(RequestStatusBadge, { status: 'REJECTED' }));
  assert.ok(rejectedHtml.includes('text-red-700'));
  assert.ok(rejectedHtml.includes('bg-red-50'));

  // CANCELLED uses Slate (neutral)
  const cancelledHtml = renderToStaticMarkup(React.createElement(RequestStatusBadge, { status: 'CANCELLED' }));
  assert.ok(cancelledHtml.includes('text-slate-700'));
  assert.ok(cancelledHtml.includes('bg-slate-100'));

  // EXPIRED uses Gray (disabled/muted)
  const expiredHtml = renderToStaticMarkup(React.createElement(RequestStatusBadge, { status: 'EXPIRED' }));
  assert.ok(expiredHtml.includes('text-gray-600'));
  assert.ok(expiredHtml.includes('bg-gray-100'));
});

test('UI Design Tokens: Brand Primary Dark (#c7446b) is applied to high-emphasis monetary totals', () => {
  const req: PurchaseRequest = {
    id: 'req-token-test',
    product: { id: 'p1', name: 'Đồ chơi cho bé', image: '' },
    quantity: 1,
    unitPrice: 200000,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
    expiresAt: new Date().toISOString(),
    effectiveExpired: false,
    version: 2,
    quoteRevision: 1,
    quoteFingerprint: 'mock-fingerprint',
    quote: {
      deliveryMethod: 'SELLER_DELIVERY',
      requiresDeliveryAddress: true,
      shippingFee: 20000,
      collectionTerms: {
        collector: 'SELLER',
        sellerAdvancesShipping: true,
        buyerPaysConfirmedTotal: true,
      },
      subtotal: 200000,
      discountAmount: 0,
      total: 220000,
    },
    buyerConfirmed: false,
    confirmationRequired: true,
    deliveryArea: { provinceCode: '01', wardCode: '001' },
    actions: {},
  };

  const html = renderToStaticMarkup(React.createElement(QuoteSummaryCard, { request: req }));
  // Price total must use Primary Dark (#c7446b) for strong readability, NOT light pastel pink
  assert.ok(html.includes('#c7446b'));
  assert.ok(html.includes('220.000'));
});

test('Accessibility & Responsive markup: DeliveryMethodBadge provides visible text beside SVGs', () => {
  const carrierHtml = renderToStaticMarkup(
    React.createElement(DeliveryMethodBadge, { method: 'MANUAL_CARRIER', requiresDeliveryAddress: true })
  );
  // SVG icon is paired with readable text
  assert.ok(carrierHtml.includes('<svg'));
  assert.ok(carrierHtml.includes('Đơn vị vận chuyển (Bưu cục / Shipper)'));

  const meetingHtml = renderToStaticMarkup(
    React.createElement(DeliveryMethodBadge, { method: 'SELLER_DELIVERY', requiresDeliveryAddress: false })
  );
  assert.ok(meetingHtml.includes('<svg'));
  assert.ok(meetingHtml.includes('Gặp mặt trực tiếp (Khu vực thỏa thuận)'));
});

test('Responsive markup: TimelineStatus adapts between mobile single-column and tablet/desktop 4-column grid', () => {
  const req: PurchaseRequest = {
    id: 'req-resp-test',
    product: { id: 'p1', name: 'Sản phẩm mẫu', image: '' },
    quantity: 1,
    unitPrice: 100000,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
    expiresAt: new Date().toISOString(),
    effectiveExpired: false,
    version: 1,
    quoteRevision: 0,
    quoteFingerprint: null,
    quote: null,
    buyerConfirmed: false,
    confirmationRequired: false,
    deliveryArea: { provinceCode: '01', wardCode: '001' },
    actions: {},
  };

  const html = renderToStaticMarkup(React.createElement(TimelineStatus, { request: req }));
  // Ensures mobile 1 column and responsive sm 4 columns
  assert.ok(html.includes('grid-cols-1'));
  assert.ok(html.includes('sm:grid-cols-4'));
  // Flex layout direction responsive
  assert.ok(html.includes('flex sm:flex-col'));
});

test('Responsive markup: PurchaseRequestPreview container and navigation bar adapt to screen widths', () => {
  const html = renderToStaticMarkup(React.createElement(PurchaseRequestPreview));
  // Container max-width and padding
  assert.ok(html.includes('max-w-6xl mx-auto px-4'));
  // Responsive flex direction in header (column on mobile, row on desktop)
  assert.ok(html.includes('flex flex-col sm:flex-row'));
  // Sandboxed sticky header
  assert.ok(html.includes('sticky top-0'));
  // Tabs contain distinct view options
  assert.ok(html.includes('Giao diện Người mua (Buyer)'));
  assert.ok(html.includes('Giao diện Người bán (Seller)'));
  assert.ok(html.includes('Kiến trúc Model B &amp; Privacy-L2'));
});
