const {
  chromium,
  expect,
} = require("../../mamihub_front-end/node_modules/@playwright/test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const output = path.resolve(__dirname, "../../.tmp/landing-review");
fs.mkdirSync(output, { recursive: true });
const base = new URL(process.env.LANDING_TEST_URL || "http://127.0.0.1:5176/")
  .href;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
(async () => {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("html")).toHaveClass(/lenis/);
    await expect(page.locator(".landing-header")).toHaveCSS(
      "backdrop-filter",
      "blur(0px)",
    );
    await expect(page.locator(".values-strip")).toHaveCSS(
      "border-top-width",
      "0px",
    );
    await expect(page.locator(".hero-rabbit")).toHaveCSS(
      "animation-name",
      "none",
    );
    await expect(
      page.locator(".hero-line, .hero-copy h1 .reveal-line").first(),
    ).toHaveCSS("opacity", "1", { timeout: 10000 });
    await expect(page.locator(".mascot-entrance")).toHaveCSS("opacity", "1", {
      timeout: 10000,
    });
    await wait(600);
    assert(!/0đ|trao tặng/i.test(await page.locator("body").innerText()));
    assert(
      (await page.locator('a[href="https://app.mamihub.shop"]').count()) >= 8,
    );
    await expect(page.locator(".brand-logo image")).toHaveAttribute(
      "href",
      /04.webp$/,
    );
    await page.screenshot({ path: path.join(output, "premium-hero.png") });
    const mascot = page.locator(".hero-rabbit .hero-parallax");
    await page.mouse.move(1200, 450);
    await wait(500);
    assert.notEqual(
      await mascot.evaluate((el) => getComputedStyle(el).transform),
      "none",
    );
    await page.mouse.move(600, 700);
    for (let i = 0; i < 8; i++) {
      await page.mouse.wheel(0, 40);
      await wait(100);
    }
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(280);
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement)
        document.activeElement.blur();
    });
    const beforeKeyboard = await page.evaluate(() => scrollY);
    await page.keyboard.press("PageDown");
    await expect
      .poll(() => page.evaluate(() => scrollY))
      .toBeGreaterThan(beforeKeyboard + 200);
    await page.keyboard.press("Home");
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    console.log("PASS slow wheel and native keyboard interruption of inertia");
    const samplesPromise = page.evaluate(
      () =>
        new Promise((resolve) => {
          const samples = [];
          const times = [];
          let start;
          function frame(t) {
            if (start === undefined) start = t;
            samples.push(scrollY);
            times.push(t);
            if (t - start < 1800) requestAnimationFrame(frame);
            else resolve({ samples, times });
          }
          requestAnimationFrame(frame);
        }),
    );
    await page.mouse.move(600, 700);
    await page.mouse.wheel(0, 850);
    const { samples, times } = await samplesPromise;
    assert(samples.at(-1) > 700, "Wheel scroll must complete");
    assert(
      samples.some(
        (value, i) =>
          i > 0 && value > samples[i - 1] && value < samples.at(-1) - 20,
      ),
      "Wheel movement must have intermediate positions",
    );
    assert(
      samples.every((value, i) => i === 0 || value >= samples[i - 1] - 2),
      "Smooth wheel must be monotonic",
    );
    const intervals = times
      .slice(1)
      .map((time, i) => time - times[i])
      .sort((a, b) => a - b);
    console.log("DIAGNOSTIC headless RAF cadence ms:", {
      median: intervals[Math.floor(intervals.length * 0.5)].toFixed(1),
      p95: intervals[Math.floor(intervals.length * 0.95)].toFixed(1),
      frames: times.length,
    });
    const historyBefore = await page.evaluate(() => history.length);
    const scrollBefore = await page.evaluate(() => scrollY);
    await page.locator('.desktop-nav a[href="#story"]').click();
    await expect(page).toHaveURL(/#story$/);
    await expect
      .poll(
        () =>
          page
            .locator("#story")
            .evaluate((el) => Math.round(el.getBoundingClientRect().top)),
        { timeout: 6000 },
      )
      .toBe(100);
    await expect(page.locator('.desktop-nav a[href="#story"]')).toHaveAttribute(
      "aria-current",
      "location",
    );
    assert.equal(await page.evaluate(() => history.length), historyBefore + 1);
    await expect(page.locator("#story")).toBeFocused();
    await page.goBack();
    await expect(page).toHaveURL(base);
    await wait(600);
    assert(
      Math.abs((await page.evaluate(() => scrollY)) - scrollBefore) < 35,
      "Back must restore native scroll",
    );
    await page.locator('.desktop-nav a[href="#showroom"]').click();
    await expect
      .poll(
        () =>
          page
            .locator("#showroom")
            .evaluate((el) => Math.round(el.getBoundingClientRect().top)),
        { timeout: 6000 },
      )
      .toBe(100);
    const track = page.locator("#category-track");
    await wait(800);
    const box = await track.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + 200);
    await page.mouse.wheel(350, 0);
    await expect
      .poll(() => track.evaluate((el) => el.scrollLeft))
      .toBeGreaterThan(100);
    await wait(650);
    for (
      let i = 0;
      i < 6 &&
      (await page
        .getByRole("button", { name: "Danh mục tiếp theo" })
        .isEnabled());
      i++
    ) {
      await page.getByRole("button", { name: "Danh mục tiếp theo" }).click();
      await wait(650);
    }
    await expect(
      page.getByRole("button", { name: "Danh mục tiếp theo" }),
    ).toBeDisabled({ timeout: 5000 });
    await expect
      .poll(() =>
        page.locator(".gallery-progress > span").evaluate((el) => {
          const t = getComputedStyle(el).transform;
          return t === "none" ? 1 : +t.split("(")[1].split(",")[0];
        }),
      )
      .toBeGreaterThan(0.99);
    await track.focus();
    const lastLeft = await track.evaluate((el) => el.scrollLeft);
    await page.keyboard.press("ArrowLeft");
    await expect
      .poll(() => track.evaluate((el) => el.scrollLeft))
      .toBeLessThan(lastLeft - 100);
    await page.locator("#how-it-works").scrollIntoViewIfNeeded();
    await page
      .getByRole("button", { name: "Mình muốn bán", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Gửi tin để kiểm duyệt" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Mình muốn mua", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Tìm món đồ phù hợp" }),
    ).toBeVisible();
    await page.locator("#download").scrollIntoViewIfNeeded();
    await expect(page.locator(".phone-entrance")).toHaveCSS("opacity", "1", {
      timeout: 6000,
    });
    await expect(page.locator(".phone-sticker")).toHaveCSS("opacity", "1", {
      timeout: 6000,
    });
    await page.screenshot({ path: path.join(output, "premium-download.png") });
    await page.locator("#faq").scrollIntoViewIfNeeded();
    const firstSummary = page.locator(".faq-list summary").first();
    await firstSummary.click();
    await expect(firstSummary).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator(".faq-list details").first()).not.toHaveAttribute(
      "open",
      "",
      { timeout: 4000 },
    );
    await firstSummary.click();
    await expect(firstSummary).toHaveAttribute("aria-expanded", "true");
    await expect
      .poll(() =>
        page
          .locator(".faq-answer")
          .first()
          .evaluate((el) => el.clientHeight),
      )
      .toBeGreaterThan(40);
    for (let i = 0; i < 2; i++) {
      await page.getByRole("button", { name: "Tạm dừng chuyển động" }).click();
      await expect(page.locator("html")).not.toHaveClass(/lenis/);
      await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
      await expect(page.locator(".mascot-float")).toHaveCSS(
        "animation-name",
        "none",
      );
      await page.getByRole("button", { name: "Bật chuyển động" }).click();
      await expect(page.locator("html")).toHaveClass(/lenis/);
    }
    await page.setViewportSize({ width: 1440, height: 600 });
    await page.getByRole("button", { name: "Mở hòm thư góp ý" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.locator("html")).toHaveClass(/lenis-stopped/);
    const beforeModalWheel = await page.evaluate(() => scrollY);
    const modal = page.getByRole("dialog");
    const rect = await modal.boundingBox();
    await page.mouse.move(rect.x + 100, rect.y + 180);
    await page.mouse.wheel(0, 450);
    await wait(300);
    assert.equal(await page.evaluate(() => scrollY), beforeModalWheel);
    assert(
      await modal.evaluate((el) => el.scrollTop > 0),
      "Modal scroll remains native",
    );
    await page.route("**/api/feedback", (route) =>
      route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ message: "Không thể gửi phản hồi lúc này" }),
      }),
    );
    await page.getByLabel("Email của bạn:").fill("motion-test@example.com");
    await page.locator("textarea").fill("Kiem tra phan hoi khi API bao loi.");
    await page.getByRole("button", { name: "Gửi Góp Ý Đến MamiHub" }).click();
    await expect(page.getByRole("alert")).toContainText(
      "Không thể gửi phản hồi lúc này",
    );
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveClass(/lenis-stopped/);
    await expect(
      page.getByRole("button", { name: "Mở hòm thư góp ý" }),
    ).toBeFocused();
    await page
      .getByRole("button", { name: "Tải ứng dụng", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toContainText("Bản cài thử MamiHub 1.0.0");
    await expect(page.getByRole("dialog").getByRole("link", { name: "Tải ứng dụng Android" }))
      .toHaveAttribute("href", "https://mamihub.shop/downloads/MamiHub-1.0.0-debug.apk");
    for (let n = 0; n < 6; n++) {
      await page.keyboard.press("Tab");
      assert(
        await page
          .getByRole("dialog")
          .evaluate((el) => el.contains(document.activeElement)),
      );
    }
    await page.keyboard.press("Escape");
    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await wait(250);
      assert(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        ),
        `Horizontal overflow at ${width}px`,
      );
      assert.equal(
        await page
          .locator("html")
          .evaluate((el) => el.classList.contains("lenis")),
        width >= 1080,
      );
      console.log(`PASS responsive ${width}px`);
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("html")).not.toHaveClass(/lenis/);
    await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
    await expect(page.locator(".motion-control")).toHaveCount(0);
    await expect(page.locator(".mascot-float")).toHaveCSS(
      "animation-name",
      "none",
    );
    await page.locator('.desktop-nav a[href="#story"]').click();
    await expect
      .poll(() =>
        page
          .locator("#story")
          .evaluate((el) => Math.round(el.getBoundingClientRect().top)),
      )
      .toBe(100);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(page.locator("html")).toHaveClass(/lenis/);
    await page.mouse.move(500, 500);
    for (let i = 0; i < 5; i++) await page.mouse.wheel(0, 1800);
    await wait(1500);
    assert(
      await page.evaluate(
        () =>
          scrollY > 1500 &&
          scrollY <= document.documentElement.scrollHeight - innerHeight + 2,
      ),
    );
    await page.locator('.desktop-nav a[href="#story"]').click();
    await expect
      .poll(
        () =>
          page
            .locator("#story")
            .evaluate((el) => Math.round(el.getBoundingClientRect().top)),
        { timeout: 6000 },
      )
      .toBe(100);
    console.log(
      "PASS desktop wheel/trackpad, parallax, anchors/history/focus, gallery/progress, journey, FAQ, pause/re-enable, modal nested scroll, feedback API failure, APK, rapid wheel, reduced motion",
    );
    assert.deepEqual(errors, []);
    const reducedPage = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: "reduce",
    });
    await reducedPage.goto(base);
    await expect(reducedPage.locator("html")).toHaveAttribute(
      "data-motion",
      "off",
    );
    await expect(reducedPage.locator("html")).not.toHaveClass(/lenis/);
    await expect(reducedPage.locator(".mascot-float")).toHaveCSS(
      "animation-name",
      "none",
    );
    await reducedPage.close();
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    });
    const mobile = await mobileContext.newPage();
    mobile.on("pageerror", (e) => errors.push(e.message));
    await mobile.goto(base);
    await mobile.evaluate(() => document.fonts.ready);
    await wait(1300);
    await expect(mobile.locator("html")).not.toHaveClass(/lenis/);
    const cdp = await mobileContext.newCDPSession(mobile);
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
      await wait(500);
    };
    await swipe(190, 650, 190, 250);
    assert(
      await mobile.evaluate(() => scrollY > 200),
      "Native touch vertical scrolling",
    );
    await mobile.getByRole("button", { name: "Mở menu", exact: true }).click();
    await mobile.locator('#mobile-nav a[href="#showroom"]').click();
    await expect(mobile.locator("#mobile-nav")).toHaveCount(0);
    await expect
      .poll(
        () =>
          mobile
            .locator("#showroom")
            .evaluate((el) => Math.round(el.getBoundingClientRect().top)),
        { timeout: 5000 },
      )
      .toBe(90);
    await mobile.locator("#category-track").scrollIntoViewIfNeeded();
    await wait(400);
    const mobileTrack = mobile.locator("#category-track");
    const mb = await mobileTrack.boundingBox();
    await swipe(320, Math.min(650, mb.y + 200), 65, Math.min(650, mb.y + 200));
    assert(
      await mobileTrack.evaluate((el) => el.scrollLeft > 50),
      "Native touch horizontal gallery",
    );
    await mobile
      .getByRole("button", { name: "Tải ứng dụng", exact: true })
      .click();
    await expect(mobile.getByRole("dialog")).toBeVisible();
    await mobile.getByRole("button", { name: "Đóng cửa sổ" }).click();
    const height = await mobile.evaluate(
      () => document.documentElement.scrollHeight,
    );
    for (let y = 0; y < height; y += 650) {
      await mobile.evaluate(
        (y) => window.scrollTo({ top: y, behavior: "instant" }),
        y,
      );
      await wait(90);
    }
    await wait(800);
    await mobile.evaluate(() =>
      window.scrollTo({ top: 0, behavior: "instant" }),
    );
    await wait(300);
    await mobileTrack.evaluate((el) =>
      el.scrollTo({ left: 0, behavior: "instant" }),
    );
    await mobile.screenshot({
      path: path.join(output, "premium-mobile.png"),
      fullPage: true,
    });
    const desktopHeight = await page.evaluate(
      () => document.documentElement.scrollHeight,
    );
    for (let y = 0; y < desktopHeight; y += 800) {
      await page.evaluate(
        (y) => window.scrollTo({ top: y, behavior: "instant" }),
        y,
      );
      await wait(90);
    }
    await wait(900);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await wait(300);
    await track.evaluate((el) => el.scrollTo({ left: 0, behavior: "instant" }));
    await page.screenshot({
      path: path.join(output, "premium-desktop.png"),
      fullPage: true,
    });
    assert.deepEqual(errors, []);
    console.log(
      "PASS mobile native touch scrolling, touch gallery, anchors/menu, APK modal, visual captures; no JavaScript errors",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
