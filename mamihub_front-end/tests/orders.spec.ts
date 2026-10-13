import { test, expect } from '@playwright/test';
import type { OrderStatus, SellerOrderAction } from '../src/types/order';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('mamihub-session', JSON.stringify({ accessToken: 'mock', refreshToken: 'mock' })));
});
const address = { id: 'address', userId: 'buyer', recipientName: 'Mẹ thử nghiệm', phone: '0900000000', address: 'Địa chỉ thử nghiệm', label: 'Nhà', instructions: '', isDefault: true, quietHours: { startHour: 13, endHour: 15 } };
function fixture() {
  return { id: 'order', userId: 'buyer', addressId: 'address', address, status: 'PROCESSING' as OrderStatus, inspection: null as 'ACCEPTED' | 'REJECTED' | null,
    createdAt: '2026-10-08T00:00:00.000Z', paymentMethod: 'COD', shipmentIds: [], totals: { subtotal: 550000, shipping: 30000, shippingDiscount: 0, voucherDiscount: 0, total: 580000, savings: 0 },
    items: [{ productId: 'chair', productName: 'Ghế ăn IKEA ANTILOP', sellerId: 'seller', image: '', quantity: 1, unitPrice: 550000 }],
    fulfillments: [{ sellerId: 'seller', status: 'PROCESSING' as OrderStatus, inspection: null as 'ACCEPTED' | 'REJECTED' | null, productIds: ['chair'], subtotal: 550000, shipping: 30000, discountAmount: 0, total: 580000 }], payableTotal: 580000 };
}

for (const status of ['PROCESSING', 'PREPARING', 'SHIPPING'] as const) {
  test(`buyer receipt is available only after shipping (${status})`, async ({ page }, testInfo) => {
    const order = fixture(); order.status = status; order.fulfillments[0].status = status;
    let receipt: unknown;
    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      let body: unknown = [];
      if (path === '/api/users/me') body = { id: 'buyer', name: 'Buyer', role: 'USER', joinedAt: order.createdAt };
      else if (path === '/api/orders/order/sellers/seller/inspection') {
        receipt = route.request().postDataJSON(); order.status = 'DELIVERED'; order.fulfillments[0].status = 'DELIVERED'; order.fulfillments[0].inspection = 'ACCEPTED'; order.inspection = 'ACCEPTED'; body = order;
      } else if (path === '/api/orders/order') body = order;
      else if (path === '/api/orders') body = { items: [order], total: 1, page: 1, limit: 100 };
      else if (path === '/api/products' || path === '/api/users/me/products') body = { items: [], total: 0, page: 1, limit: 100 };
      else if (path === '/api/cart') body = { items: [], totals: order.totals };
      else if (path === '/api/chat/unread') body = { unreadCount: 0 };
      await route.fulfill({ json: body });
    });
    await page.goto('/orders/order');
    const receiptLink = page.getByRole('link', { name: 'Xác nhận kết quả nhận hàng' });
    if (status === 'SHIPPING') await expect(receiptLink).toBeVisible();
    else await expect(receiptLink).toHaveCount(0);
    await page.goto('/orders/order/inspection?seller=seller');
    const confirm = page.getByRole('button', { name: 'Đã nhận hàng', exact: true });
    if (status === 'SHIPPING') {
      await confirm.click(); await expect(page.getByText('Đã xác nhận nhận hàng.', { exact: true })).toBeVisible(); expect(receipt).toEqual({ accepted: true });
      await expect(confirm).toBeDisabled();
    } else {
      await expect(confirm).toBeDisabled(); await expect(page.getByRole('button', { name: 'Từ chối nhận', exact: true })).toBeDisabled(); expect(receipt).toBeUndefined();
    }
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`buyer-${status}-mobile.png`) });
  });
}

