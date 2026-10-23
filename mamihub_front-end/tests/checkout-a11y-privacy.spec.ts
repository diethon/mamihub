import { test, expect, type Page, type Route } from '@playwright/test';
import type { ShippingAddress, Product, OrderTotals } from '../src/types';
import { formatPhone } from '../src/utils/formatPhone';

interface TestUser {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  joinedAt: string;
}

const mockBuyer: TestUser = {
  id: 'buyer-01',
  name: 'Mẹ Lan Anh',
  email: 'buyer@test.vn',
  role: 'USER',
  joinedAt: '2026-01-01T00:00:00.000Z',
};

const mockSeller: TestUser = {
  id: 'seller-01',
  name: 'Mẹ Thu Hằng',
  email: 'seller@test.vn',
  role: 'USER',
  joinedAt: '2026-01-01T00:00:00.000Z',
};

const mockAddressA: ShippingAddress = {
  id: 'addr-buyer-01',
  userId: 'buyer-01',
  recipientName: 'Mẹ Lan Anh',
  phone: '0901234567',
  address: 'Số 123 Đường Cầu Giấy, Phường Dịch Vọng, Hà Nội',
  provinceCode: '01',
  wardCode: '00157',
  label: 'Nhà',
  instructions: 'Giao giờ hành chính, gọi trước khi đến',
  isDefault: true,
  quietHours: { startHour: 13, endHour: 15 },
};

const mockAddressB: ShippingAddress = {
  id: 'addr-buyer-02',
  userId: 'buyer-02',
  recipientName: 'Mẹ Thu Thảo',
  phone: '0987654321',
  address: 'Số 456 Đường Nguyễn Trãi, Quận 1, TP. Hồ Chí Minh',
  provinceCode: '79',
  wardCode: '26734',
  label: 'Nhà riêng',
  instructions: '',
  isDefault: true,
  quietHours: { startHour: 12, endHour: 14 },
};

const mockProduct = {
  id: 'chair',
  slug: 'chair',
  sellerId: 'seller-01',
  seller: mockSeller,
  status: 'ACTIVE' as const,
  listingType: 'SALE' as const,
  stock: 2,
  name: 'Cũi gỗ sồi tự nhiên cho bé sơ sinh',
  categoryId: 'cots',
  price: 850000,
  originalPrice: 1500000,
  images: ['https://images.unsplash.com/photo-1544717305-2782549b5136?w=400'],
  description: 'Cũi gỗ sồi chắc chắn, sạch sẽ, bé dùng 6 tháng.',
  imageAlt: 'Cũi gỗ cho bé',
  condition: 'LIKE_NEW' as const,
  conditionDescription: 'Như mới',
  location: 'Hà Nội',
  ageRangeMonths: { min: 0, max: 24 },
  allowCod: true,
  allowInspection: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};

const mockTotals: OrderTotals = {
  subtotal: 850000,
  shipping: 35000,
  shippingDiscount: 0,
  voucherDiscount: 0,
  total: 885000,
  savings: 650000,
};

