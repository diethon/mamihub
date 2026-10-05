import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

await mkdir('.cache/redesign', { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const route = process.argv[2] ?? '/products';
  const authenticated = /^\/(profile|messages|cart|checkout|listings|orders|exchanges|admin)(\/|\?|$)/.test(route);
  if (authenticated) {
    process.loadEnvFile('../mevebe_back-end/.env');
    const response = await fetch('http://localhost:3000/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: route.startsWith('/admin') ? 'admin@mamihub.test' : 'buyer@mamihub.test', password: process.env.SEED_DEMO_PASSWORD }) });
    if (!response.ok) throw new Error(`Visual authentication failed: ${response.status}`);
    const session = await response.json();
    await page.addInitScript(({ accessToken, refreshToken }) => sessionStorage.setItem('mamihub-session', JSON.stringify({ accessToken, refreshToken })), { accessToken: session.accessToken, refreshToken: session.refreshToken });
  }
  for (const width of [390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`http://localhost:5173${route}`);
    await page.locator('.mamihub-header').waitFor();
    await page.getByRole('main').waitFor();
    if (route.startsWith('/profile')) await page.getByRole('navigation', { name: 'Tài khoản Mamihub' }).waitFor();
    else if (route.startsWith('/messages')) await page.getByRole('heading', { name: 'Tin nhắn', exact: true }).waitFor();
    else if (route === '/products') await page.getByRole('heading', { name: 'Khám phá sản phẩm', exact: true }).waitFor();
    else if (route.startsWith('/products/')) await page.locator('#main-gallery-view').waitFor();
    else if (route === '/cart') await page.getByRole('heading', { name: 'Giỏ hàng của mẹ', exact: false }).waitFor();
    else if (route.startsWith('/listings/new')) await page.getByRole('heading', { name: /Tạo tin đăng mới|Chỉnh sửa tin đăng/, exact: true }).waitFor();
    else if (route === '/exchanges') await page.getByRole('heading', { name: /Trao đổi và cho tặng|Yêu cầu nhận đồ/, exact: false }).waitFor();
    else if (route === '/admin') await page.getByRole('navigation', { name: 'Quản lý', exact: true }).waitFor();
    else if (route === '/checkout') await page.getByRole('heading', { name: 'Thanh toán', exact: true }).waitFor();
    else await page.locator('.mamihub-header').getByRole('button', { name: 'Danh mục', exact: true }).waitFor();
    if (route === '/exchanges') await page.getByText('Đang tải yêu cầu...', { exact: true }).waitFor({ state: 'hidden' });
    if (route === '/admin') await page.getByText('Đang tải dữ liệu...', { exact: true }).waitFor({ state: 'hidden' });
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all(document.getAnimations().filter(animation => animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {}))); });
    await page.screenshot({ path: `.cache/redesign/${route.replace(/[^a-z0-9]/gi, '-')}-${width}.png` });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    console.log(JSON.stringify({ width, overflow, header: await page.locator('.mamihub-header').boundingBox() }));
    if (overflow) throw new Error(`Horizontal overflow at ${width}px`);
  }
  if (route.startsWith('/profile')) {
    if (route === '/profile/addresses') {
      await page.getByRole('button', { name: 'Thêm địa chỉ', exact: true }).click();
      await page.getByRole('dialog').waitFor();
      await page.setViewportSize({ width: 390, height: 900 });
      await page.evaluate(async () => { await Promise.all(document.getAnimations().filter(animation => animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {}))); });
      await page.screenshot({ path: '.cache/redesign/address-dialog-390.png' });
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw new Error('Address dialog overflow');
      await page.keyboard.press('Escape');
    }
    if (route === '/profile') {
      await page.getByRole('button', { name: 'Chỉnh sửa hồ sơ', exact: true }).click();
      await page.getByRole('dialog').waitFor();
      await page.setViewportSize({ width: 390, height: 900 });
      await page.evaluate(async () => { await Promise.all(document.getAnimations().filter(animation => animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {}))); });
      await page.screenshot({ path: '.cache/redesign/edit-profile-390.png' });
      if (await page.getByRole('textbox', { name: 'Email', exact: true }).isEditable()) throw new Error('Profile email must be read-only');
      await page.keyboard.press('Escape');
    }
    await page.getByRole('button', { name: 'Menu tài khoản' }).click();
    await page.getByRole('menuitem', { name: 'Sổ địa chỉ', exact: true }).click();
    await page.waitForURL('**/profile/addresses');
    console.log('Profile account menu and address route passed');
  } else {
  await page.getByRole('textbox', { name: 'Tìm kiếm sản phẩm', exact: true }).fill('xe đẩy');
  await page.getByRole('textbox', { name: 'Tìm kiếm sản phẩm', exact: true }).press('Enter');
  await page.waitForURL('**/products?q=*');
  if (new URL(page.url()).searchParams.get('q') !== 'xe đẩy') throw new Error('Search query changed');
  await page.locator('.mamihub-header').getByRole('button', { name: 'Danh mục', exact: true }).click();
  await page.getByRole('menu').waitFor();
  console.log('Header search and category dropdown passed');
  }
} finally {
  await browser.close();
}