test('seller confirms, prepares and ships, with valid actions replacing each other', async ({ page }, testInfo) => {
  const order = fixture(); const actions: SellerOrderAction[] = [];
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname; let body: unknown = [];
    if (path === '/api/users/me') body = { id: 'seller', name: 'Seller', role: 'USER', joinedAt: order.createdAt };
    else if (path === '/api/seller/orders/order/action') {
      const action = (route.request().postDataJSON() as { action: SellerOrderAction }).action; actions.push(action);
      order.status = action === 'ACCEPT' ? 'PREPARING' : 'SHIPPING'; body = { message: 'Updated' };
    } else if (path === '/api/seller/orders') body = { items: [{ id: order.id, status: order.status, createdAt: order.createdAt, items: order.items, subtotal: 550000, shipping: 30000, discountAmount: 0, total: 580000 }], total: 1, page: 1, limit: 12 };
    else if (path === '/api/seller/orders/order') body = { id: order.id, status: order.status, delivery: { available: true, address: { recipientName: order.address.recipientName, phone: order.address.phone, address: order.address.address } } };
    else if (path === '/api/products' || path === '/api/users/me/products' || path === '/api/orders') body = { items: [], total: 0, page: 1, limit: 100 };
    else if (path === '/api/cart') body = { items: [], totals: order.totals };
    else if (path === '/api/chat/unread') body = { unreadCount: 0 };
    await route.fulfill({ json: body });
  });
  await page.goto('/profile?tab=orders');
  await expect(page.getByRole('button', { name: 'Đã gửi hàng', exact: true })).toHaveCount(0);
  await expect(page.getByText(order.address.phone, { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Xác nhận đơn', exact: true }).click();
  await expect(page.getByText('Đang chuẩn bị hàng', { exact: true })).toBeVisible();
  await expect(page.getByText(order.address.phone, { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Xem thông tin giao nhận', exact: true }).click();
  await expect(page.getByText(order.address.phone, { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Đã gửi hàng', exact: true }).click();
  await expect(page.getByText('Đang giao hàng', { exact: true })).toBeVisible();
  await expect(page.getByText(order.address.phone, { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Từ chối và hoàn kho', exact: true })).toHaveCount(0);
  expect(actions).toEqual(['ACCEPT', 'SHIP']);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('seller-shipping-mobile.png') });
});

for (const outcome of ['unavailable', 'error'] as const) {
  test(`seller delivery detail handles ${outcome} without fabricated contact or persistence`, async ({ page }) => {
    const order = fixture(); let detailReads = 0;
    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname; let body: unknown = [];
      if (path === '/api/users/me') body = { id: 'seller', name: 'Seller', role: 'USER', joinedAt: order.createdAt };
      else if (path === '/api/seller/orders') body = { items: [{ id: order.id, status: 'PREPARING', createdAt: order.createdAt, items: order.items, subtotal: 550000, shipping: 30000, discountAmount: 0, total: 580000 }], total: 1, page: 1, limit: 12 };
      else if (path === '/api/seller/orders/order') {
        detailReads++;
        if (outcome === 'error') { await route.fulfill({ status: 503, json: { message: 'Unavailable' } }); return; }
        body = { delivery: { available: false, reason: 'NOT_IN_DELIVERY_STATE' } };
      } else if (path === '/api/cart') body = { items: [], totals: order.totals };
      else if (path === '/api/products' || path === '/api/users/me/products' || path === '/api/orders') body = { items: [], total: 0, page: 1, limit: 100 };
      await route.fulfill({ json: body });
    });
    await page.goto('/profile?tab=orders');
    await expect(page.getByRole('button', { name: 'Xem thông tin giao nhận', exact: true })).toBeVisible(); expect(detailReads).toBe(0);
    await page.getByRole('button', { name: 'Xem thông tin giao nhận', exact: true }).click();
    await expect(page.getByRole(outcome === 'error' ? 'alert' : 'status').filter({ hasText: outcome === 'error' ? 'Không thể tải thông tin giao nhận' : 'Thông tin giao nhận không khả dụng' })).toBeVisible();
    await expect(page.getByText(order.address.phone, { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => [localStorage.getItem('mamihub-session'), sessionStorage.getItem('mamihub-session')].join(''))).not.toContain(order.address.phone);
  });
}

test('buyer can cancel a pending seller group and sees the authoritative cancelled result', async ({ page }) => {
  const order = fixture(); let cancelled = false;
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname; let body: unknown = [];
    if (path === '/api/users/me') body = { id: 'buyer', name: 'Buyer', role: 'USER', joinedAt: order.createdAt };
    else if (path === '/api/orders/order/sellers/seller/cancel') { cancelled = true; order.status = 'CANCELLED'; order.fulfillments[0].status = 'CANCELLED'; order.payableTotal = 0; body = order; }
    else if (path === '/api/orders/order') body = order;
    else if (path === '/api/orders') body = { items: [order], total: 1, page: 1, limit: 100 };
    else if (path === '/api/products' || path === '/api/users/me/products') body = { items: [], total: 0, page: 1, limit: 100 };
    else if (path === '/api/cart') body = { items: [], totals: order.totals };
    else if (path === '/api/chat/unread') body = { unreadCount: 0 };
    await route.fulfill({ json: body });
  });
  await page.goto('/orders/order'); await page.getByRole('button', { name: 'Hủy nhóm hàng', exact: true }).click();
  await expect(page.getByText('Đã hủy, không cần thanh toán', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hủy nhóm hàng', exact: true })).toHaveCount(0); expect(cancelled).toBe(true);
});

test('rejected delivery shows return handling and seller explicitly receives it before restocking', async ({ page }) => {
  const order = fixture(); order.status = 'RETURN_REQUESTED'; order.fulfillments[0].status = 'RETURN_REQUESTED'; order.inspection = 'REJECTED';
  let received = false;
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname; let body: unknown = [];
    if (path === '/api/users/me') body = { id: 'seller', name: 'Seller', role: 'USER', joinedAt: order.createdAt };
    else if (path === '/api/seller/orders/order/action') { expect(route.request().postDataJSON()).toEqual({ action: 'RECEIVE_RETURN' }); received = true; order.status = 'CANCELLED'; body = { message: 'Updated' }; }
    else if (path === '/api/seller/orders') body = { items: [order], total: 1, page: 1, limit: 12 };
    else if (path === '/api/products' || path === '/api/users/me/products' || path === '/api/orders') body = { items: [], total: 0, page: 1, limit: 100 };
    else if (path === '/api/cart') body = { items: [], totals: order.totals };
    else if (path === '/api/chat/unread') body = { unreadCount: 0 };
    await route.fulfill({ json: body });
  });
  await page.goto('/profile?tab=orders');
  await expect(page.getByText('Chỉ xác nhận hoàn kho sau khi hàng đã quay lại và có thể tiếp tục bán.')).toBeVisible();
  await page.getByRole('button', { name: 'Đã nhận lại và kiểm tra hàng · Hoàn kho', exact: true }).click();
  await expect(page.getByText('Đã hủy', { exact: true })).toBeVisible(); expect(received).toBe(true);
});

test('reserved last item explains availability and disables purchasing', async ({ page }) => {
  const product = { id: 'chair', slug: 'chair', sellerId: 'seller', status: 'RESERVED', listingType: 'SALE', stock: 0, name: 'Ghế ăn IKEA ANTILOP', categoryId: 'chairs',
    price: 550000, originalPrice: 0, images: [], description: 'Ghế ăn còn tốt.', imageAlt: 'Ghế', condition: 'GOOD', conditionDescription: 'Còn tốt', location: 'Hà Nội', ageRangeMonths: { min: 6, max: 12 }, allowCod: true, allowInspection: true, createdAt: '2026-01-01' };
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname; let body: unknown = [];
    if (path === '/api/users/me') body = { id: 'buyer', name: 'Buyer', role: 'USER', joinedAt: '2026-01-01' };
    else if (path === '/api/products/chair') body = product;
    else if (path === '/api/products' || path === '/api/users/me/products' || path === '/api/orders') body = { items: [], total: 0, page: 1, limit: 100 };
    else if (path === '/api/cart') body = { items: [], totals: fixture().totals };
    else if (path === '/api/chat/unread') body = { unreadCount: 0 };
    await route.fulfill({ json: body });
  });
  await page.goto('/products/chair'); await expect(page.locator('#buy-now-btn')).toBeDisabled();
  await expect(page.getByText('Sản phẩm đang được giữ cho người mua đã đặt trước. Hiện chưa thể đặt mua.')).toBeVisible();
});

test('losing checkout displays sold-out error and does not navigate to a fabricated order', async ({ page }) => {
  let inCart = false; let calls = 0;
  const product = { id: 'chair', slug: 'chair', sellerId: 'seller', status: 'ACTIVE', listingType: 'SALE', stock: 1, name: 'Ghế ăn IKEA ANTILOP', categoryId: 'chairs',
    price: 550000, originalPrice: 0, images: [], description: 'Ghế ăn còn tốt.', imageAlt: 'Ghế', condition: 'GOOD', conditionDescription: 'Còn tốt', location: 'Hà Nội', ageRangeMonths: { min: 6, max: 12 }, allowCod: true, allowInspection: true, createdAt: '2026-01-01' };
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname; let body: unknown = [];
    if (path === '/api/users/me') body = { id: 'buyer', name: 'Buyer', role: 'USER', joinedAt: '2026-01-01' };
    else if (path === '/api/products/chair') body = product;
    else if (path === '/api/cart/items/chair') { inCart = true; body = { productId: 'chair', quantity: 1 }; }
    else if (path === '/api/cart') body = { items: inCart ? [{ productId: 'chair', quantity: 1, product }] : [], totals: fixture().totals };
    else if (path === '/api/cart/quote') body = fixture().totals;
    else if (path === '/api/addresses') body = [address];
    else if (path === '/api/orders' && route.request().method() === 'POST') {
      calls++; await route.fulfill({ status: 409, json: { message: 'Sản phẩm vừa hết hàng. Một người mua khác đã đặt trước bạn.' } }); return;
    } else if (path === '/api/products' || path === '/api/users/me/products' || path === '/api/orders') body = { items: [], total: 0, page: 1, limit: 100 };
    else if (path === '/api/chat/unread') body = { unreadCount: 0 };
    await route.fulfill({ json: body });
  });
  await page.goto('/products/chair'); await page.locator('#buy-now-btn').click();
  await expect(page).toHaveURL(/\/checkout$/);
  await page.getByRole('button', { name: /Đặt hàng|Hoàn tất|Thanh toán/ }).last().click();
  await expect(page.getByText('Sản phẩm vừa hết hàng. Một người mua khác đã đặt trước bạn.', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/checkout$/); expect(calls).toBe(1);
});