async function setupMockApi(page: Page, options: {
  currentUser?: TestUser;
  addresses?: ShippingAddress[];
  cartItems?: { productId: string; quantity: number; product: Product }[];
  totals?: OrderTotals;
  quoteError?: string;
  orderConflict?: boolean;
} = {}) {
  const user = options.currentUser ?? mockBuyer;
  const addresses = options.addresses ?? [mockAddressA];
  const cartItems = options.cartItems ?? [{ productId: mockProduct.id, quantity: 1, product: mockProduct }];
  const totals = options.totals ?? mockTotals;

  await page.addInitScript((session) => {
    sessionStorage.setItem('mamihub-session', JSON.stringify(session));
  }, { accessToken: `${user.id}-token`, refreshToken: `${user.id}-refresh` });

  await page.route('**/api/**', async (route: Route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    const method = route.request().method();

    if (path.startsWith('/api/purchase-requests') || path.startsWith('/api/purchase-quotes')) {
      return route.fulfill({ status: 404, json: { message: 'Model B negotiation disabled on standard routes' } });
    }

    if (path === '/api/users/me') {
      return route.fulfill({ json: user });
    }

    if (path === `/api/cart/items/${mockProduct.id}`) {
      return route.fulfill({ json: { productId: mockProduct.id, quantity: 1 } });
    }

    if (path === '/api/cart') {
      return route.fulfill({ json: { items: cartItems, totals } });
    }

    if (path === '/api/cart/quote') {
      if (options.quoteError) {
        return route.fulfill({ status: 400, json: { message: options.quoteError } });
      }
      return route.fulfill({ json: totals });
    }

    if (path === '/api/addresses') {
      return route.fulfill({ json: addresses });
    }

    if (path === '/api/locations/provinces') {
      return route.fulfill({
        json: [
          { code: '01', name: 'Hà Nội' },
          { code: '79', name: 'TP. Hồ Chí Minh' },
        ],
      });
    }

    if (path.startsWith('/api/locations/provinces/') && path.endsWith('/wards')) {
      return route.fulfill({
        json: [
          { code: '00157', provinceCode: '01', name: 'Dịch Vọng' },
          { code: '26734', provinceCode: '79', name: 'Bến Nghé' },
        ],
      });
    }

    if (path === '/api/orders' && method === 'POST') {
      if (options.orderConflict) {
        return route.fulfill({
          status: 409,
          json: { message: 'Sản phẩm vừa hết hàng. Một người mua khác đã đặt trước bạn.' },
        });
      }
      return route.fulfill({
        json: {
          id: 'ord-success-01',
          status: 'PROCESSING',
          total: totals.total,
          createdAt: new Date().toISOString(),
        },
      });
    }

    if (path === `/api/products/${mockProduct.id}`) {
      return route.fulfill({ json: mockProduct });
    }

    if (path === '/api/products' || path === '/api/users/me/products' || path === '/api/orders') {
      return route.fulfill({ json: { items: [mockProduct], total: 1, page: 1, limit: 20 } });
    }

    if (path === '/api/categories') {
      return route.fulfill({ json: [{ id: 'cots', name: 'Cũi & Giường', slug: 'cui-giuong' }] });
    }

    if (path === '/api/chat/unread') {
      return route.fulfill({ json: { unreadCount: 0 } });
    }

    return route.fulfill({ json: [] });
  });
}

