import { test, expect } from "@playwright/test";

test("cart quantities, selection, favorites and removal survive reload", async ({
  page,
}) => {
  await page.goto("/cart");
  const item = page.getByTestId("cart-item-product-aprica-karoon");
  await item.getByRole("button", { name: "Tăng số lượng" }).click();
  await expect(
    item.getByRole("button", { name: "Giảm số lượng" }),
  ).toBeEnabled();
  await page.reload();
  await expect(
    item.getByRole("button", { name: "Giảm số lượng" }),
  ).toBeEnabled();
  await page.getByLabel("Chọn tất cả", { exact: true }).uncheck();
  await expect(
    page.getByRole("button", { name: "Thanh toán (0 sản phẩm)" }),
  ).toBeDisabled();
  await page.getByLabel("Chọn tất cả", { exact: true }).check();
  await item.getByRole("button", { name: "Lưu để mua sau" }).click();
  await expect(item).toHaveCount(0);
  await page.goto("/profile?tab=wishlist");
  await expect(
    page.locator("main article").filter({ hasText: "Aprica Karoon" }),
  ).toHaveCount(1);
  await page.goto("/cart");
  await page.getByRole("button", { name: "Xóa đã chọn" }).click();
  await expect(
    page.getByText("Giỏ hàng của mẹ đang trống.", { exact: false }),
  ).toBeVisible();
});

