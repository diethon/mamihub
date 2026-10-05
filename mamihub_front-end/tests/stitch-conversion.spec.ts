import { test, expect } from "@playwright/test";
import { screens } from "../src/routes/screens";
import { referenceHtml, screenContent, screenGeometry } from "./reference";

// Live screens now show account/filter/cart/order state instead of the fixed HTML population.
const dynamicScreens = new Set([
  "MessagesPage",
  "ExplorePage",
  "OrderTrackingPage",
  "CartPage",
  "ProfilePage",
  "ProductDetailPage",
  "CheckoutPage",
  "InspectionPage",
  "CreateListingPage",
]);

for (const width of [1440, 768, 390]) {
  // These four screens have a user-approved simpler design, verified in auth.spec.ts.
  for (const screen of screens.filter(
    (screen) => !("design" in screen && screen.design === "simplified-auth"),
  )) {
    test(`${screen.page} at ${width}px preserves the responsive marketplace shell`, async ({
      page,
      context,
    }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await page.goto(screen.path.replace(":id", "aprica-karoon"));
      await expect(page.locator("main").first()).toBeVisible();
      await expect(
        page.locator("main h1,main h2,main h3").first(),
      ).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect
        .poll(() =>
          page.evaluate(
            () =>
              [...document.images].filter(
                (image) =>
                  image.hasAttribute("src") &&
                  (!image.complete || !image.naturalWidth),
              ).length,
          ),
        )
        .toBe(0);
      const actual = await screenContent(page);
      const geometry = await screenGeometry(page);
      await expect
        .poll(() =>
          page.evaluate(
            () =>
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          ),
        )
        .toBeLessThanOrEqual(1);
      expect(errors).toEqual([]);
      const screenshot = testInfo.outputPath("react.png");
      await page.screenshot({
        path: screenshot,
        fullPage: true,
        animations: "disabled",
      });
      await testInfo.attach("React", {
        path: screenshot,
        contentType: "image/png",
      });
      const reference = await context.newPage();
      await reference.setViewportSize({ width, height: 900 });
      await referenceHtml(reference, screen.source);
      const expected = await screenContent(reference);
      if (!dynamicScreens.has(screen.page)) expect(actual).toEqual(expected);
      else {
        expect(actual.headings.length).toBeGreaterThan(0);
        expect(actual.text.join(" ")).not.toContain("Lorem ipsum");
        const main = await page.locator("main").first().boundingBox();
        expect(main).not.toBeNull();
        if (main) expect(main.width).toBeLessThanOrEqual(width);
      }
      const referenceGeometry = await screenGeometry(reference);
      const differences = geometry.flatMap((element, index) => {
        const original = referenceGeometry[index];
        if (!original) return [{ index, element, original }];
        const delta = Math.max(
          ...(["x", "y", "width", "height"] as const).map((key) =>
            Math.abs(element[key] - original[key]),
          ),
        );
        return delta > 2 ? [{ index, delta, element, original }] : [];
      });
      await testInfo.attach("Geometry comparison", {
        body: JSON.stringify(differences, null, 2),
        contentType: "application/json",
      });
      const referenceScreenshot = testInfo.outputPath("stitch.png");
      await reference.screenshot({
        path: referenceScreenshot,
        fullPage: true,
        animations: "disabled",
      });
      await testInfo.attach("Stitch with approved fonts and colors", {
        path: referenceScreenshot,
        contentType: "image/png",
      });
      // Source geometry is required for desktop/tablet. Mobile has documented header/overflow fixes.
      if (width >= 768 && !dynamicScreens.has(screen.page))
        expect(differences).toEqual([]);
      await reference.close();
    });
  }
}

test("main navigation connects the existing designs", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Khám phá ngay" }).click();
  await expect(page).toHaveURL(/\/products$/);
  await page
    .locator("header")
    .getByRole("button", { name: "Giỏ hàng", exact: true })
    .click();
  await expect(page).toHaveURL(/\/cart$/);
  await page
    .locator("header")
    .getByRole("button", { name: "Tin nhắn", exact: true })
    .click();
  await expect(page).toHaveURL(/\/messages$/);
  await page
    .locator("header")
    .getByRole("link", { name: "Mami & Bé", exact: false })
    .first()
    .click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByLabel("Tìm kiếm sản phẩm").fill("xe đẩy");
  await page.getByLabel("Tìm kiếm sản phẩm").press("Enter");
  await expect(page).toHaveURL(/\/products\?q=/);
  await page.goto("/login");
  await page
    .locator("header")
    .getByRole("link", { name: "Mami & Bé", exact: false })
    .first()
    .click();
  await expect(page).toHaveURL(/\/$/);
});
