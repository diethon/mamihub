import { test, expect } from "@playwright/test";

const authScreens = [
  { path: "/login", title: "Chào mừng trở lại", fields: 2 },
  { path: "/register", title: "Tạo tài khoản", fields: 4 },
  { path: "/forgot-password", title: "Quên mật khẩu?", fields: 1 },
  { path: "/verify-otp", title: "Xác minh email", fields: 1 },
];

for (const width of [1440, 768, 390]) {
  for (const screen of authScreens) {
    test(`${screen.path} has a simple accessible email design at ${width}px`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      await page.goto(screen.path);
      await expect(
        page.getByRole("heading", { name: screen.title, exact: true }),
      ).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("main input")).toHaveCount(screen.fields);
      const accountEntry = ["/login", "/register", "/forgot-password"].includes(
        screen.path,
      );
      await expect(page.locator("main img")).toHaveCount(accountEntry ? 1 : 0);
      if (accountEntry) {
        const story = page.locator("main aside");
        if (width >= 1024) {
          await expect(story).toBeVisible();
          await expect
            .poll(() =>
              page
                .locator("main img")
                .evaluate(
                  (image) =>
                    image instanceof HTMLImageElement &&
                    image.complete &&
                    image.naturalWidth > 0,
                ),
            )
            .toBe(true);
        } else {
          await expect(story).toBeHidden();
        }
      }
      await expect(page.locator("main")).not.toContainText(
        /Zalo|Apple|Số điện thoại|SMS|Voucher|Escrow|256-bit/,
      );
      if (["/login", "/register"].includes(screen.path)) {
        await expect(
          page.getByRole("button", { name: "Tiếp tục với Google" }),
        ).toBeVisible();
        await expect(page.getByLabel("Email", { exact: true })).toHaveAttribute(
          "type",
          "email",
        );
        await expect(page.getByRole("tab")).toHaveCount(0);
      }
      const form = await page.locator("main form").boundingBox();
      expect(form).not.toBeNull();
      if (form) expect(form.y + form.height).toBeLessThanOrEqual(900);
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      ).toBeLessThanOrEqual(1);
      expect(errors).toEqual([]);
      await testInfo.attach("Account design", {
        body: await page.screenshot({ fullPage: true }),
        contentType: "image/png",
      });
    });
  }
}

test("login supports password visibility and account navigation", async ({
  page,
}) => {
  await page.goto("/login");
  const password = page.getByLabel("Mật khẩu", { exact: true });
  await password.fill("example-password");
  await page
    .getByRole("button", { name: "Hiện mật khẩu", exact: true })
    .click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue("example-password");
  await page.getByRole("button", { name: "Ẩn mật khẩu", exact: true }).click();
  await expect(password).toHaveAttribute("type", "password");
  await page.getByRole("link", { name: "Quên mật khẩu?" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await page.getByRole("link", { name: "Quay lại đăng nhập" }).click();
  await page.getByRole("link", { name: "Đăng ký", exact: true }).click();
  await expect(page).toHaveURL(/\/register$/);
  await page.getByRole("link", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("password recovery explains invalid email and focuses the email field", async ({
  page,
}) => {
  await page.goto("/forgot-password");
  const email = page.getByLabel("Email", { exact: true });
  await email.fill("invalid-email");
  await page
    .getByRole("button", { name: "Gửi liên kết đặt lại mật khẩu" })
    .click();
  await expect(
    page.getByText("Vui lòng nhập email hợp lệ.", { exact: true }),
  ).toBeVisible();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toBeFocused();
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
  await email.fill("me@gmail.com");
  await expect(
    page.getByText("Vui lòng nhập email hợp lệ.", { exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Gửi liên kết đặt lại mật khẩu" })
    .click();
  await expect(
    page
      .locator("[data-sonner-toast]")
      .filter({ hasText: "Mã khôi phục demo: 246810. Không gửi email thật." }),
  ).toBeVisible();
});

test("registration explains required fields, email format and password length", async ({
  page,
}) => {
  await page.goto("/register");
  await page
    .getByRole("button", { name: "Tạo tài khoản", exact: true })
    .click();
  await expect(
    page.getByText("Vui lòng nhập họ và tên.", { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Họ và tên", { exact: true })).toBeFocused();
  await page.getByLabel("Họ và tên", { exact: true }).fill("Nguyễn Thu Hà");
  await page.getByLabel("Email", { exact: true }).fill("invalid-email");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("short");
  await page
    .getByRole("button", { name: "Tạo tài khoản", exact: true })
    .click();
  await expect(
    page.getByText("Vui lòng nhập email hợp lệ.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Mật khẩu cần ít nhất 8 ký tự.", { exact: true }),
  ).toBeVisible();
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
});

test("registration blocks mismatched passwords and rechecks changes to either password", async ({
  page,
}) => {
  await page.goto("/register");
  await page.getByLabel("Họ và tên", { exact: true }).fill("Nguyễn Thu Hà");
  await page.getByLabel("Email", { exact: true }).fill("me@gmail.com");
  const password = page.getByLabel("Mật khẩu", { exact: true });
  const confirmation = page.getByLabel("Xác nhận mật khẩu", { exact: true });
  await password.fill("example-password");
  await confirmation.focus();
  await expect(
    page.getByText("Vui lòng nhập lại mật khẩu.", { exact: true }),
  ).toHaveCount(0);
  await confirmation.fill("different-password");
  await page
    .getByRole("button", { name: "Tạo tài khoản", exact: true })
    .click();
  const mismatch = page.getByText(
    "Mật khẩu xác nhận chưa khớp. Vui lòng nhập lại.",
    { exact: true },
  );
  await expect(mismatch).toBeVisible();
  await expect(confirmation).toHaveAttribute("aria-invalid", "true");
  await expect(confirmation).toBeFocused();
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
  await confirmation.fill("example-password");
  await expect(mismatch).toHaveCount(0);
  await page
    .getByRole("button", { name: "Hiện xác nhận mật khẩu", exact: true })
    .click();
  await expect(confirmation).toHaveAttribute("type", "text");
  await expect(confirmation).toHaveValue("example-password");
  await password.fill("changed-password");
  await expect(mismatch).toBeVisible();
  await confirmation.fill("changed-password");
  await page
    .getByRole("button", { name: "Tạo tài khoản", exact: true })
    .click();
  await expect(mismatch).toHaveCount(0);
  await expect(
    page
      .locator("[data-sonner-toast]")
      .filter({
        hasText: "Đã vào phiên demo. Không phải xác thực tài khoản thật.",
      }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

test("mock actions never claim authentication or email delivery succeeded", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Tiếp tục với Google" }).click();
  await expect(page.locator("[data-sonner-toast]")).toContainText(
    "Đã vào tài khoản Google demo. Không kết nối Google thật.",
  );
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill("thuha.demo@gmail.com");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("example-password");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(
    page.locator("[data-sonner-toast]").filter({
      hasText: "Đã vào phiên demo. Không phải xác thực tài khoản thật.",
    }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/forgot-password");
  await page.getByLabel("Email", { exact: true }).fill("me@gmail.com");
  await page
    .getByRole("button", { name: "Gửi liên kết đặt lại mật khẩu" })
    .click();
  await expect(
    page.locator("[data-sonner-toast]").filter({
      hasText: "Mã khôi phục demo: 246810. Không gửi email thật.",
    }),
  ).toBeVisible();
});