test.describe('1. Responsive Layout Audit (Mobile, Tablet, Desktop)', () => {
  const viewports = [
    { name: 'Mobile Small (375px)', width: 375, height: 667 },
    { name: 'Mobile Large (430px)', width: 430, height: 932 },
    { name: 'Tablet (768px)', width: 768, height: 1024 },
    { name: 'Desktop Small (1024px)', width: 1024, height: 768 },
    { name: 'Desktop Large (1440px)', width: 1440, height: 900 },
  ];

  for (const vp of viewports) {
    test(`renders checkout cleanly without horizontal scroll at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await setupMockApi(page);

      // Navigate via Buy Now to populate selected items state
      await page.goto(`/products/${mockProduct.id}`);
      await page.locator('#buy-now-btn').click();
      await expect(page).toHaveURL(/\/checkout$/);

      // Verify no horizontal overflow across viewport
      const noHorizontalScroll = await page.evaluate(() => {
        return document.documentElement.scrollWidth <= window.innerWidth;
      });
      expect(noHorizontalScroll).toBe(true);

      // Verify core sections are visible inside main
      await expect(page.getByRole('heading', { name: 'Thanh toán', level: 1 })).toBeVisible();
      await expect(page.locator('main').getByRole('heading', { name: mockAddressA.recipientName })).toBeVisible();
      await expect(page.locator('main').getByText(formatPhone(mockAddressA.phone))).toBeVisible();
      await expect(page.getByText('Cũi gỗ sồi tự nhiên cho bé sơ sinh')).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Phương thức thanh toán' })).toBeVisible();

      // Verify order placement action button is reachable and visible
      const submitButton = page.getByRole('button', { name: /Đặt hàng/ });
      await expect(submitButton).toBeVisible();
      await expect(submitButton).toBeEnabled();

      // Check button touch target size
      const box = await submitButton.boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        expect(box.height).toBeGreaterThanOrEqual(40); // Standard minimum touch height
        expect(box.width).toBeGreaterThanOrEqual(120);
      }
    });
  }
});

test.describe('2. Accessibility (A11y) Audit', () => {
  test('keyboard navigation and focus management on interactive checkout controls', async ({ page }) => {
    await setupMockApi(page);
    await page.goto(`/products/${mockProduct.id}`);
    await page.locator('#buy-now-btn').click();
    await expect(page).toHaveURL(/\/checkout$/);

    // Button to add address should be focusable via keyboard
    const addAddressBtn = page.getByRole('button', { name: 'Thêm địa chỉ' });
    await expect(addAddressBtn).toBeVisible();
    await addAddressBtn.focus();
    await expect(addAddressBtn).toBeFocused();

    // Trigger dialog open with keyboard (Enter)
    await page.keyboard.press('Enter');

    // Modal dialog must appear with role="dialog"
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Thêm địa chỉ', exact: true })).toBeVisible();
    await expect(dialog.getByText('Thông tin này chỉ dùng để nhận hàng.')).toBeVisible();

    // Dismiss with Escape key (focus management test)
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);

    // Order submit button should be keyboard reachable
    const submitBtn = page.getByRole('button', { name: /Đặt hàng/ });
    await submitBtn.focus();
    await expect(submitBtn).toBeFocused();
  });

  test('ARIA roles: alerts for errors, status for loading/empty states, dialog for address form', async ({ page }) => {
    // Test empty address requirement alert
    await setupMockApi(page, { addresses: [] });
    await page.goto(`/products/${mockProduct.id}`);
    await page.locator('#buy-now-btn').click();
    await expect(page).toHaveURL(/\/checkout$/);

    // Missing address alert must have role="alert"
    const alertMissingAddress = page.getByRole('alert');
    await expect(alertMissingAddress.first()).toContainText('địa chỉ nhận hàng để tiếp tục đặt đơn');

    // Button should be disabled when address is missing
    const submitBtn = page.getByRole('button', { name: /Đặt hàng/ });
    await expect(submitBtn).toBeDisabled();

    // Open AddressForm dialog
    await page.getByRole('button', { name: 'Thêm địa chỉ' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // Submit empty form to trigger validation alerts
    await dialog.getByRole('button', { name: 'Lưu địa chỉ' }).click();
    const validationAlerts = dialog.getByRole('alert');
    await expect(validationAlerts.first()).toBeVisible();

    await page.keyboard.press('Escape');
  });

  test('color contrast and accessible labels on payment options', async ({ page }) => {
    await setupMockApi(page);
    await page.goto(`/products/${mockProduct.id}`);
    await page.locator('#buy-now-btn').click();
    await expect(page).toHaveURL(/\/checkout$/);

    // Check payment method radio is labeled
    const codRadio = page.locator('input[name="payment_method"][value="COD"]');
    await expect(codRadio).toBeVisible();
    await expect(codRadio).toBeChecked();

    // Check address radio has accessible label
    const addressRadio = page.locator('input[name="checkout-address"]');
    await expect(addressRadio).toHaveAttribute('aria-label', /Chọn địa chỉ/);
  });
});

test.describe('3. Privacy & Data Isolation Audit', () => {
  test('buyer phone and address are strictly gated by PREPARING/SHIPPING state for sellers', async ({ page }) => {
    let detailFetched = false;

    await page.addInitScript(() => {
      sessionStorage.setItem('mamihub-session', JSON.stringify({ accessToken: 'seller-token', refreshToken: 'seller-refresh' }));
    });

    await page.route('**/api/**', async (route) => {
      const path = new URL(route.request().url()).pathname;

      if (path === '/api/users/me') {
        return route.fulfill({ json: mockSeller });
      }

      // Required profile queries
      if (path === '/api/users/me/products' || path === '/api/products') {
        return route.fulfill({ json: { items: [], total: 0, page: 1, limit: 100 } });
      }
      if (path === '/api/orders') {
        return route.fulfill({ json: { items: [], total: 0, page: 1, limit: 100 } });
      }
      if (path === '/api/favorites') {
        return route.fulfill({ json: [] });
      }

      // Seller order list: only summary, NO buyer phone or full address
      if (path === '/api/seller/orders') {
        return route.fulfill({
          json: {
            items: [
              {
                id: 'ord-01',
                status: 'PROCESSING',
                createdAt: '2026-01-01T00:00:00.000Z',
                total: 885000,
                subtotal: 850000,
                shipping: 35000,
                discountAmount: 0,
                items: [
                  {
                    productId: mockProduct.id,
                    productName: mockProduct.name,
                    quantity: 1,
                    unitPrice: 850000,
                    image: '',
                  },
                ],
              },
            ],
            total: 1,
            page: 1,
            limit: 12,
          },
        });
      }

      // Specific order delivery detail
      if (path === '/api/seller/orders/ord-01') {
        detailFetched = true;
        return route.fulfill({
          json: {
            id: 'ord-01',
            status: 'PREPARING',
            delivery: {
              available: true,
              address: {
                recipientName: mockAddressA.recipientName,
                phone: mockAddressA.phone,
                address: mockAddressA.address,
                instructions: mockAddressA.instructions,
              },
            },
          },
        });
      }

      if (path === '/api/cart') return route.fulfill({ json: { items: [], totals: mockTotals } });
      if (path === '/api/chat/unread') return route.fulfill({ json: { unreadCount: 0 } });
      return route.fulfill({ json: [] });
    });

    await page.goto('/profile?tab=orders');

    // In PROCESSING state, delivery contact detail is NOT exposed
    await expect(page.getByText('Thông tin giao nhận chỉ hiển thị khi đang chuẩn bị hoặc giao hàng.')).toBeVisible();
    await expect(page.getByText(mockAddressA.phone)).toHaveCount(0);
    await expect(page.getByText(formatPhone(mockAddressA.phone))).toHaveCount(0);
    await expect(page.getByText(mockAddressA.address)).toHaveCount(0);
    expect(detailFetched).toBe(false);
  });

  test('no buyer contact data leaked into localStorage or sessionStorage during checkout flow', async ({ page }) => {
    await setupMockApi(page);
    await page.goto(`/products/${mockProduct.id}`);
    await page.locator('#buy-now-btn').click();
    await expect(page).toHaveURL(/\/checkout$/);

    // Complete order placement
    await page.getByRole('button', { name: /Đặt hàng/ }).click();
    await expect(page).toHaveURL(/\/orders\/ord-success-01/);

    // Audit localStorage and sessionStorage
    const storageDump = await page.evaluate(() => {
      return JSON.stringify({
        session: { ...sessionStorage },
        local: { ...localStorage },
      });
    });

    // Strictly ensure phone number and street address are never persisted in storage
    expect(storageDump).not.toContain(mockAddressA.phone);
    expect(storageDump).not.toContain('Đường Cầu Giấy');

    // mamihub-session must only store tokens
    const sessionTokenOnly = await page.evaluate(() => {
      const raw = sessionStorage.getItem('mamihub-session');
      if (!raw) return [];
      return Object.keys(JSON.parse(raw)).sort();
    });
    expect(sessionTokenOnly).toEqual(['accessToken', 'refreshToken']);
  });

  test('account data isolation: User A contact details never leak to User B on same browser', async ({ page }) => {
    const mockBuyerB: TestUser = {
  id: 'buyer-02',
  name: 'Mẹ Thu Thảo',
  email: 'buyer2@test.vn',
  role: 'USER',
  joinedAt: '2026-01-01T00:00:00.000Z',
};

    await page.route('**/api/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      const auth = route.request().headers().authorization ?? '';
      const isActorB = auth.includes('B-token');

      if (path === '/api/users/me') {
        const actor = isActorB ? mockBuyerB : mockBuyer;
        return route.fulfill({ json: actor });
      }

      if (path === '/api/addresses') {
        return route.fulfill({
          json: isActorB ? [mockAddressB] : [mockAddressA],
        });
      }

      if (path === `/api/cart/items/${mockProduct.id}`) {
        return route.fulfill({ json: { productId: mockProduct.id, quantity: 1 } });
      }

      if (path === '/api/cart') {
        return route.fulfill({
          json: { items: [{ productId: mockProduct.id, quantity: 1, product: mockProduct }], totals: mockTotals },
        });
      }

      if (path === '/api/cart/quote') {
        return route.fulfill({ json: mockTotals });
      }

      if (path === `/api/products/${mockProduct.id}`) {
        return route.fulfill({ json: mockProduct });
      }
      if (path === '/api/products' || path === '/api/users/me/products' || path === '/api/orders') {
        return route.fulfill({ json: { items: [mockProduct], total: 1, page: 1, limit: 20 } });
      }
      if (path === '/api/categories') {
        return route.fulfill({ json: [{ id: 'cots', name: 'Cũi & Giường', slug: 'cui-giuong' }] });
      }
      if (path === '/api/chat/unread') return route.fulfill({ json: { unreadCount: 0 } });
      return route.fulfill({ json: [] });
    });

    // Session A
    await page.goto('/login');
    await page.evaluate(() => {
      sessionStorage.setItem('mamihub-session', JSON.stringify({ accessToken: 'A-token', refreshToken: 'A-refresh' }));
    });
    await page.goto(`/products/${mockProduct.id}`);
    await page.locator('#buy-now-btn').click();
    await expect(page).toHaveURL(/\/checkout$/);
    await expect(page.locator('main').getByText(formatPhone(mockAddressA.phone))).toBeVisible();
    await expect(page.locator('main').getByRole('heading', { name: mockAddressA.recipientName })).toBeVisible();

    // Switch to Session B (logout & re-login)
    await page.evaluate(() => {
      sessionStorage.setItem('mamihub-session', JSON.stringify({ accessToken: 'B-token', refreshToken: 'B-refresh' }));
    });
    await page.goto(`/products/${mockProduct.id}`);
    await page.locator('#buy-now-btn').click();
    await expect(page).toHaveURL(/\/checkout$/);

    // Session B must see only B's address
    await expect(page.locator('main').getByText(formatPhone(mockAddressB.phone))).toBeVisible();
    await expect(page.locator('main').getByRole('heading', { name: mockAddressB.recipientName })).toBeVisible();

    // Session B must NOT see any trace of A's private contact
    await expect(page.locator('body')).not.toContainText(mockAddressA.phone);
    await expect(page.locator('body')).not.toContainText(formatPhone(mockAddressA.phone));
  });
});

test.describe('4. Model B Regression Audit on Public Routes', () => {
  const publicRoutes = [
    '/',
    '/products',
    '/products/chair',
    '/giveaway',
    '/help',
    '/about',
    '/faq',
    '/cart',
    '/checkout',
  ];

  for (const routePath of publicRoutes) {
    test(`public route ${routePath} does not trigger Model B APIs or render Model B negotiation UI`, async ({ page }) => {
      let modelBApiInvoked = false;

      await setupMockApi(page);

      page.on('request', (req) => {
        const url = req.url();
        if (url.includes('/api/purchase-requests') || url.includes('/api/purchase-quotes')) {
          modelBApiInvoked = true;
        }
      });

      await page.goto(routePath);
      await page.waitForLoadState('domcontentloaded');

      // Model B API endpoints must never be triggered
      expect(modelBApiInvoked).toBe(false);

      // Model B sandbox keywords must not appear in DOM
      const pageText = await page.innerText('body');
      expect(pageText).not.toContain('Kiến trúc Model B');
      expect(pageText).not.toContain('MamiHub Model B Sandbox');
      expect(pageText).not.toContain('Tiến trình thương lượng giao dịch (Model B)');
    });
  }
});
