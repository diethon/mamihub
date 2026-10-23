const { _android: android } = require('playwright');
const { expect } = require('@playwright/test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const output = path.resolve(__dirname, '../../.tmp/android-qa');
fs.mkdirSync(output, { recursive: true });

(async () => {
  const devices = await android.devices();
  const device = devices.find(item => process.env.ANDROID_SERIAL
    ? item.serial() === process.env.ANDROID_SERIAL : item.serial().startsWith('emulator-'));
  if (!device) throw new Error('Start an Android emulator first, or explicitly select ANDROID_SERIAL.');
  const report = { device: device.model(), serial: device.serial(), accountSignInVerified: false, status: 'running' };
  const previousStayAwake = (await device.shell('settings get global stay_on_while_plugged_in')).toString().trim();
  try {
    await device.shell('svc power stayon true');
    await device.shell('input keyevent 224');
    await device.installApk(path.resolve(__dirname, '../artifacts/MamiHub-1.0.0-debug.apk'));
    await device.shell('am force-stop shop.mamihub.app');
    await device.shell('am start -n shop.mamihub.app/.MainActivity');
    const webview = await device.webView({ pkg: 'shop.mamihub.app' }, { timeout: 60000 });
    const page = await webview.page();
    page.setDefaultTimeout(45000);
    const errors = [];
    report.errors = errors;
    page.on('pageerror', error => errors.push(error.message));
    await expect(page.locator('.mamihub-header')).toBeVisible();
    report.runtime = await page.evaluate(() => ({
      platform: window.Capacitor.getPlatform(), origin: location.origin,
      secure: window.isSecureContext, overflow: document.documentElement.scrollWidth - innerWidth,
    }));
    assert.equal(report.runtime.platform, 'android');
    assert.equal(report.runtime.origin, 'https://app.mamihub.shop');
    assert.equal(report.runtime.overflow, 0);
    // A freshly booted emulator may still be bringing its network online.
    const apiAttempts = [];
    await expect.poll(async () => {
      report.api = await page.evaluate(async () => {
        try {
          const result = await fetch('https://api.mamihub.shop/api/categories', { credentials: 'include' });
          return { status: result.status, validArray: Array.isArray(await result.json()) };
        } catch { return { status: 0, validArray: false }; }
      });
      apiAttempts.push(report.api.status);
      return report.api.status;
    }, { timeout: 45000 }).toBe(200);
    report.apiAttempts = apiAttempts;
    assert.equal(report.api.status, 200);
    assert.equal(report.api.validArray, true);
    await device.screenshot({ path: path.join(output, 'home.png') });
    await page.locator('a[href="/login"]').first().click();
    await expect(page.getByRole('heading', { name: 'Chào mừng trở lại' })).toBeVisible();
    const google = page.getByRole('button', { name: 'Tiếp tục với Google', exact: true });
    await expect(google).toBeEnabled();
    assert.equal(await page.locator('iframe[src*="accounts.google.com"]').count(), 0);
    report.googleNativeButton = true;
    await device.screenshot({ path: path.join(output, 'login.png') });
    await page.getByRole('link', { name: 'Quên mật khẩu?' }).click();
    await expect(page).toHaveURL(/\/forgot-password/);
    await device.shell('input keyevent 4');
    await expect(page).toHaveURL(/\/login$/, { timeout: 15000 });
    report.hardwareBack = true;
    await page.getByLabel('Email', { exact: true }).fill('android-qa@example.com');
    await device.screenshot({ path: path.join(output, 'keyboard.png') });
    // The IME consumes the first Back. It must not navigate away from the form.
    await device.shell('input keyevent 4');
    await expect(page).toHaveURL(/\/login$/);
    report.keyboardBack = true;
    assert.deepEqual(errors, []);
    report.status = 'passed';
    console.log('PASS Android APK install, bundled WebView, live HTTPS API/CORS, navigation/Back, keyboard and native Google button');
  } catch (error) {
    report.status = 'failed';
    report.failure = error.message;
    throw error;
  } finally {
    fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
    if (/^\d+$/.test(previousStayAwake)) {
      await device.shell(`settings put global stay_on_while_plugged_in ${previousStayAwake}`);
    }
    await device.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
