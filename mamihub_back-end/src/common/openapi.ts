import type { OpenAPIObject, SchemaObject } from '@nestjs/swagger';
import { UsageDuration, ListingAccessory, WarrantyStatus } from '../generated/prisma/enums.js';
import { OrderStatus, ListingStatus } from '../generated/prisma/enums.js';

const string: SchemaObject = { type: 'string' };
const integer: SchemaObject = { type: 'integer' };
const boolean: SchemaObject = { type: 'boolean' };
const date: SchemaObject = { type: 'string', format: 'date-time' };
const nullableString: SchemaObject = { type: 'string', nullable: true };
const ref = (name: string): SchemaObject => ({ allOf: [{ $ref: `#/components/schemas/${name}` }] });
const array = (items: SchemaObject): SchemaObject => ({ type: 'array', items });
const object = (properties: Record<string, SchemaObject>, required = Object.keys(properties)): SchemaObject => ({ type: 'object', properties, required });
const page = (items: SchemaObject) => object({ items: array(items), total: integer, page: integer, limit: integer });
const enumString = (values: string[]): SchemaObject => ({ type: 'string', enum: values });

// Response schemas reflect the serializers. Request schemas come from controller DTOs.
export function completeOpenApi(document: OpenAPIObject): OpenAPIObject {
  const user = object({ id: string, name: string, role: enumString(['USER', 'ADMIN']), joinedAt: date, avatar: string, location: string, provinceCode:nullableString,provinceName:nullableString,wardCode:nullableString,wardName:nullableString }, ['id', 'name', 'role', 'joinedAt']);
  const schemas: Record<string, SchemaObject> = {
    PublicUser: user,
    User: object({ ...user.properties, email: { type: 'string', format: 'email' }, emailVerified: boolean, hasPassword: boolean }, [...user.required ?? [], 'email', 'emailVerified']),
    Message: object({ message: string }),
    Totals: object({ subtotal: integer, shipping: integer, shippingDiscount: integer, voucherDiscount: integer, total: integer, savings: integer }),
    Upload: object({ id: string, ownerId: string, url: string, publicId: string, createdAt: date }),
    Category: object({ id: string, name: string, slug: string, hidden: boolean, listingCount: integer, sortOrder: integer }, ['id', 'name', 'slug', 'hidden', 'sortOrder']),
    Province: object({code: string, name: string}),
    Ward: object({code: string, name: string, provinceCode: string}),
    AddressSuggestion: object({placeId: string, description: string, mainText: string, secondaryText: string}),
    PlaceDetail: object({placeId: string, formattedAddress: string, latitude: {type: 'number'}, longitude: {type: 'number'}}),
    Address: object({ id: string, userId: string, recipientName: string, phone: string, address: string, label: string, instructions: string, provinceCode: nullableString, provinceName: nullableString, wardCode: nullableString, wardName: nullableString, addressLine: nullableString, formattedAddress: nullableString, placeId: nullableString, latitude: {type: 'number', nullable:true}, longitude: {type:'number',nullable:true}, isDefault:boolean, createdAt:date,updatedAt:date, quietHours: object({ startHour: integer, endHour: integer }) }, ['id','userId','recipientName','phone','address','label','instructions','quietHours']),
    Product: object({ id: string, slug: string, name: string, description: string, price: integer, originalPrice: integer, stock: integer, imageAlt: string, categoryId: string, sellerId: string,
      addressLine: { ...nullableString, description: 'Only returned on authenticated owner listing endpoints.' },
      brand: nullableString, model: nullableString, usageDuration: { ...enumString(Object.values(UsageDuration)), nullable: true },
      hasDefects: { ...boolean, nullable: true }, defectDescription: nullableString,
      accessories: array(enumString(Object.values(ListingAccessory))), accessoriesOther: nullableString,
      warrantyStatus: { ...enumString(Object.values(WarrantyStatus)), nullable: true }, warrantyExpiresAt: { type: 'string', format: 'date', nullable: true },
      negotiable: boolean, clothingSize: nullableString, material: nullableString,
      expiresAt: { type: 'string', format: 'date', nullable: true }, isSealed: { ...boolean, nullable: true }, quantityLabel: nullableString,
      condition: enumString(['NEW', 'LIKE_NEW', 'GOOD', 'USED']), conditionDescription: string, listingType: enumString(['SALE', 'FREE_EXCHANGE']), status: enumString(Object.values(ListingStatus)), location: string, provinceCode:nullableString,provinceName:nullableString,wardCode:nullableString,wardName:nullableString, allowCod: boolean, allowInspection: boolean, createdAt: date,
      images: array(string), uploads: array(object({ id: nullableString, url: string })), seller: ref('PublicUser'), ageRangeMonths: object({ min: integer, max: integer }), rejectionReason: nullableString,
    }, ['id', 'slug', 'name', 'description', 'price', 'originalPrice', 'stock', 'imageAlt', 'categoryId', 'sellerId', 'condition', 'conditionDescription', 'listingType', 'status', 'location', 'allowCod', 'allowInspection', 'createdAt', 'images', 'uploads']),
    OrderItem: object({ productId: string, quantity: integer, unitPrice: integer, productName: string, image: string, sellerId: string, status: enumString(Object.values(OrderStatus)), inspection: nullableString }),
    OrderFulfillment: object({ sellerId: string, status: enumString(Object.values(OrderStatus)), inspection: nullableString, productIds: array(string), subtotal: integer, shipping: integer, discountAmount: integer, total: integer }),
    Order: object({ id: string, userId: string, addressId: nullableString, createdAt: date, couponCode: nullableString, discountAmount: integer, status: enumString(Object.values(OrderStatus)), paymentMethod: enumString(['COD']), address: ref('Address'), items: array(ref('OrderItem')), fulfillments: array(ref('OrderFulfillment')), payableTotal: integer, totals: ref('Totals'), shipmentIds: array(string), inspection: { type: 'string', nullable: true, enum: ['ACCEPTED', 'REJECTED', null] } }),
    Exchange: object({ id: string, productId: string, requesterId: string, message: string, status: enumString(['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'COMPLETED']), createdAt: date, updatedAt: date, product: object({ name: string, sellerId: string }), requester: object({ id: string, name: string }) }, ['id', 'productId', 'requesterId', 'message', 'status', 'createdAt', 'updatedAt']),
    Report: object({ id: string, reporterId: string, productId: nullableString, userId: nullableString, reason: enumString(['SCAM', 'SPAM', 'PROHIBITED_PRODUCT', 'MISLEADING_INFORMATION', 'INAPPROPRIATE_CONTENT', 'OTHER']), description: string, status: enumString(['PENDING', 'PROCESSING', 'REVIEWED', 'IGNORED']), createdAt: date }),
    Auth: object({ accessToken: string, refreshToken: string, user: ref('User') }),
    Error: object({ statusCode: integer, message: { oneOf: [string, array(string)] }, error: string }, ['statusCode', 'message']),
  };
  schemas.Coupon = object({ id: string, code: string, name: string, sourceType: enumString(['PLATFORM', 'SELLER']), discountType: enumString(['PERCENTAGE', 'FIXED_AMOUNT']), discountValue: integer, maxDiscountAmount: { ...integer, nullable: true }, minOrderAmount: integer, usageLimit: { ...integer, nullable: true }, usageLimitPerUser: { ...integer, nullable: true }, usedCount: integer, targetType: enumString(['ALL_USERS', 'NEW_USERS']), startAt: date, endAt: date, status: enumString(['DRAFT', 'SCHEDULED', 'ACTIVE', 'EXPIRED', 'DISABLED']), scope: enumString(['GLOBAL']), createdAt: date, updatedAt: date });
  schemas.AdminAuditLog = object({ id: string, actorId: nullableString, actorName: string, action: string, targetType: string, targetId: string, targetName: string, reason: nullableString, createdAt: date });
  schemas.SellerOrderSummary = object({ id: string, status: enumString(Object.values(OrderStatus)), inspection: nullableString,
    total: integer, subtotal: integer, shipping: integer, discountAmount: integer, createdAt: date,
    items: array(object({ productId: string, productName: string, quantity: integer, unitPrice: integer, image: string })) });
  schemas.SellerOrderDetail = object({ ...schemas.SellerOrderSummary.properties, delivery: { oneOf: [
    object({ available: { type: 'boolean', enum: [true] }, address: object({ recipientName: string, phone: string, address: string, instructions: string }, ['recipientName', 'phone', 'address']) }),
    object({ available: { type: 'boolean', enum: [false] }, reason: enumString(['NOT_IN_DELIVERY_STATE', 'LINKED_ORDER_UNSUPPORTED', 'INVALID_SNAPSHOT', 'AMBIGUOUS_GROUP']) }),
  ] } });
  schemas.AdminOrder = object({ id: string, userId: string, createdAt: date, status: enumString(Object.values(OrderStatus)), paymentMethod: string,
    items: array(ref('OrderItem')), fulfillments: array(ref('OrderFulfillment')), payableTotal: integer,
    couponCode: nullableString, discountAmount: integer, totals: ref('Totals'), shipmentIds: array(string), inspection: nullableString,
    buyer: object({ id: string, name: string }) });
  document.components ??= {};
  document.components.schemas = { ...document.components.schemas, ...schemas };
  const responses: Record<string, SchemaObject> = {
    'GET /api': string,
    'GET /api/locations/provinces': array(ref('Province')),
    'GET /api/locations/provinces/{code}/wards': array(ref('Ward')),
    'GET /api/locations/autocomplete': array(ref('AddressSuggestion')),
    'GET /api/locations/places/{id}': ref('PlaceDetail'),
    'PATCH /api/addresses/{id}/default': ref('Address'),
    'POST /api/auth/register': object({ user: ref('User'), message: string }),
    'GET /api/users/me': ref('User'), 'PATCH /api/users/me': ref('User'), 'GET /api/users/{id}': ref('PublicUser'),
    'GET /api/categories': array(ref('Category')), 'GET /api/admin/categories': array(ref('Category')), 'POST /api/admin/categories': ref('Category'), 'PATCH /api/admin/categories/{id}': ref('Category'),
    'GET /api/addresses': array(ref('Address')), 'POST /api/addresses': ref('Address'), 'PATCH /api/addresses/{id}': ref('Address'),
    'GET /api/products': page(ref('Product')), 'GET /api/users/me/products': page(ref('Product')), 'GET /api/products/{id}': ref('Product'), 'POST /api/products': ref('Product'), 'PATCH /api/products/{id}': ref('Product'),
    'POST /api/products/pricing-suggestion': { oneOf: [
      object({ status: enumString(['AVAILABLE']), recommendedPrice: integer, minPrice: integer, maxPrice: integer, sellerPrice: integer,
        priceAssessment: enumString(['LOW', 'FAIR', 'HIGH']), confidence: enumString(['LOW', 'MEDIUM', 'HIGH']),
          similarListingCount: integer, reasons: array(string), source: enumString(['AI', 'BASELINE']),
            marketSources: object({internalCount:integer, externalCount:integer}), summary: string, warnings: array(string),
            reasonCodes: array(enumString(['SOURCE_COUNTS', 'RETAIL_ADJUSTED', 'UNKNOWN_CONDITION', 'CONDITION_USAGE', 'DECLARED_DEFECTS', 'SPARSE_INTERNAL', 'PRICE_SPREAD', 'STALE_REFERENCES', 'ORIGINAL_PRICE_ESTIMATE'])),
            differencePercent: { type: 'number' }, confidenceScore: integer,
            priceStatus: enumString(['BELOW_REFERENCE', 'NEAR_REFERENCE', 'ABOVE_REFERENCE']),
            marketDetails: object({ newCount: integer, usedCount: integer, unknownCount: integer, independentSources: integer }) }),
      object({ status: enumString(['INSUFFICIENT_DATA']), sellerPrice: integer, confidence: enumString(['LOW']),
          similarListingCount: integer, reasons: array(string), source: enumString(['BASELINE']),
          marketSources: object({internalCount:integer, externalCount:integer}) }),
    ] },
    'POST /api/uploads/images': array(ref('Upload')),
    'GET /api/favorites': array(ref('Product')), 'PUT /api/favorites/{id}': object({ productId: string }),
    'GET /api/cart': object({ unavailableItems: array(object({ productId: string, quantity: integer })), items: array(object({ productId: string, quantity: integer, product: ref('Product') })), totals: ref('Totals') }),
    'PUT /api/cart/items/{id}': object({ productId: string, quantity: integer }), 'POST /api/cart/quote': ref('Totals'),
    'POST /api/orders': ref('Order'), 'GET /api/orders': page(ref('Order')), 'GET /api/orders/{id}': ref('Order'), 'POST /api/orders/{id}/inspection': ref('Order'),
    'GET /api/seller/orders': page(ref('SellerOrderSummary')), 'GET /api/seller/orders/{id}': ref('SellerOrderDetail'),
    'POST /api/seller/orders/{id}/action': ref('Message'),
    'POST /api/orders/{id}/cancel': ref('Order'),
    'POST /api/orders/{id}/sellers/{sellerId}/cancel': ref('Order'),
    'POST /api/orders/{id}/sellers/{sellerId}/inspection': ref('Order'),
    'GET /api/exchanges': page(ref('Exchange')), 'POST /api/exchanges': ref('Exchange'), 'PATCH /api/exchanges/{id}': ref('Exchange'),
    'POST /api/reports': ref('Report'), 'GET /api/admin/reports': page(object({ ...schemas.Report.properties, reporter: ref('User'), product: { ...object({ id: string, name: string, sellerId: string }), nullable: true }, targetUser: { ...ref('User'), nullable: true } })), 'PATCH /api/admin/reports/{id}': object({ id: string, status: enumString(['PROCESSING', 'REVIEWED', 'IGNORED']) }),
    'GET /api/admin/products': page(object({ ...schemas.Product.properties, categoryName: string, seller: ref('User') })), 'GET /api/admin/products/{id}': object({ ...schemas.Product.properties, categoryName: string, seller: ref('User'), reportCount: integer }), 'PATCH /api/admin/products/{id}': ref('Product'),
    'GET /api/admin/users': page(object({ ...schemas.User.properties, suspended: boolean, listingCount: integer, orderCount: integer, reportCount: integer })),
    'GET /api/admin/users/{id}': object({ ...schemas.User.properties, suspended: boolean, listingCount: integer, orderCount: integer, reportCount: integer }), 'PATCH /api/admin/users/{id}': object({ id: string, suspended: boolean }),
    'POST /api/admin/orders/{id}/sellers/{sellerId}/cancel': ref('Message'),
    'GET /api/admin/orders': page(ref('AdminOrder')), 'GET /api/admin/orders/{id}': ref('AdminOrder'),
    'GET /api/admin/dashboard': object({ listingTimeline: array(object({ date: { type: 'string', format: 'date' }, count: integer })), listingStatuses: array(object({ status: string, count: integer })), activities: array(object({ id: string, type: string, title: string, date, url: string })), timezone: string }),
    'GET /api/admin/reports/{id}': object({ ...schemas.Report.properties, reporter: ref('User'), product: { ...ref('Product'), nullable: true }, targetUser: { ...ref('User'), nullable: true } }),
    'GET /api/admin/audit-logs': page(ref('AdminAuditLog')),
    'GET /api/admin/coupons': page(ref('Coupon')), 'GET /api/admin/coupons/{id}': ref('Coupon'), 'POST /api/admin/coupons': ref('Coupon'), 'PATCH /api/admin/coupons/{id}': ref('Coupon'),
    'GET /api/admin/stats': object({ users: integer, listings: integer, pendingListings: integer, orders: integer, pendingReports: integer }),
  };
  for (const variant of responses['POST /api/products/pricing-suggestion'].oneOf ?? []) {
    if ('properties' in variant) variant.properties = { ...variant.properties,
      marketSearchAttempted: boolean, marketSearchSuccess: boolean,
      marketSearchFailureReason: enumString(['UNAUTHORIZED', 'INSUFFICIENT_CREDITS', 'RATE_LIMITED', 'UPSTREAM_UNAVAILABLE', 'REQUEST_REJECTED', 'INVALID_RESPONSE', 'TRUNCATED_RESPONSE', 'SEARCH_NOT_EXECUTED', 'TIMEOUT', 'NETWORK_ERROR', 'UNCONFIGURED']),
      pricingMethod: enumString(['INTERNAL_MARKET', 'EXTERNAL_MARKET', 'MIXED_MARKET', 'RULE_FALLBACK']),
      productIdentity: object({ name: string, brand: nullableString, model: nullableString }),
      referenceProducts: array(object({ title: string, price: integer, condition: enumString(['NEW', 'LIKE_NEW', 'GOOD', 'USED']), sourceUrl: string })),
      matchedProducts: array(object({ title: string, price: { type: ['integer', 'null'] }, condition: enumString(['NEW', 'LIKE_NEW', 'GOOD', 'USED', 'UNKNOWN']), sourceUrl: string })),
    };
  }
  for (const [path, item] of Object.entries(document.paths)) for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
    const operation = item[method];
    if (!operation) continue;
    const key = `${method.toUpperCase()} ${path}`;
    const success = Object.keys(operation.responses).find(status => /^2/.test(status)) ?? '200';
    const schema = responses[key] ?? (['login', 'google', 'refresh'].some(action => path === `/api/auth/${action}`) ? ref('Auth') : ref('Message'));
    operation.responses[success] = { description: 'Success', content: { 'application/json': { schema },
      ...(key === 'POST /api/products/pricing-suggestion' ? { 'application/x-ndjson': { schema: { type: 'string' as const, description: 'Newline-delimited progress (MARKET_SEARCH/ANALYSIS), final result, or sanitized error events. Requested via Accept header.' } } } : {}),
    } };
    for (const status of ['400', '401', '403', '404', '409', '429', '500', '503']) operation.responses[status] ??= { description: `HTTP ${status}; see API.md for endpoint-specific behavior`, content: { 'application/json': { schema: ref('Error') } } };
    if ((path.startsWith('/api/auth/') && path !== '/api/auth/change-password') || (method === 'get' && ['/api', '/api/products', '/api/products/{id}', '/api/categories', '/api/users/{id}', '/api/locations/provinces', '/api/locations/provinces/{code}/wards'].includes(path))) operation.security = [];
  }
  return document;
}
