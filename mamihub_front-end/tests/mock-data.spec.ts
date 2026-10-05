import { test, expect } from "@playwright/test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  mockProducts,
  mockUsers,
  mockCategories,
  mockCartItems,
  mockCartUserId,
  mockFavoriteProductIds,
  mockFavoriteUserId,
  mockReviews,
  mockOrders,
  mockShipments,
  mockShippingAddresses,
  mockMessages,
  mockConversations,
  mockInspections,
  mockCouriers,
  mockListingDraft,
  mockCategoryOptions,
  mockLocationOptions,
  getProductById,
  getMockCardContext,
} from "../src/data/mock";
import {
  flashDealsIds,
  homeProductsIds,
  searchProductsIds,
  guestProductsIds,
  sellerProductsIds,
  relatedProductsIds,
  cartRecommendationsIds,
} from "../src/data/mock/feeds";
import { toProductCard } from "../src/lib/productViews";
import { mockCartLeftColumnData } from "../src/data/mock/cartViews";
import { mockProductDetailRightColumnData } from "../src/data/mock/productDetailViews";
import { mockCheckoutBPackagesByMotherSplitData } from "../src/data/mock/checkoutViews";
import { formatCurrency } from "../src/utils/formatCurrency";

const productIds = new Set(mockProducts.map((product) => product.id));
const userIds = new Set(mockUsers.map((user) => user.id));
const categoryIds = new Set(mockCategories.map((category) => category.id));

