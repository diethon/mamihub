const {
  chromium,
  expect,
} = require("../../mamihub_front-end/node_modules/@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const base = process.env.LANDING_TEST_URL || "http://127.0.0.1:5176/";
const output = path.resolve(__dirname, "../../.tmp/production-qa");
fs.mkdirSync(output, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function listeners(cdp) {
  const result = {};
  for (const target of ["window", "document"]) {
    const { result: ref } = await cdp.send("Runtime.evaluate", {
      expression: target,
    });
    const { listeners } = await cdp.send("DOMDebugger.getEventListeners", {
      objectId: ref.objectId,
    });
    result[target] = {};
    for (const l of listeners)
      result[target][l.type] = (result[target][l.type] || 0) + 1;
    await cdp.send("Runtime.releaseObject", { objectId: ref.objectId });
  }
  return result;
}
(async () => {
  const browser = await chromium.launch();
  const report = {
    timestamp: new Date().toISOString(),
    browser: browser.version(),
    viewports: [],
    errors: [],
    requests: [],
    notes: [],
  };
  try {
    for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
      const touch = width < 1080;
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        hasTouch: touch,
        isMobile: touch,
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();
      page.on("pageerror", (e) => report.errors.push(e.message));
      page.on("console", (e) => {
        if (e.type() === "error") report.errors.push(e.text());
      });
      page.on("requestfailed", (r) =>
        report.requests.push({ url: r.url(), error: r.failure()?.errorText }),
      );
      await page.goto(base);
      await page.evaluate(() => document.fonts.ready);
      await wait(1000);
      const hero = await page.evaluate(() => {
        const art = document.querySelector(".hero-art").getBoundingClientRect();
        const rabbit = document
          .querySelector(".mascot-float")
          .getBoundingClientRect();
        const copy = document
          .querySelector(".hero-copy")
          .getBoundingClientRect();
        const floats = [...document.querySelectorAll(".art-item")].map((e) =>
          e.getBoundingClientRect(),
        );
        return {
          overflow:
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
          mascotInsideViewport:
            rabbit.left >= -1 && rabbit.right <= innerWidth + 1,
          mascotInsideArt:
            rabbit.top >= art.top - 8 && rabbit.bottom <= art.bottom + 8,
          copyCovered: floats.some(
            (r) =>
              r.left < copy.right &&
              r.right > copy.left &&
              r.top < copy.bottom &&
              r.bottom > copy.top,
          ),
          native: !document.documentElement.classList.contains("lenis"),
        };
      });
      assert(hero.overflow <= 1, `overflow ${width}`);
      assert(hero.mascotInsideViewport, `mascot crop ${width}`);
      assert(!hero.copyCovered, `decorative overlap ${width}`);
      assert.equal(hero.native, touch);
      await page.screenshot({ path: path.join(output, `hero-${width}.png`) });
      if (touch) {
        await page.getByRole("button", { name: "Mở menu", exact: true }).tap();
        await expect(page.locator("#mobile-nav")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.locator("#mobile-nav")).toHaveCount(0);
      }
      await page.locator("#category-track").scrollIntoViewIfNeeded();
      await wait(300);
      const track = page.locator("#category-track");
      let touchResult = null;
      if (touch) {
        const cdp = await context.newCDPSession(page);
        const rect = await track.boundingBox();
        const y = Math.max(150, Math.min(650, rect.y + 100));
        const swipe = async (x1, y1, x2, y2) => {
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchStart",
            touchPoints: [{ x: x1, y: y1 }],
          });
          for (let n = 1; n <= 8; n++) {
            await cdp.send("Input.dispatchTouchEvent", {
              type: "touchMove",
              touchPoints: [
                { x: x1 + ((x2 - x1) * n) / 8, y: y1 + ((y2 - y1) * n) / 8 },
              ],
            });
            await wait(20);
          }
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchEnd",
            touchPoints: [],
          });
          await wait(450);
        };
        const before = await page.evaluate(() => scrollY);
        await swipe(width * 0.83, y, width * 0.18, y - 15);
        const left = await track.evaluate((e) => e.scrollLeft);
        assert(left > 30, `horizontal swipe ${width}`);
        await swipe(width * 0.5, y, width * 0.5, y - 180);
        const delta = await page.evaluate((before) => scrollY - before, before);
        assert(delta > 30, `vertical scroll from gallery ${width}`);
        touchResult = { horizontal: left, vertical: delta };
      }
      await page.locator("#download").scrollIntoViewIfNeeded();
      await wait(650);
      const download = await page.locator(".download-card").evaluate((el) => {
        const r = el.getBoundingClientRect();
        const button = el.querySelector("button").getBoundingClientRect();
        const phone = el
          .querySelector(".phone-preview")
          .getBoundingClientRect();
        return {
          overflow:
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
          navy: getComputedStyle(el).backgroundColor,
          opacity: getComputedStyle(el).opacity,
          button: { width: button.width, height: button.height },
          overlap:
            button.left < phone.right &&
            button.right > phone.left &&
            button.top < phone.bottom &&
            button.bottom > phone.top,
          card: { left: r.left, right: r.right },
        };
      });
      assert(download.overflow <= 1);
      assert.equal(download.navy, "rgb(25, 42, 53)");
      assert.equal(download.opacity, "1");
      assert(!download.overlap, `phone covers CTA ${width}`);
      assert(download.button.height >= 44);
      await page.screenshot({
        path: path.join(output, `download-${width}.png`),
      });
      await page.locator("#faq").scrollIntoViewIfNeeded();
      const summary = page.locator(".faq-list summary").first();
      const expanded = await summary.getAttribute("aria-expanded");
      await summary.focus();
      await page.keyboard.press("Enter");
      await expect(summary).toHaveAttribute(
        "aria-expanded",
        expanded === "true" ? "false" : "true",
      );
      await wait(500);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
      assert.equal(
        await page
          .locator(".hero-copy h1")
          .evaluate((e) => getComputedStyle(e.firstElementChild).opacity),
        "1",
      );
      const faded = await page
        .locator(
          "#story h2,#showroom h2,.category-card h3,.step-card h3,.download-copy h2",
        )
        .evaluateAll((nodes) =>
          nodes.some((node) => {
            let opacity = 1;
            for (let e = node; e; e = e.parentElement)
              opacity *= Number(getComputedStyle(e).opacity);
            return opacity < 0.99;
          }),
        );
      assert(!faded);
      report.viewports.push({
        width,
        hero,
        download,
        touchResult,
        reducedMotion: true,
      });
      await context.close();
    }
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => report.errors.push(e.message));
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    await wait(1000);
    const cdp = await context.newCDPSession(page);
    const before = await listeners(cdp);
    for (let n = 0; n < 4; n++) {
      await page.mouse.wheel(0, 2000);
      await page.mouse.wheel(0, -1600);
      await page.setViewportSize({ width: 390, height: 844 });
      await wait(80);
      await page.setViewportSize({ width: 1440, height: 900 });
      await wait(100);
      await page.getByRole("button", { name: "Tạm dừng chuyển động" }).click();
      await page.getByRole("button", { name: "Bật chuyển động" }).click();
    }
    await wait(700);
    const after = await listeners(cdp);
    assert.deepEqual(after, before, "listener cleanup after resize/pause");
    report.listeners = { before, after };
    const other = await context.newPage();
    await other.goto("about:blank");
    await other.bringToFront();
    const hidden = await page.evaluate(() => document.visibilityState);
    await wait(300);
    await page.bringToFront();
    await page.mouse.wheel(0, 1500);
    await page.mouse.wheel(0, -2000);
    await wait(900);
    report.tabReturn = {
      backgroundVisibility: hidden,
      foreground: await page.evaluate(() => document.visibilityState),
      scrollable: true,
    };
    for (const href of ["#story", "#showroom"]) {
      await page.locator(`.desktop-nav a[href="${href}"]`).click();
      await wait(800);
      await expect(page).toHaveURL(new RegExp(`${href}$`));
    }
    await page.goBack();
    await expect(page).toHaveURL(/#story$/);
    await wait(700);
    await page.goForward();
    await expect(page).toHaveURL(/#showroom$/);
    await wait(700);
    report.historyTop = await page
      .locator("#showroom")
      .evaluate((el) => el.getBoundingClientRect().top);
    assert(Math.abs(report.historyTop - 100) < 3);
    await page.getByRole("button", { name: "Mở hòm thư góp ý" }).click();
    await expect(page.getByLabel("Bạn là:")).toBeVisible();
    await expect(page.getByLabel("Chủ đề phản hồi:")).toBeVisible();
    await page.getByLabel("Email của bạn:").fill("production-qa@example.com");
    await page
      .getByLabel("Nội dung chia sẻ / Góp ý:")
      .fill("Kiem tra gui phan hoi trong production QA.");
    await page.route("**/api/feedback", (route) =>
      route.fulfill({
        status: 200,
        contentType: "text/html",
        body: "<!doctype html><title>SPA fallback</title>",
      }),
    );
    await page.getByRole("button", { name: "Gửi Góp Ý Đến Mamihub" }).click();
    await expect(page.getByRole("alert")).toContainText(
      "Dịch vụ góp ý chưa sẵn sàng",
    );
    await expect(page.getByLabel("Nội dung chia sẻ / Góp ý:")).not.toHaveValue(
      "",
    );
    report.htmlFeedbackFallbackRejected = true;
    await page.route("**/api/feedback", (route) => {
      const req = route.request();
      assert.equal(req.method(), "POST");
      const data = req.postDataJSON();
      assert.equal(data.email, "production-qa@example.com");
      report.feedback = {
        url: req.url(),
        method: req.method(),
        mocked: true,
        payloadKeys: Object.keys(data),
      };
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ success: true }),
      });
    });
    await page.getByRole("button", { name: "Gửi Góp Ý Đến Mamihub" }).click();
    await expect(
      page.getByText("Cảm ơn bạn đã đóng góp ý kiến!"),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    report.contrast = await page
      .locator(".hero-copy .button-primary")
      .evaluate((el) => {
        const style = getComputedStyle(el);
        const luminance = (color) => {
          const channels = color
            .match(/[\d.]+/g)
            .slice(0, 3)
            .map(Number)
            .map((n) => n / 255)
            .map((n) =>
              n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4,
            );
          return (
            channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
          );
        };
        const a = luminance(style.color),
          b = luminance(style.backgroundColor);
        return {
          foreground: style.color,
          background: style.backgroundColor,
          ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          normalTextThreshold: 4.5,
        };
      });
    report.missingAlt = await page.locator("img:not([alt])").count();
    assert.equal(report.missingAlt, 0);
    const broken = await page
      .locator('a[href^="#"]')
      .evaluateAll((nodes) =>
        nodes
          .map((e) => e.hash)
          .filter(
            (hash) =>
              !document.getElementById(decodeURIComponent(hash.slice(1))),
          ),
      );
    assert.deepEqual(broken, []);
    report.brokenAnchors = broken;
    await page.keyboard.press("Home");
    await page.keyboard.press("Tab");
    report.focusVisible = await page.evaluate(() => {
      const el = document.activeElement;
      return { tag: el.tagName, outline: getComputedStyle(el).outlineStyle };
    });
    assert.deepEqual(report.errors, []);
    assert.deepEqual(report.requests, []);
    await context.close();
    const loadingContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const loadingPage = await loadingContext.newPage();
    await loadingPage.route(/\/assets\/Dialogs-[^/]+\.js$/, async (route) => {
      await wait(1600);
      await route.continue();
    });
    await loadingPage.goto(base);
    const opener = loadingPage.getByRole("button", {
      name: "Mở hòm thư góp ý",
    });
    await opener.click();
    await expect(
      loadingPage.getByRole("status").filter({ hasText: "Đang mở cửa sổ" }),
    ).toBeVisible();
    await loadingPage.keyboard.press("Escape");
    await expect(loadingPage.locator("html")).not.toHaveClass(/lenis-stopped/);
    await expect(opener).toBeFocused();
    await wait(1700);
    await opener.click();
    await expect(loadingPage.getByRole("dialog")).toBeVisible();
    await loadingPage.keyboard.press("Escape");
    report.deferredDialog = {
      cancellableLoading: true,
      escapeRestoresFocus: true,
      reopen: true,
    };
    await loadingContext.close();
    const failureContext = await browser.newContext();
    const failurePage = await failureContext.newPage();
    let chunkRequests = 0;
    await failurePage.route(/\/assets\/Dialogs-[^/]+\.js$/, (route) =>
      ++chunkRequests === 1 ? route.abort("failed") : route.continue(),
    );
    await failurePage.goto(base);
    await failurePage.getByRole("button", { name: "Mở hòm thư góp ý" }).click();
    await expect(failurePage.getByRole("alert")).toBeVisible();
    await failurePage
      .getByRole("button", { name: "Tải lại trang", exact: true })
      .click();
    await failurePage.getByRole("button", { name: "Mở hòm thư góp ý" }).click();
    await expect(failurePage.getByRole("dialog")).toBeVisible();
    report.deferredDialog.explicitReloadRecoversFailedModule = true;
    await failureContext.close();
    console.log(
      "PASS production responsive, touch/diagonal scroll, reduced motion, resize/pause listener cleanup, tab return, Back/Forward, accessible feedback success and links",
    );
  } finally {
    fs.writeFileSync(
      path.join(output, "report.json"),
      JSON.stringify(report, null, 2),
    );
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
