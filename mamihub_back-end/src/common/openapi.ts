import type { OpenAPIObject, SchemaObject } from '@nestjs/swagger';

const string: SchemaObject = { type: 'string' };
const integer: SchemaObject = { type: 'integer' };
const boolean: SchemaObject = { type: 'boolean' };
const date: SchemaObject = { type: 'string', format: 'date-time' };
const nullableString: SchemaObject = { type: 'string', nullable: true };
const ref = (name: string): SchemaObject => ({ allOf: [{ $ref: `#/components/schemas/${name}` }] });
const array = (items: SchemaObject): SchemaObject => ({ type: 'array', items });
const object = (properties: Record<string, SchemaObject>, required = Object.keys(properties)): SchemaObject => ({ type: 'object', properties, required });
const cursorPage = (items: SchemaObject) => object({items: array(items), nextCursor: nullableString});
const page = (items: SchemaObject) => object({ items: array(items), total: integer, page: integer, limit: integer });
const enumString = (values: string[]): SchemaObject => ({ type: 'string', enum: values });

// Response schemas reflect the serializers. Request schemas come from controller DTOs.
export function completeOpenApi(document: OpenAPIObject): OpenAPIObject {
  const user = object({ id: string, name: string, role: enumString(['USER', 'ADMIN']), joinedAt: date, avatar: string, location: string, provinceCode:nullableString,provinceName:nullableString,wardCode:nullableString,wardName:nullableString }, ['id', 'name', 'role', 'joinedAt']);
  const schemas: Record<string, SchemaObject> = {
    PublicUser: user,
    User: object({ ...user.properties, email: { type: 'string', format: 'email' }, emailVerified: boolean }, [...user.required ?? [], 'email', 'emailVerified']),
    Message: object({ message: string }),
    Totals: object({ subtotal: integer, shipping: integer, shippingDiscount: integer, voucherDiscount: integer, total: integer, savings: integer }),
    Upload: object({ id: string, ownerId: string, url: string, publicId: string, createdAt: date }),
    Category: object({ id: string, name: string, slug: string, hidden: boolean, listingCount: integer }, ['id', 'name', 'slug', 'hidden']),
    Province: object({code: string, name: string}),
    Ward: object({code: string, name: string, provinceCode: string}),
    AddressSuggestion: object({placeId: string, description: string, mainText: string, secondaryText: string}),
    PlaceDetail: object({placeId: string, formattedAddress: string, latitude: {type: 'number'}, longitude: {type: 'number'}}),
    ChatMessage: object({id: string, conversationId: string, senderId: string, type: enumString(['TEXT','IMAGE']), content: string, uploadId: nullableString, imageUrl: nullableString, clientId: string, createdAt: date}),
    Conversation: object({id: string, createdAt: date, lastMessageAt: date, participants: array(object({user: ref('PublicUser'), lastReadAt: {...date, nullable:true}})), product: {...object({id:string,name:string,price:integer,listingType:enumString(['SALE','FREE_EXCHANGE']),status:string,image:string},['id','name','price','listingType','status']),nullable:true}, lastMessage: {...ref('ChatMessage'),nullable:true}, unreadCount: integer}),
    Address: object({ id: string, userId: string, recipientName: string, phone: string, address: string, label: string, instructions: string, provinceCode: nullableString, provinceName: nullableString, wardCode: nullableString, wardName: nullableString, addressLine: nullableString, formattedAddress: nullableString, placeId: nullableString, latitude: {type: 'number', nullable:true}, longitude: {type:'number',nullable:true}, isDefault:boolean, createdAt:date,updatedAt:date, quietHours: object({ startHour: integer, endHour: integer }) }, ['id','userId','recipientName','phone','address','label','instructions','quietHours']),
    Product: object({ id: string, slug: string, name: string, description: string, price: integer, originalPrice: integer, stock: integer, imageAlt: string, categoryId: string, sellerId: string,
      condition: enumString(['NEW', 'LIKE_NEW', 'GOOD', 'USED']), conditionDescription: string, listingType: enumString(['SALE', 'FREE_EXCHANGE']), status: enumString(['DRAFT', 'PENDING', 'ACTIVE', 'REJECTED', 'SOLD', 'HIDDEN']), location: string, provinceCode:nullableString,provinceName:nullableString,wardCode:nullableString,wardName:nullableString, allowCod: boolean, allowInspection: boolean, createdAt: date,
      images: array(string), uploads: array(object({ id: nullableString, url: string })), seller: ref('PublicUser'), ageRangeMonths: object({ min: integer, max: integer }), rejectionReason: nullableString,
    }, ['id', 'slug', 'name', 'description', 'price', 'originalPrice', 'stock', 'imageAlt', 'categoryId', 'sellerId', 'condition', 'conditionDescription', 'listingType', 'status', 'location', 'allowCod', 'allowInspection', 'createdAt', 'images', 'uploads']),
    OrderItem: object({ productId: string, quantity: integer, unitPrice: integer, productName: string, image: string, sellerId: string }),
    Order: object({ id: string, userId: string, addressId: string, createdAt: date, status: enumString(['PROCESSING', 'DELIVERED', 'CANCELLED']), paymentMethod: enumString(['COD']), address: ref('Address'), items: array(ref('OrderItem')), totals: ref('Totals'), shipmentIds: array(string), inspection: { type: 'string', nullable: true, enum: ['ACCEPTED', 'REJECTED', null] } }),
    Exchange: object({ id: string, productId: string, requesterId: string, message: string, status: enumString(['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED', 'COMPLETED']), createdAt: date, updatedAt: date, product: object({ name: string, sellerId: string }), requester: object({ id: string, name: string }) }, ['id', 'productId', 'requesterId', 'message', 'status', 'createdAt', 'updatedAt']),
    Report: object({ id: string, reporterId: string, productId: nullableString, userId: nullableString, reason: enumString(['SCAM', 'SPAM', 'PROHIBITED_PRODUCT', 'MISLEADING_INFORMATION', 'INAPPROPRIATE_CONTENT', 'OTHER']), description: string, status: enumString(['PENDING', 'REVIEWED', 'IGNORED']), createdAt: date }),
    Auth: object({ accessToken: string, refreshToken: string, user: ref('User') }),
    Error: object({ statusCode: integer, message: { oneOf: [string, array(string)] }, error: string }, ['statusCode', 'message']),
  };
  document.components ??= {};
  document.components.schemas = { ...document.components.schemas, ...schemas };
  const responses: Record<string, SchemaObject> = {
    'GET /api': string,
    'GET /api/locations/provinces': array(ref('Province')),
    'GET /api/locations/provinces/{code}/wards': array(ref('Ward')),
    'GET /api/locations/autocomplete': array(ref('AddressSuggestion')),
    'GET /api/locations/places/{id}': ref('PlaceDetail'),
    'PATCH /api/addresses/{id}/default': ref('Address'),
    'GET /api/chat/unread': object({unreadCount:integer}),
    'GET /api/chat/conversations': cursorPage(ref('Conversation')),
    'POST /api/chat/conversations': ref('Conversation'),
    'GET /api/chat/conversations/{id}': ref('Conversation'),
    'GET /api/chat/conversations/{id}/messages': cursorPage(ref('ChatMessage')),
    'POST /api/chat/conversations/{id}/messages': ref('ChatMessage'),
    'PATCH /api/chat/conversations/{id}/read': object({conversationId:string,userId:string,lastReadAt:{...date,nullable:true}}),
    'POST /api/auth/register': object({ user: ref('User'), message: string }),
    'GET /api/users/me': ref('User'), 'PATCH /api/users/me': ref('User'), 'GET /api/users/{id}': ref('PublicUser'),
    'GET /api/categories': array(ref('Category')), 'GET /api/admin/categories': array(ref('Category')), 'POST /api/admin/categories': ref('Category'), 'PATCH /api/admin/categories/{id}': ref('Category'),
    'GET /api/addresses': array(ref('Address')), 'POST /api/addresses': ref('Address'), 'PATCH /api/addresses/{id}': ref('Address'),
    'GET /api/products': page(ref('Product')), 'GET /api/users/me/products': page(ref('Product')), 'GET /api/products/{id}': ref('Product'), 'POST /api/products': ref('Product'), 'PATCH /api/products/{id}': ref('Product'),
    'POST /api/uploads/images': array(ref('Upload')),
    'GET /api/favorites': array(ref('Product')), 'PUT /api/favorites/{id}': object({ productId: string }),
    'GET /api/cart': object({ items: array(object({ productId: string, quantity: integer, product: ref('Product') })), totals: ref('Totals') }),
    'PUT /api/cart/items/{id}': object({ productId: string, quantity: integer }), 'POST /api/cart/quote': ref('Totals'),
    'POST /api/orders': ref('Order'), 'GET /api/orders': page(ref('Order')), 'GET /api/orders/{id}': ref('Order'), 'POST /api/orders/{id}/inspection': ref('Order'),
    'GET /api/seller/orders': page(object({ id: string, status: string, createdAt: date, address: ref('Address'), items: array(object({ productId: string, productName: string, quantity: integer, unitPrice: integer, image: string })) })),
    'GET /api/exchanges': page(ref('Exchange')), 'POST /api/exchanges': ref('Exchange'), 'PATCH /api/exchanges/{id}': ref('Exchange'),
    'POST /api/reports': ref('Report'), 'GET /api/admin/reports': page(ref('Report')), 'PATCH /api/admin/reports/{id}': ref('Report'),
    'GET /api/admin/products': page(ref('Product')), 'PATCH /api/admin/products/{id}': ref('Product'),
    'GET /api/admin/users': page(object({ ...schemas.User.properties, suspended: boolean }, [...schemas.User.required ?? [], 'suspended'])), 'PATCH /api/admin/users/{id}': object({ id: string, suspended: boolean }),
    'GET /api/admin/stats': object({ users: integer, listings: integer, pendingListings: integer, orders: integer, pendingReports: integer }),
  };
  for (const [path, item] of Object.entries(document.paths)) for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
    const operation = item[method];
    if (!operation) continue;
    const key = `${method.toUpperCase()} ${path}`;
    const success = Object.keys(operation.responses).find(status => /^2/.test(status)) ?? '200';
    const schema = responses[key] ?? (['login', 'google', 'refresh'].some(action => path === `/api/auth/${action}`) ? ref('Auth') : ref('Message'));
    operation.responses[success] = { description: 'Success', content: { 'application/json': { schema } } };
    for (const status of ['400', '401', '403', '404', '409', '429', '500', '503']) operation.responses[status] ??= { description: `HTTP ${status}; see API.md for endpoint-specific behavior`, content: { 'application/json': { schema: ref('Error') } } };
    if ((path.startsWith('/api/auth/') && path !== '/api/auth/change-password') || (method === 'get' && ['/api', '/api/products', '/api/products/{id}', '/api/categories', '/api/users/{id}', '/api/locations/provinces', '/api/locations/provinces/{code}/wards'].includes(path))) operation.security = [];
  }
  return document;
}
