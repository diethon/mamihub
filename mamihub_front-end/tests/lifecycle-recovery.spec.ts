import { test, expect, type Page } from '@playwright/test';

const buyer = { id: 'buyer', name: 'Mẹ Lan', role: 'USER', joinedAt: '2026-01-01T00:00:00Z' };
const totals = { subtotal: 100000, shipping: 30000, shippingDiscount: 0, voucherDiscount: 0, total: 130000, savings: 0 };
const item = { productId: 'hidden-product', sellerId: 'seller', productName: 'Xe đẩy đã mua', quantity: 1, unitPrice: 100000, status: 'PREPARING', inspection: null };
const group = { sellerId: 'seller', status: 'PREPARING', inspection: null, productIds: [item.productId], subtotal: 100000, shipping: 30000, discountAmount: 0, total: 130000 };
const order = { id: 'order', userId: buyer.id, buyer, addressId: null, status: 'PREPARING', createdAt: '2026-10-21T00:00:00Z', paymentMethod: 'COD', items: [item], fulfillments: [group], totals, payableTotal: totals.total, shipmentIds: [] };
const pageOf = (items: unknown[]) => ({ items, total: items.length, page: 1, limit: 20 });

async function session(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem('mamihub-session', JSON.stringify({ accessToken: 'test-access', refreshToken: 'test-refresh' })));
}

test('unavailable cart entries can be removed without showing hidden listing content', async ({ page }) => {
  await session(page);
  let removed = false;
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/users/me') return route.fulfill({ json: buyer });
    if (path === '/api/cart/items/hidden-product' && route.request().method() === 'DELETE') {
      removed = true; return route.fulfill({ json: { message: 'Removed' } });
    }
    if (path === '/api/cart') return route.fulfill({ json: { items: [], unavailableItems: removed ? [] : [{ productId: 'hidden-product', quantity: 1 }], totals: { ...totals, subtotal: 0, shipping: 0, total: 0 } } });
    return route.fulfill({ json: ['/api/products', '/api/users/me/products', '/api/orders'].includes(path) ? pageOf([]) : [] });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/cart');
  const section = page.getByRole('region', { name: 'Sản phẩm không còn khả dụng' });
  await expect(section).toBeVisible();
  await expect(section).not.toContainText('hidden-product');
  await page.getByRole('button', { name: 'Xóa các món không khả dụng' }).click();
  await expect(section).toHaveCount(0);
  expect(removed).toBe(true);
});

test('admin cancels a group with a reason, sees refreshed state and audit, and cannot cancel twice', async ({ page }, testInfo) => {
  await session(page);
  let cancelled = false;
  const requests: unknown[] = [];
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/users/me') return route.fulfill({ json: { ...buyer, id: 'admin', role: 'ADMIN' } });
    if (path === '/api/admin/orders/order/sellers/seller/cancel') {
      requests.push(route.request().postDataJSON()); cancelled = true;
      return route.fulfill({ status: 201, json: { message: 'Đã hủy nhóm hàng và hoàn kho.' } });
    }
    if (path === '/api/admin/orders/order') return route.fulfill({ json: cancelled ? { ...order, status: 'CANCELLED', payableTotal: 0, fulfillments: [{ ...group, status: 'CANCELLED' }], items: [{ ...item, status: 'CANCELLED' }] } : order });
    if (path === '/api/admin/audit-logs') return route.fulfill({ json: pageOf(cancelled ? [{ id: 'audit', action: 'CANCEL_ORDER_GROUP', actorName: 'Admin', reason: 'Người bán bị khóa', createdAt: order.createdAt }] : []) });
    if (path === '/api/admin/stats') return route.fulfill({ json: { users: 1, listings: 1, orders: 1, pendingListings: 0, pendingReports: 0 } });
    return route.fulfill({ json: pageOf([]) });
  });
  await page.goto('/admin/orders/order');
  await page.getByRole('button', { name: 'Hủy nhóm hàng 1', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Xác nhận hủy nhóm hàng' }).click();
  await expect(dialog.getByText('Nhập lý do có ít nhất 3 ký tự.')).toBeVisible();
  expect(requests).toEqual([]);
  await dialog.getByLabel('Lý do hủy').fill('Người bán bị khóa');
  await dialog.getByRole('button', { name: 'Xác nhận hủy nhóm hàng' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Hủy nhóm hàng 1', exact: true })).toHaveCount(0);
  await expect(page.getByText('Người bán bị khóa', { exact: true })).toBeVisible();
  await expect(page.getByText('Giá trị các nhóm hàng còn hiệu lực:', { exact: false })).toContainText('0đ');
  expect(requests).toEqual([{ reason: 'Người bán bị khóa' }]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath('admin-order-recovery.png'), fullPage: true });
});

test('buyer can report the purchased listing from order history even if the listing page is unavailable', async ({ page }) => {
  await session(page);
  let report: unknown;
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/users/me') return route.fulfill({ json: buyer });
    if (path === '/api/orders/order') return route.fulfill({ json: order });
    if (path === '/api/orders') return route.fulfill({ json: pageOf([order]) });
    if (path === '/api/reports') { report = route.request().postDataJSON(); return route.fulfill({ status: 201, json: { id: 'report' } }); }
    if (path === '/api/cart') return route.fulfill({ json: { items: [], totals } });
    return route.fulfill({ json: ['/api/products', '/api/users/me/products'].includes(path) ? pageOf([]) : [] });
  });
  await page.goto('/orders/order');
  await page.getByRole('button', { name: 'Báo cáo tin đăng' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Gửi báo cáo' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(report).toMatchObject({ productId: 'hidden-product' });
});
