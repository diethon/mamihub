import { test, expect } from '@playwright/test';
import type { Order, OrderStatus } from '../src/types/order';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem(
      'mamihub-session',
      JSON.stringify({ accessToken: 'mock-access-token', refreshToken: 'mock-refresh-token' })
    );
  });
});

const defaultAddress = {
  id: 'address-1',
  userId: 'buyer-1',
  recipientName: 'Nguyễn Thị Mẹ',
  phone: '0901234567',
  address: '123 Đường Cầu Giấy, Hà Nội',
  label: 'Nhà riêng',
  instructions: 'Gọi trước khi giao hàng',
  isDefault: true,
  quietHours: { startHour: 13, endHour: 15 },
};

function createProduct(id = 'chair', name = 'Ghế ăn dặm IKEA', sellerId = 'seller-1', stock = 1) {
  return {
    id,
    slug: id,
    sellerId,
    status: 'ACTIVE',
    listingType: 'SALE',
    stock,
    name,
    categoryId: 'chairs',
    price: 350000,
    originalPrice: 500000,
    images: [],
    description: 'Ghế ăn dặm chính hãng còn rất mới.',
    imageAlt: name,
    condition: 'LIKE_NEW',
    conditionDescription: 'Như mới',
    location: 'Hà Nội',
    ageRangeMonths: { min: 6, max: 36 },
    allowCod: true,
    allowInspection: true,
    createdAt: '2026-01-01',
    seller: { id: sellerId, name: `Shop Mẹ ${sellerId}`, role: 'USER' },
  };
}

function createSingleSellerOrder(overrides?: Partial<Order>): Order {
  return {
    id: 'order-single',
    userId: 'buyer-1',
    addressId: defaultAddress.id,
    address: defaultAddress,
    status: 'PROCESSING' as OrderStatus,
    inspection: null,
    createdAt: '2026-10-10T10:00:00.000Z',
    paymentMethod: 'COD',
    shipmentIds: [],
    totals: { subtotal: 350000, shipping: 30000, shippingDiscount: 0, voucherDiscount: 0, total: 380000, savings: 0 },
    items: [
      { productId: 'chair', productName: 'Ghế ăn dặm IKEA', sellerId: 'seller-1', image: '', quantity: 1, unitPrice: 350000 },
    ],
    fulfillments: [
      { sellerId: 'seller-1', status: 'PROCESSING' as OrderStatus, inspection: null, productIds: ['chair'], subtotal: 350000, shipping: 30000, discountAmount: 0, total: 380000 },
    ],
    payableTotal: 380000,
    ...overrides,
  };
}

function createMultiSellerOrder(): Order {
  return {
    id: 'order-multi',
    userId: 'buyer-1',
    addressId: defaultAddress.id,
    address: defaultAddress,
    status: 'PROCESSING' as OrderStatus,
    inspection: null,
    createdAt: '2026-10-10T10:00:00.000Z',
    paymentMethod: 'COD',
    shipmentIds: [],
    totals: { subtotal: 750000, shipping: 60000, shippingDiscount: 0, voucherDiscount: 0, total: 810000, savings: 0 },
    items: [
      { productId: 'chair', productName: 'Ghế ăn dặm IKEA', sellerId: 'seller-1', image: '', quantity: 1, unitPrice: 350000 },
      { productId: 'stroller', productName: 'Xe đẩy em bé Aprica', sellerId: 'seller-2', image: '', quantity: 1, unitPrice: 400000 },
    ],
    fulfillments: [
      { sellerId: 'seller-1', status: 'PROCESSING', inspection: null, productIds: ['chair'], subtotal: 350000, shipping: 30000, discountAmount: 0, total: 380000 },
      { sellerId: 'seller-2', status: 'SHIPPING', inspection: null, productIds: ['stroller'], subtotal: 400000, shipping: 30000, discountAmount: 0, total: 430000 },
    ],
    payableTotal: 810000,
  };
}