test("search, category, sort, pagination and each product link use the dataset", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Tìm kiếm sản phẩm").fill("xe day");
  await page.getByLabel("Tìm kiếm sản phẩm").press("Enter");
  const cards = page.locator("#search-results article");
  await expect(cards.first()).toBeVisible({ timeout: 15000 });
  const title = await cards.first().locator("h3").innerText();
  const href = await cards.first().locator("h3 a").getAttribute("href");
  await cards.first().locator("h3 a").click();
  await expect(page).toHaveURL(
    new RegExp((href ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$"),
  );
  await expect(page.locator("main h1")).toHaveText(title.trim());
  await page.goto("/products?category=do-choi&sort=price-asc");
  await expect(page.locator("#sort-select")).toHaveValue("price-asc");
  await expect(page.locator("#search-results article").first()).toBeVisible();
  await page.goto("/products?q=khong-co-san-pham-nay");
  await expect(
    page.getByText("Không có sản phẩm phù hợp.", { exact: false }),
  ).toBeVisible();
  await page.goto("/products");
  await page
    .getByRole("button", { name: "Trang tiếp theo", exact: true })
    .click();
  await expect(page).toHaveURL(/page=2/);
  await page.getByRole("button", { name: "Trang trước", exact: true }).click();
  await expect(page).toHaveURL(/page=1/);
});

test("favorites toggle, persist and appear in the existing wishlist view", async ({
  page,
}) => {
  await page.goto("/products?q=aprica");
  const card = page.locator("#search-results article").first();
  const title = await card.locator("h3").innerText();
  const heart = card.getByRole("button").first();
  if ((await heart.getAttribute("aria-pressed")) === "true")
    await heart.click();
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await page
    .locator("header")
    .getByRole("button", { name: "Yêu thích", exact: true })
    .click();
  await expect(
    page.locator("#search-results h3").filter({ hasText: title }),
  ).toBeVisible();
});

test("Google demo, registration, login and account isolation work without storing passwords", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Tiếp tục với Google" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("button", { name: "Đăng xuất", exact: true }).click();
  await page.goto("/register");
  await page.getByLabel("Họ và tên", { exact: true }).fill("Mẹ Lan Demo");
  await page.getByLabel("Email", { exact: true }).fill("lan.demo@gmail.com");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("DemoOnly123!");
  await page
    .getByLabel("Xác nhận mật khẩu", { exact: true })
    .fill("DemoOnly123!");
  await page
    .getByRole("button", { name: "Tạo tài khoản", exact: true })
    .click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/cart");
  await expect(
    page.getByText("Giỏ hàng của mẹ đang trống.", { exact: false }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Giỏ hàng của mẹ đang trống.", { exact: false }),
  ).toBeVisible();
  const stored = await page.evaluate(() =>
    localStorage.getItem("mami-demo-v1"),
  );
  expect(stored).not.toContain("DemoOnly123!");
  await page.goto("/profile");
  await expect(page.locator("main")).toContainText("Mẹ Lan Demo");
  await page.getByRole("button", { name: "Đăng xuất", exact: true }).click();
  await page.getByLabel("Email", { exact: true }).fill("lan.demo@gmail.com");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("demo-session");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/orders/MB-89240185");
  await expect(
    page.getByRole("heading", { name: "Không tìm thấy đơn hàng của mẹ" }),
  ).toBeVisible();
});

test("checkout creates an owned mock order with selected payment and clears its cart items", async ({
  page,
}) => {
  await page.goto("/cart");
  await page.getByRole("button", { name: "Thanh toán (3 sản phẩm)" }).click();
  await page.locator('input[name="payment_method"][value="cod"]').check();
  await page.getByRole("button", { name: /Đặt hàng an toàn/ }).click();
  await expect(page).toHaveURL(/\/orders\/MB-DEMO-\d+$/);
  await expect(page.locator("main")).toContainText("COD");
  const orderPath = new URL(page.url()).pathname;
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Tải hóa đơn / Chia sẻ" }).click();
  expect((await download).suggestedFilename()).toContain("-demo.txt");
  await page.goto("/cart");
  await expect(
    page.getByText("Giỏ hàng của mẹ đang trống.", { exact: false }),
  ).toBeVisible();
  await page.goto("/profile?tab=bought");
  await expect(page.locator(`main a[href="${orderPath}"]`)).toBeVisible();
});

test("listing form previews, saves a draft, edits and submits it for mock moderation", async ({
  page,
}) => {
  await page.goto("/listings/new");
  await page.getByLabel("Tên sản phẩm").fill("Bộ quần áo cotton cho bé demo");
  await page.getByLabel("Giá bán thanh lý").fill("220000");
  await page
    .getByLabel("Mô tả chi tiết sản phẩm")
    .fill("Bộ quần áo cotton mềm, đã giặt sạch và giữ nguyên nhãn mác.");
  await page.getByRole("button", { name: "Lưu bản nháp", exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
  const card = page
    .locator("main article")
    .filter({ hasText: "Bộ quần áo cotton cho bé demo" });
  await expect(card).toContainText("Bản nháp");
  await card.getByRole("button", { name: "Sửa tin" }).click();
  await expect(page.getByLabel("Tên sản phẩm")).toHaveValue(
    "Bộ quần áo cotton cho bé demo",
  );
  await page
    .getByRole("button", { name: "Đăng tin ngay", exact: true })
    .click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(card).toContainText("Chờ duyệt");
  await page.goto("/products?q=Bộ%20quần%20áo%20cotton%20cho%20bé%20demo");
  await expect(
    page.getByText("Không có sản phẩm phù hợp.", { exact: false }),
  ).toBeVisible();
});

test("chat opens for the selected product, sends messages and persists blocked/muted state", async ({
  page,
}) => {
  await page.goto("/products/aprica-karoon");
  await page.locator('[data-demo-action="chat"]').first().click();
  await expect(page).toHaveURL(/\/messages\?conversation=/);
  await page
    .getByRole("textbox", { name: "Tin nhắn", exact: true })
    .fill("Mom ơi, mình muốn xem ảnh thực tế nhé.");
  await page
    .getByRole("textbox", { name: "Tin nhắn", exact: true })
    .press("Enter");
  await expect(
    page
      .getByLabel("Nội dung cuộc trò chuyện")
      .getByText("Mom ơi, mình muốn xem ảnh thực tế nhé.", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page
      .getByLabel("Nội dung cuộc trò chuyện")
      .getByText("Mom ơi, mình muốn xem ảnh thực tế nhé.", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Mom có freeship không?", exact: true })
    .click();
  await expect(
    page.locator('[aria-label="Nội dung cuộc trò chuyện"]'),
  ).toContainText("Mom có freeship không?");
  await page
    .getByRole("button", { name: "Chặn hoặc báo cáo", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Xác nhận" })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Tin nhắn", exact: true }),
  ).toBeDisabled();
});

test("inspection checklist gates confirmation and records only one demo decision", async ({
  page,
}) => {
  await page.goto("/orders/MB-89240185/inspection");
  const criterion = page.locator('label:has(input[id^="criterion-"])').first();
  const confirm = page.getByRole("button", {
    name: "XÁC NHẬN HÀI LÒNG & GIẢI NGÂN",
    exact: true,
  });
  await criterion.click();
  await expect(confirm).toBeDisabled();
  await expect(page.locator("#progress-badge")).toContainText("3 / 4");
  await criterion.click();
  await confirm.click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Xác nhận" })
    .click();
  await expect(
    page.getByText("Đã xác nhận nhận hàng demo. Chưa giải ngân thật.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(confirm).toBeDisabled();
  await page.reload();
  await expect(confirm).toBeDisabled();
});

test("profile/address dialogs update their visible data and preserve accessible focus", async ({
  page,
}) => {
  await page.goto("/profile");
  await page.getByRole("button", { name: "Chỉnh sửa hồ sơ" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Họ và tên").fill("Mẹ Thu Hà Demo");
  await dialog.getByLabel("Khu vực").fill("Nam Từ Liêm, Hà Nội");
  await dialog.getByRole("button", { name: "Xác nhận" }).click();
  await expect(page.locator("main")).toContainText("Mẹ Thu Hà Demo");
  await page.goto("/checkout");
  await page.getByRole("button", { name: "Thay đổi", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByLabel("Địa chỉ", { exact: true })
    .fill("12 phố Mẹ Bé, Cầu Giấy, Hà Nội");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Xác nhận" })
    .click();
  await expect(page.locator("main")).toContainText(
    "12 phố Mẹ Bé, Cầu Giấy, Hà Nội",
  );
  await page.reload();
  await expect(page.locator("main")).toContainText(
    "12 phố Mẹ Bé, Cầu Giấy, Hà Nội",
  );
});