test("mock entities have stable unique IDs, numeric prices and valid ISO dates", () => {
  for (const records of [
    mockProducts,
    mockUsers,
    mockCategories,
    mockReviews,
    mockOrders,
    mockShipments,
    mockMessages,
    mockConversations,
    mockInspections,
    mockCouriers,
  ]) {
    expect(new Set(records.map((record) => record.id)).size).toBe(
      records.length,
    );
  }
  expect(new Set(mockProducts.map((product) => product.slug)).size).toBe(
    mockProducts.length,
  );
  for (const product of mockProducts) {
    expect(userIds.has(product.sellerId)).toBe(true);
    expect(categoryIds.has(product.categoryId)).toBe(true);
    expect(Number.isFinite(product.price)).toBe(true);
    expect(product.price).toBeGreaterThanOrEqual(0);
    expect(product.originalPrice).toBeGreaterThanOrEqual(product.price);
    expect(product.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(Number.isNaN(Date.parse(product.createdAt))).toBe(false);
  }
  expect(new Set(mockUsers.map((user) => user.role))).toEqual(
    new Set(["USER"]),
  );
});

test("feeds, favorites and cart reference real listings without owning copies", () => {
  for (const ids of [
    flashDealsIds,
    homeProductsIds,
    searchProductsIds,
    guestProductsIds,
    sellerProductsIds,
    relatedProductsIds,
    cartRecommendationsIds,
    mockFavoriteProductIds,
  ]) {
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(productIds.has(id)).toBe(true);
  }
  expect(userIds.has(mockCartUserId)).toBe(true);
  expect(userIds.has(mockFavoriteUserId)).toBe(true);
  for (const item of mockCartItems) {
    const product = getProductById(item.productId);
    expect(product).toBeDefined();
    expect(product?.listingType).toBe("SALE");
    expect(product?.status).toBe("ACTIVE");
    expect(product?.sellerId).not.toBe(mockCartUserId);
    expect(Number.isInteger(item.quantity) && item.quantity > 0).toBe(true);
    expect(Object.keys(item).sort()).toEqual(["productId", "quantity"]);
  }
  const stroller = getProductById("aprica-karoon");
  expect(stroller).toBe(getProductById("product-aprica-karoon"));
  expect(mockCartLeftColumnData.stroller).toBe(stroller);
  expect(mockCartLeftColumnData.strollerItem).toBe(mockCartItems[0]);
  expect(mockCheckoutBPackagesByMotherSplitData.strollerItem).toBe(
    mockCartItems[0],
  );
  expect(mockCheckoutBPackagesByMotherSplitData.stroller).toBe(stroller);
  expect(mockProductDetailRightColumnData.product).toBe(stroller);
  expect(toProductCard(getMockCardContext(homeProductsIds[0])).product).toBe(
    getProductById(homeProductsIds[0]),
  );
});

test("orders, shipments and addresses form a consistent graph with correct totals", () => {
  for (const order of mockOrders) {
    expect(userIds.has(order.userId)).toBe(true);
    const address = mockShippingAddresses.find(
      (address) => address.id === order.addressId,
    );
    expect(address?.userId).toBe(order.userId);
    const subtotal = order.items.reduce(
      (total, item) => total + item.unitPrice * item.quantity,
      0,
    );
    expect(subtotal).toBe(order.totals.subtotal);
    expect(
      subtotal +
        order.totals.shipping -
        order.totals.shippingDiscount -
        order.totals.voucherDiscount,
    ).toBe(order.totals.total);
    const parcelProducts: string[] = [];
    for (const shipmentId of order.shipmentIds) {
      const shipment = mockShipments.find(
        (shipment) => shipment.id === shipmentId,
      );
      expect(shipment?.orderId).toBe(order.id);
      expect(userIds.has(shipment?.sellerId ?? "")).toBe(true);
      for (const id of shipment?.productIds ?? []) {
        expect(getProductById(id)?.sellerId).toBe(shipment?.sellerId);
        parcelProducts.push(id);
      }
      const dates =
        shipment?.events.map((event) => Date.parse(event.occurredAt)) ?? [];
      expect(
        dates.every((date, index) => index === 0 || date >= dates[index - 1]),
      ).toBe(true);
    }
    expect(parcelProducts.sort()).toEqual(
      order.items.map((item) => item.productId).sort(),
    );
  }
});

test("reviews, existing message threads, drafts and inspection reference existing entities", () => {
  for (const review of mockReviews) {
    expect(userIds.has(review.authorId)).toBe(true);
    if (review.sellerId) expect(userIds.has(review.sellerId)).toBe(true);
    if (review.productId) expect(productIds.has(review.productId)).toBe(true);
    expect(review.rating).toBeGreaterThanOrEqual(1);
    expect(review.rating).toBeLessThanOrEqual(5);
  }
  for (const conversation of mockConversations) {
    expect(productIds.has(conversation.productId)).toBe(true);
    for (const id of conversation.participantIds)
      expect(userIds.has(id)).toBe(true);
    for (const id of conversation.messageIds) {
      const message = mockMessages.find((message) => message.id === id);
      expect(message?.conversationId).toBe(conversation.id);
      expect(conversation.participantIds).toContain(message?.senderId);
    }
  }
  for (const inspection of mockInspections) {
    expect(mockOrders.some((order) => order.id === inspection.orderId)).toBe(
      true,
    );
    expect(
      mockShipments.some(
        (shipment) =>
          shipment.id === inspection.shipmentId &&
          shipment.orderId === inspection.orderId,
      ),
    ).toBe(true);
    expect(
      mockCouriers.some((courier) => courier.id === inspection.courierId),
    ).toBe(true);
  }
  expect(getProductById(mockListingDraft.productId)?.status).toBe("DRAFT");
  for (const option of mockCategoryOptions)
    expect(categoryIds.has(option.categoryId)).toBe(true);
  expect(
    mockLocationOptions.some((option) => option.id === mockListingDraft.cityId),
  ).toBe(true);
  expect(
    mockLocationOptions.some(
      (option) =>
        option.id === mockListingDraft.districtId &&
        option.parentId === mockListingDraft.cityId,
    ),
  ).toBe(true);
});

test("every mock product/avatar/attachment resolves to a local asset", () => {
  const images = [
    ...mockProducts.flatMap((product) => product.images),
    ...mockUsers.flatMap((user) => (user.avatar ? [user.avatar] : [])),
    ...mockMessages.flatMap(
      (message) =>
        message.attachments?.map((attachment) => attachment.image) ?? [],
    ),
    ...mockInspections.flatMap((inspection) =>
      inspection.proofs.map((proof) => proof.image),
    ),
  ];
  for (const image of images) {
    expect(image).toMatch(/^\/assets\/images\//);
    expect(existsSync(join(process.cwd(), "public", image))).toBe(true);
  }
});

test("presentational components receive data through props and static mocks do not generate IDs or dates", () => {
  function files(directory: string): string[] {
    return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? files(join(directory, entry.name))
        : [join(directory, entry.name)],
    );
  }
  for (const file of [
    ...files("src/components"),
    ...files("src/pages").filter((file) => file.includes("sections")),
  ].filter((file) => file.endsWith(".tsx"))) {
    expect(readFileSync(file, "utf8")).not.toMatch(
      /from\s+["'][^"']*data\/mock/,
    );
  }
  for (const file of files("src/data/mock").filter((file) =>
    file.endsWith(".ts"),
  )) {
    expect(readFileSync(file, "utf8")).not.toMatch(
      /Math\.random|Date\.now|crypto\.randomUUID|new Date\(\)/,
    );
  }
  expect(formatCurrency(1450000)).toBe("1.450.000 đ");
});

test("product detail resolves the selected listing from the shared dataset", async ({
  page,
}) => {
  const product = getProductById(homeProductsIds[0]);
  expect(product).toBeDefined();
  if (!product) return;
  await page.goto(`/products/${product.slug}`);
  await expect(page.locator("main h1")).toHaveText(product.name.trim());
  await expect(page.locator("#main-gallery-view")).toHaveAttribute(
    "src",
    product.images[0],
  );
  await expect(page.locator("main")).toContainText(
    formatCurrency(product.price, "₫"),
  );
});
