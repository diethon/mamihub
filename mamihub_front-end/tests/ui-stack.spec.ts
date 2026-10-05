import { test, expect } from "@playwright/test";

for (const width of [1440, 390]) {
  test(`lazy loading keeps navigation and accessible skeletons at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    let release: () => void = () => {};
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/assets/HomePage-*.js", async (route) => {
      await pending;
      await route.continue();
    });
    try {
      await page.goto("/", { waitUntil: "domcontentloaded" });
      const loading = page.getByTestId("page-loading");
      await expect(loading).toBeVisible();
      await expect(loading).toHaveAttribute("aria-busy", "true");
      await expect(page.locator("header")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      if (width < 640) {
        const search = await page.getByLabel("Tìm kiếm sản phẩm").boundingBox();
        const actions = await page
          .locator("header")
          .getByRole("button", { name: "Giỏ hàng", exact: true })
          .boundingBox();
        const navigation = await page.locator("header nav").boundingBox();
        expect(search).not.toBeNull();
        expect(actions).not.toBeNull();
        expect(navigation).not.toBeNull();
        if (search && actions && navigation) {
          expect(actions.y + actions.height).toBeLessThanOrEqual(search.y);
          expect(search.y + search.height).toBeLessThanOrEqual(navigation.y);
        }
      }
      await expect(loading.getByRole("status")).toContainText(
        "Đang tải giao diện",
      );
      await expect(
        loading.locator('[data-slot="skeleton"]').first(),
      ).toBeVisible();
      const spinner = loading.locator(".lucide-loader-circle");
      await expect(spinner).toHaveCSS("animation-name", "none");
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      ).toBeLessThanOrEqual(1);
      await testInfo.attach("Loading screen", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
    } finally {
      release();
    }
    await expect(page.getByTestId("page-loading")).toHaveCount(0);
    await expect(page.locator("main h1")).toBeVisible();
  });
}

test("failed page chunk shows a Sonner error and reload recovers", async ({
  page,
}) => {
  const chunk = "**/assets/HomePage-*.js";
  await page.route(chunk, (route) => route.abort());
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Chưa tải được trang" }),
  ).toBeVisible();
  await expect(page.locator("[data-sonner-toast]")).toContainText(
    "Không tải được giao diện",
  );
  await expect(page.locator("header")).toBeVisible();
  await page.unroute(chunk);
  await page.getByRole("button", { name: "Tải lại trang" }).click();
  await expect(page.locator("main h1")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Chưa tải được trang" }),
  ).toHaveCount(0);
});

test("header tooltips work with keyboard focus and icons are SVG", async ({
  page,
}) => {
  await page.goto("/");
  const cart = page
    .locator("header")
    .getByRole("button", { name: "Giỏ hàng", exact: true });
  await cart.focus();
  await expect(page.getByRole("tooltip")).toContainText("Giỏ hàng");
  await expect(cart.locator("svg.lucide-shopping-bag")).toBeVisible();
  await expect(page.locator(".material-symbols-outlined")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/cart$/);
});