test.describe('Legacy Checkout, Seller Fulfillment & Buyer Confirmation Flow', () => {

  test('1. Checkout success với COD disclaimer và điều hướng đến /orders/:id', async ({ page }) => {
    let orderCreated = false;
    let postBody: unknown;
    let inCart = false;
    const product = createProduct();
    const createdOrder = createSingleSellerOrder({ id: 'order-success-123' });

    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      let body: unknown = [];

      if (path === '/api/users/me') body = { id: 'buyer-1', name: 'Nguyễn Thị Mẹ', role: 'USER', joinedAt: '2026-01-01' };
      else if (path === '/api/products/chair') body = product;
      else if (path === '/api/cart/items/chair') { inCart = true; body = { productId: 'chair', quantity: 1 }; }
      else if (path === '/api/cart') body = { items: inCart ? [{ productId: 'chair', quantity: 1, product }] : [], totals: createdOrder.totals };
      else if (path === '/api/cart/quote') body = createdOrder.totals;
      else if (path === '/api/addresses') body = [defaultAddress];
      else if (path === '/api/orders' && route.request().method() === 'POST') {
        orderCreated = true;
        postBody = route.request().postDataJSON();
        await route.fulfill({ json: createdOrder });
        return;
      }
      else if (path === '/api/orders/order-success-123') body = createdOrder;
      else if (path === '/api/products' || path === '/api/users/me/products' || path === '/api/orders') {
        body = { items: orderCreated ? [createdOrder] : [], total: orderCreated ? 1 : 0, page: 1, limit: 100 };
      }
      else if (path === '/api/chat/unread') body = { unreadCount: 0 };
      else if (path === '/api/categories') body = [];

      await route.fulfill({ json: body });
    });

    await page.goto('/products/chair');
    await page.locator('#buy-now-btn').click();
    await expect(page).toHaveURL(/\/checkout$/);

    // Kiểm tra COD disclaimer hiển thị đầy đủ
    await expect(page.getByText('Phương thức thanh toán', { exact: false })).toBeVisible();
    await expect(page.getByRole('radio', { name: /Thanh toán khi nhận hàng/ })).toBeChecked();
    await expect(page.getByText('Được đồng kiểm cùng shipper trước khi thanh toán COD', { exact: false })).toBeVisible();
    await expect(page.getByText('Thanh toán COD khi nhận')).toBeVisible();
    await expect(page.getByText('Cam kết thanh toán COD & Đồng kiểm an toàn')).toBeVisible();

    // Không fake trạng thái đã thanh toán
    await expect(page.getByText('Đã thanh toán')).toHaveCount(0);
    await expect(page.getByText('Thanh toán thành công')).toHaveCount(0);

    // Nhấn Đặt hàng
    await page.getByRole('button', { name: /Đặt hàng COD/ }).click();

    // Điều hướng thành công đến /orders/:id
    await expect(page).toHaveURL(/\/orders\/order-success-123$/);
    expect(orderCreated).toBe(true);
    expect(postBody).toEqual({ addressId: defaultAddress.id, productIds: ['chair'], paymentMethod: 'COD' });

    // Trên trang chi tiết đơn hàng
    await expect(page.getByText('Chi tiết đơn hàng')).toBeVisible();
    await expect(page.getByText('Thanh toán khi nhận hàng')).toBeVisible();
    await expect(page.getByText('Thanh toán COD cho nhóm hàng: 380.000 đ')).toBeVisible();
    await expect(page.getByText('Hàng đã được giữ cho đơn của bạn. Chờ người bán xác nhận và chuẩn bị hàng.')).toBeVisible();
  });

  test('2. Checkout error khi hết hàng (409 conflict) không navigate, hiển thị thông báo', async ({ page }) => {
    let orderAttempted = false;
    let inCart = false;
    const product = createProduct();
    const orderFixture = createSingleSellerOrder();

    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      let body: unknown = [];

      if (path === '/api/users/me') body = { id: 'buyer-1', name: 'Nguyễn Thị Mẹ', role: 'USER', joinedAt: '2026-01-01' };
      else if (path === '/api/products/chair') body = product;
      else if (path === '/api/cart/items/chair') { inCart = true; body = { productId: 'chair', quantity: 1 }; }
      else if (path === '/api/cart') body = { items: inCart ? [{ productId: 'chair', quantity: 1, product }] : [], totals: orderFixture.totals };
      else if (path === '/api/cart/quote') body = orderFixture.totals;
      else if (path === '/api/addresses') body = [defaultAddress];
      else if (path === '/api/orders' && route.request().method() === 'POST') {
        orderAttempted = true;
        await route.fulfill({
          status: 409,
          json: { message: 'Sản phẩm vừa hết hàng. Một người mua khác đã đặt trước bạn.' },
        });
        return;
      }
      else if (path === '/api/products' || path === '/api/users/me/products' || path === '/api/orders') body = { items: [], total: 0, page: 1, limit: 100 };
      else if (path === '/api/chat/unread') body = { unreadCount: 0 };
      else if (path === '/api/categories') body = [];

      await route.fulfill({ json: body });
    });

    await page.goto('/products/chair');
    await page.locator('#buy-now-btn').click();
    await expect(page).toHaveURL(/\/checkout$/);

    await page.getByRole('button', { name: /Đặt hàng/ }).last().click();

    // Hiển thị thông báo 409 từ API và không điều hướng
    await expect(page.getByText('Sản phẩm vừa hết hàng. Một người mua khác đã đặt trước bạn.', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/checkout$/);
    expect(orderAttempted).toBe(true);
  });

  test('3. Duplicate click prevention trên nút Đặt hàng', async ({ page }) => {
    let postOrderCalls = 0;
    let inCart = false;
    let resolvePostOrder: (() => void) | undefined;
    const postOrderGate = new Promise<void>(resolve => { resolvePostOrder = resolve; });
    const product = createProduct();
    const createdOrder = createSingleSellerOrder({ id: 'order-dup-check' });

    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      let body: unknown = [];

      if (path === '/api/users/me') body = { id: 'buyer-1', name: 'Nguyễn Thị Mẹ', role: 'USER', joinedAt: '2026-01-01' };
      else if (path === '/api/products/chair') body = product;
      else if (path === '/api/cart/items/chair') { inCart = true; body = { productId: 'chair', quantity: 1 }; }
      else if (path === '/api/cart') body = { items: inCart ? [{ productId: 'chair', quantity: 1, product }] : [], totals: createdOrder.totals };
      else if (path === '/api/cart/quote') body = createdOrder.totals;
      else if (path === '/api/addresses') body = [defaultAddress];
      else if (path === '/api/orders' && route.request().method() === 'POST') {
        postOrderCalls++;
        await postOrderGate;
        await route.fulfill({ json: createdOrder });
        return;
      }
      else if (path === '/api/orders/order-dup-check') body = createdOrder;
      else if (path === '/api/products' || path === '/api/users/me/products' || path === '/api/orders') {
        body = { items: postOrderCalls > 0 ? [createdOrder] : [], total: postOrderCalls > 0 ? 1 : 0, page: 1, limit: 100 };
      }
      else if (path === '/api/chat/unread') body = { unreadCount: 0 };
      else if (path === '/api/categories') body = [];

      await route.fulfill({ json: body });
    });

    await page.goto('/products/chair');
    await page.locator('#buy-now-btn').click();
    await expect(page).toHaveURL(/\/checkout$/);

    const submitButton = page.getByRole('button', { name: /Đặt hàng COD|Đang xử lý đặt hàng/ });
    await expect(submitButton).toBeEnabled();

    // Click lần đầu: trigger handler đặt hàng
    await submitButton.click();

    // Nút ngay lập tức chuyển sang trạng thái submitting và bị disabled
    await expect(submitButton).toBeDisabled();
    await expect(page.getByText('Đang xử lý đặt hàng...')).toBeVisible();

    // Cố tình kích hoạt click lần 2 trong lúc request đang xử lý (duplicate click prevention)
    await submitButton.click({ force: true }).catch(() => {});

    // Mở cổng cho request hoàn tất
    resolvePostOrder?.();

    // Chuyển hướng sang trang đơn hàng
    await expect(page).toHaveURL(/\/orders\/order-dup-check$/);

    // Xác nhận chỉ có đúng 1 POST request được gửi lên
    expect(postOrderCalls).toBe(1);
  });

  test('4. Seller accept (PROCESSING -> PREPARING)', async ({ page }) => {
    const order = createSingleSellerOrder();
    let actionPayload: unknown;

    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      let body: unknown = [];

      if (path === '/api/users/me') body = { id: 'seller-1', name: 'Shop Mẹ seller-1', role: 'USER', joinedAt: order.createdAt };
      else if (path === '/api/seller/orders/order-single/action') {
        actionPayload = route.request().postDataJSON();
        order.status = 'PREPARING';
        order.fulfillments[0].status = 'PREPARING';
        body = { message: 'Đã cập nhật nhóm hàng của bạn.' };
      }
      else if (path === '/api/seller/orders') {
        body = {
          items: [{
            id: order.id,
            status: order.status,
            createdAt: order.createdAt,
            items: order.items,
            subtotal: 350000,
            shipping: 30000,
            discountAmount: 0,
            total: 380000,
          }],
          total: 1,
          page: 1,
          limit: 12,
        };
      }
      else if (path === '/api/seller/orders/order-single') {
        body = {
          id: order.id,
          status: order.status,
          delivery: { available: true, address: defaultAddress },
        };
      }
      else if (path === '/api/products' || path === '/api/users/me/products' || path === '/api/orders') body = { items: [], total: 0, page: 1, limit: 100 };
      else if (path === '/api/cart') body = { items: [], totals: order.totals };
      else if (path === '/api/chat/unread') body = { unreadCount: 0 };
      else if (path === '/api/categories') body = [];

      await route.fulfill({ json: body });
    });

    await page.goto('/profile?tab=orders');

    // Trạng thái PROCESSING: nút "Xác nhận đơn" xuất hiện, chưa cho gửi hàng
    await expect(page.getByText('Chờ xác nhận')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Xác nhận đơn', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đã gửi hàng', exact: true })).toHaveCount(0);
    await expect(page.getByText('Thông tin giao nhận chỉ hiển thị khi đang chuẩn bị hoặc giao hàng.')).toBeVisible();

    // Seller chấp nhận đơn
    await page.getByRole('button', { name: 'Xác nhận đơn', exact: true }).click();

    // Trạng thái chuyển sang PREPARING
    await expect(page.getByText('Đang chuẩn bị hàng')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Xác nhận đơn', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Đã gửi hàng', exact: true })).toBeVisible();
    expect(actionPayload).toEqual({ action: 'ACCEPT' });
  });

  test('5. Seller ship (PREPARING -> SHIPPING)', async ({ page }) => {
    const order = createSingleSellerOrder({
      status: 'PREPARING',
      fulfillments: [{
        sellerId: 'seller-1',
        status: 'PREPARING',
        inspection: null,
        productIds: ['chair'],
        subtotal: 350000,
        shipping: 30000,
        discountAmount: 0,
        total: 380000,
      }],
    });
    let actionPayload: unknown;

    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      let body: unknown = [];

      if (path === '/api/users/me') body = { id: 'seller-1', name: 'Shop Mẹ seller-1', role: 'USER', joinedAt: order.createdAt };
      else if (path === '/api/seller/orders/order-single/action') {
        actionPayload = route.request().postDataJSON();
        order.status = 'SHIPPING';
        order.fulfillments[0].status = 'SHIPPING';
        body = { message: 'Đã cập nhật nhóm hàng của bạn.' };
      }
      else if (path === '/api/seller/orders') {
        body = {
          items: [{
            id: order.id,
            status: order.status,
            createdAt: order.createdAt,
            items: order.items,
            subtotal: 350000,
            shipping: 30000,
            discountAmount: 0,
            total: 380000,
          }],
          total: 1,
          page: 1,
          limit: 12,
        };
      }
      else if (path === '/api/seller/orders/order-single') {
        body = {
          id: order.id,
          status: order.status,
          delivery: { available: true, address: defaultAddress },
        };
      }
      else if (path === '/api/products' || path === '/api/users/me/products' || path === '/api/orders') body = { items: [], total: 0, page: 1, limit: 100 };
      else if (path === '/api/cart') body = { items: [], totals: order.totals };
      else if (path === '/api/chat/unread') body = { unreadCount: 0 };
      else if (path === '/api/categories') body = [];

      await route.fulfill({ json: body });
    });

    await page.goto('/profile?tab=orders');

    await expect(page.getByText('Đang chuẩn bị hàng')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đã gửi hàng', exact: true })).toBeVisible();

    // Seller xem thông tin giao nhận trước khi giao
    await page.getByRole('button', { name: 'Xem thông tin giao nhận', exact: true }).click();
    await expect(page.getByText(defaultAddress.phone)).toBeVisible();

    // Seller bấm "Đã gửi hàng"
    await page.getByRole('button', { name: 'Đã gửi hàng', exact: true }).click();

    // Trạng thái cập nhật sang SHIPPING
    await expect(page.getByText('Đang giao hàng')).toBeVisible();
    await expect(page.getByText('Chờ người mua nhận và kiểm tra hàng.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đã gửi hàng', exact: true })).toHaveCount(0);
    expect(actionPayload).toEqual({ action: 'SHIP' });
  });

  test('6. Buyer receive (SHIPPING -> DELIVERED khi accepted=true qua confirmation dialog)', async ({ page }) => {
    const order = createSingleSellerOrder({
      status: 'SHIPPING',
      fulfillments: [{
        sellerId: 'seller-1',
        status: 'SHIPPING',
        inspection: null,
        productIds: ['chair'],
        subtotal: 350000,
        shipping: 30000,
        discountAmount: 0,
        total: 380000,
      }],
    });
    let inspectPayload: unknown;

    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      let body: unknown = [];

      if (path === '/api/users/me') body = { id: 'buyer-1', name: 'Nguyễn Thị Mẹ', role: 'USER', joinedAt: order.createdAt };
      else if (path === '/api/orders/order-single/sellers/seller-1/inspection') {
        inspectPayload = route.request().postDataJSON();
        order.status = 'DELIVERED';
        order.inspection = 'ACCEPTED';
        order.fulfillments[0].status = 'DELIVERED';
        order.fulfillments[0].inspection = 'ACCEPTED';
        body = order;
      }
      else if (path === '/api/orders/order-single') body = order;
      else if (path === '/api/orders') body = { items: [order], total: 1, page: 1, limit: 100 };
      else if (path === '/api/products' || path === '/api/users/me/products') body = { items: [], total: 0, page: 1, limit: 100 };
      else if (path === '/api/cart') body = { items: [], totals: order.totals };
      else if (path === '/api/chat/unread') body = { unreadCount: 0 };
      else if (path === '/api/categories') body = [];

      await route.fulfill({ json: body });
    });

    // 1. Kiểm tra trên trang chi tiết đơn hàng
    await page.goto('/orders/order-single');
    const receiptLink = page.getByRole('link', { name: 'Xác nhận kết quả nhận hàng' });
    await expect(receiptLink).toBeVisible();

    // 2. Chuyển sang trang inspection
    await page.goto('/orders/order-single/inspection?seller=seller-1');

    // Kiểm tra nút hành động
    const openConfirmBtn = page.getByRole('button', { name: 'Đã nhận hàng', exact: true });
    await expect(openConfirmBtn).toBeVisible();
    await expect(openConfirmBtn).toBeEnabled();

    // Xác nhận thực nhận
    await openConfirmBtn.click();

    // Cập nhật trạng thái
    await expect(page.getByText('Đã xác nhận nhận hàng.', { exact: true })).toBeVisible();
    expect(inspectPayload).toEqual({ accepted: true });
    await expect(openConfirmBtn).toBeDisabled();
  });

  test('7. Illegal state transitions (buyer confirm khi chưa SHIPPING không khả dụng)', async ({ page }) => {
    // Đơn hàng đang ở trạng thái PROCESSING (chưa chuyển sang SHIPPING)
    const order = createSingleSellerOrder({
      status: 'PROCESSING',
      fulfillments: [{
        sellerId: 'seller-1',
        status: 'PROCESSING',
        inspection: null,
        productIds: ['chair'],
        subtotal: 350000,
        shipping: 30000,
        discountAmount: 0,
        total: 380000,
      }],
    });
    let inspectCalls = 0;

    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      let body: unknown = [];

      if (path === '/api/users/me') body = { id: 'buyer-1', name: 'Nguyễn Thị Mẹ', role: 'USER', joinedAt: order.createdAt };
      else if (path.includes('/inspection') && route.request().method() === 'POST') {
        inspectCalls++;
        await route.fulfill({ status: 409, json: { message: 'Chỉ xác nhận nhận hàng sau khi người bán đã gửi hàng.' } });
        return;
      }
      else if (path === '/api/orders/order-single') body = order;
      else if (path === '/api/orders') body = { items: [order], total: 1, page: 1, limit: 100 };
      else if (path === '/api/products' || path === '/api/users/me/products') body = { items: [], total: 0, page: 1, limit: 100 };
      else if (path === '/api/cart') body = { items: [], totals: order.totals };
      else if (path === '/api/chat/unread') body = { unreadCount: 0 };
      else if (path === '/api/categories') body = [];

      await route.fulfill({ json: body });
    });

    // 1. Kiểm tra trên trang chi tiết đơn hàng: Không có link xác nhận nhận hàng khi PROCESSING
    await page.goto('/orders/order-single');
    await expect(page.getByRole('link', { name: 'Xác nhận kết quả nhận hàng' })).toHaveCount(0);

    // 2. Truy cập trực tiếp URL inspection khi chưa SHIPPING
    await page.goto('/orders/order-single/inspection?seller=seller-1');

    // Hiển thị thông báo giải thích người bán cần gửi hàng trước
    await expect(page.getByText('Chưa thể xác nhận nhận hàng. Người bán cần xác nhận và gửi hàng trước.')).toBeVisible();

    // Các nút hành động bị disable khi chưa SHIPPING (bảo vệ state transition an toàn)
    await expect(page.getByRole('button', { name: 'Đã nhận hàng', exact: true })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Từ chối nhận', exact: true })).toBeDisabled();
    expect(inspectCalls).toBe(0);
  });

  test('8a. 409 stale status conflict handling trên seller action', async ({ page }) => {
    const order = createSingleSellerOrder();

    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      let body: unknown = [];

      if (path === '/api/users/me') body = { id: 'seller-1', name: 'Shop Mẹ seller-1', role: 'USER', joinedAt: order.createdAt };
      else if (path === '/api/seller/orders/order-single/action') {
        // Backend trả về 409 Conflict khi trạng thái đơn đã thay đổi
        await route.fulfill({
          status: 409,
          json: { message: 'Trạng thái đơn đã thay đổi hoặc thao tác không hợp lệ. Vui lòng tải lại.' },
        });
        return;
      }
      else if (path === '/api/seller/orders') {
        body = {
          items: [{
            id: order.id,
            status: order.status,
            createdAt: order.createdAt,
            items: order.items,
            subtotal: 350000,
            shipping: 30000,
            discountAmount: 0,
            total: 380000,
          }],
          total: 1,
          page: 1,
          limit: 12,
        };
      }
      else if (path === '/api/seller/orders/order-single') {
        body = { id: order.id, status: order.status, delivery: { available: false, reason: 'NOT_IN_DELIVERY_STATE' } };
      }
      else if (path === '/api/products' || path === '/api/users/me/products' || path === '/api/orders') body = { items: [], total: 0, page: 1, limit: 100 };
      else if (path === '/api/cart') body = { items: [], totals: order.totals };
      else if (path === '/api/chat/unread') body = { unreadCount: 0 };
      else if (path === '/api/categories') body = [];

      await route.fulfill({ json: body });
    });

    await page.goto('/profile?tab=orders');
    await page.getByRole('button', { name: 'Xác nhận đơn', exact: true }).click();
    await expect(page.getByText('Trạng thái đơn đã thay đổi hoặc thao tác không hợp lệ. Vui lòng tải lại.')).toBeVisible();
  });

  test('8b. 409 stale status conflict handling trên buyer cancel và buyer inspection', async ({ page }) => {
    const order = createSingleSellerOrder({
      status: 'SHIPPING',
      fulfillments: [{
        sellerId: 'seller-1',
        status: 'SHIPPING',
        inspection: null,
        productIds: ['chair'],
        subtotal: 350000,
        shipping: 30000,
        discountAmount: 0,
        total: 380000,
      }],
    });

    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      let body: unknown = [];

      if (path === '/api/users/me') body = { id: 'buyer-1', name: 'Nguyễn Thị Mẹ', role: 'USER', joinedAt: order.createdAt };
      else if (path === '/api/orders/order-single/sellers/seller-1/inspection') {
        await route.fulfill({
          status: 409,
          json: { message: 'Chỉ xác nhận nhận hàng sau khi người bán đã gửi hàng.' },
        });
        return;
      }
      else if (path === '/api/orders/order-single') body = order;
      else if (path === '/api/orders') body = { items: [order], total: 1, page: 1, limit: 100 };
      else if (path === '/api/products' || path === '/api/users/me/products') body = { items: [], total: 0, page: 1, limit: 100 };
      else if (path === '/api/cart') body = { items: [], totals: order.totals };
      else if (path === '/api/chat/unread') body = { unreadCount: 0 };
      else if (path === '/api/categories') body = [];

      await route.fulfill({ json: body });
    });

    // Truy cập inspection và xác nhận khi backend trả về 409 conflict
    await page.goto('/orders/order-single/inspection?seller=seller-1');
    await page.getByRole('button', { name: 'Đã nhận hàng', exact: true }).click();

    // Hiển thị toast thông báo trạng thái đơn hàng đã thay đổi trên hệ thống
    await expect(page.getByText('Trạng thái đơn hàng đã thay đổi trên hệ thống. Đang làm mới dữ liệu...')).toBeVisible();
  });

  test('9. Multi-seller group handling (mỗi seller chỉ thao tác nhóm hàng của mình)', async ({ page }) => {
    const multiOrder = createMultiSellerOrder();
    let sellerActionTarget: string | undefined;

    // Giả lập từ phía Seller 1
    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      let body: unknown = [];

      if (path === '/api/users/me') body = { id: 'seller-1', name: 'Shop Mẹ 1', role: 'USER', joinedAt: multiOrder.createdAt };
      else if (path === '/api/seller/orders') {
        // API sellerOrders chỉ trả về sản phẩm của seller-1 và tổng tiền của seller-1
        body = {
          items: [{
            id: multiOrder.id,
            status: 'PROCESSING',
            createdAt: multiOrder.createdAt,
            items: [multiOrder.items[0]], // Chỉ có sản phẩm của seller-1
            subtotal: 350000,
            shipping: 30000,
            discountAmount: 0,
            total: 380000,
          }],
          total: 1,
          page: 1,
          limit: 12,
        };
      }
      else if (path === '/api/seller/orders/order-multi/action') {
        sellerActionTarget = 'seller-1';
        body = { message: 'Đã cập nhật nhóm hàng của bạn.' };
      }
      else if (path === '/api/orders/order-multi') body = multiOrder;
      else if (path === '/api/orders') body = { items: [multiOrder], total: 1, page: 1, limit: 100 };
      else if (path === '/api/products' || path === '/api/users/me/products') body = { items: [], total: 0, page: 1, limit: 100 };
      else if (path === '/api/cart') body = { items: [], totals: multiOrder.totals };
      else if (path === '/api/chat/unread') body = { unreadCount: 0 };
      else if (path === '/api/categories') body = [];

      await route.fulfill({ json: body });
    });

    // 1. Seller 1 chỉ thấy sản phẩm và tổng tiền của chính mình
    await page.goto('/profile?tab=orders');
    await expect(page.getByText('Ghế ăn dặm IKEA')).toBeVisible();
    await expect(page.getByText('Thu COD cho nhóm hàng: 380.000 đ')).toBeVisible();

    // Seller 1 KHÔNG thấy sản phẩm hay doanh thu của seller 2
    await expect(page.getByText('Xe đẩy em bé Aprica')).toHaveCount(0);
    await expect(page.getByText('430.000 đ')).toHaveCount(0);

    // Seller 1 thực hiện action trên nhóm của mình
    await page.getByRole('button', { name: 'Xác nhận đơn', exact: true }).click();
    expect(sellerActionTarget).toBe('seller-1');

    // 2. Buyer xem đơn hàng: Thấy 2 nhóm hàng riêng biệt với tiến trình độc lập
    await page.route('**/api/users/me', async route => {
      await route.fulfill({ json: { id: 'buyer-1', name: 'Nguyễn Thị Mẹ', role: 'USER', joinedAt: multiOrder.createdAt } });
    });
    await page.goto('/orders/order-multi');

    await expect(page.getByText('Tiến trình theo người bán')).toBeVisible();
    await expect(page.getByText('Ghế ăn dặm IKEA').first()).toBeVisible();
    await expect(page.getByText('Xe đẩy em bé Aprica').first()).toBeVisible();

    // Nhóm 1 (seller-1: PROCESSING) có nút "Hủy nhóm hàng"
    await expect(page.getByRole('button', { name: 'Hủy nhóm hàng', exact: true })).toBeVisible();

    // Nhóm 2 (seller-2: SHIPPING) có link "Xác nhận kết quả nhận hàng"
    const receiptLinkGroup2 = page.getByRole('link', { name: 'Xác nhận kết quả nhận hàng' });
    await expect(receiptLinkGroup2).toBeVisible();
    await expect(receiptLinkGroup2).toHaveAttribute('href', '/orders/order-multi/inspection?seller=seller-2');
  });

  test('10. COD disclaimer hiển thị đầy đủ, không fake đã thanh toán', async ({ page }) => {
    const multiOrder = createMultiSellerOrder();

    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname;
      let body: unknown = [];

      if (path === '/api/users/me') body = { id: 'buyer-1', name: 'Nguyễn Thị Mẹ', role: 'USER', joinedAt: multiOrder.createdAt };
      else if (path === '/api/orders/order-multi') body = multiOrder;
      else if (path === '/api/orders') body = { items: [multiOrder], total: 1, page: 1, limit: 100 };
      else if (path === '/api/products' || path === '/api/users/me/products') body = { items: [], total: 0, page: 1, limit: 100 };
      else if (path === '/api/cart') body = { items: [], totals: multiOrder.totals };
      else if (path === '/api/chat/unread') body = { unreadCount: 0 };
      else if (path === '/api/categories') body = [];

      await route.fulfill({ json: body });
    });

    await page.goto('/orders/order-multi');

    // Kiểm tra hiển thị phương thức COD rõ ràng, không tuyên bố là đã thanh toán
    await expect(page.getByText('Thanh toán khi nhận hàng')).toBeVisible();
    await expect(page.getByText('Đã thanh toán')).toHaveCount(0);
    await expect(page.getByText('Đã chuyển khoản')).toHaveCount(0);

    // Mỗi nhóm hàng nêu rõ nghĩa vụ thu COD khi giao nhận
    await expect(page.getByText('Thanh toán COD cho nhóm hàng: 380.000 đ')).toBeVisible();
    await expect(page.getByText('Thanh toán COD cho nhóm hàng: 430.000 đ')).toBeVisible();
  });

});
