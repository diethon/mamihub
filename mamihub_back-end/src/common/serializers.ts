import type { User, Listing, ListingImage, Address, Order, OrderItem } from '../generated/prisma/client.js';
import { buyerAddressSnapshot, financialOrderView } from './order-privacy.js';

export function userView(user: User, privateView = false) {
  return { id: user.id, name: user.name, role: user.role,
    avatar: user.avatar ?? undefined, location: user.location ?? undefined,
    provinceCode: user.provinceCode, provinceName: user.provinceName, wardCode: user.wardCode, wardName: user.wardName,
    joinedAt: user.joinedAt.toISOString(),
    ...(privateView ? { email: user.email, emailVerified: Boolean(user.emailVerifiedAt), hasPassword: Boolean(user.passwordHash) } : {}),
  };
}
export function productView(product: Listing & { images: ListingImage[]; seller?: User }) {
  return { id: product.id, slug: product.slug, name: product.name, description: product.description,
    price: product.price, originalPrice: product.originalPrice, stock: product.stock,
    brand: product.brand, model: product.model, usageDuration: product.usageDuration,
    hasDefects: product.hasDefects, defectDescription: product.defectDescription,
    accessories: product.accessories, accessoriesOther: product.accessoriesOther,
    warrantyStatus: product.warrantyStatus, warrantyExpiresAt: product.warrantyExpiresAt?.toISOString().slice(0, 10) ?? null,
    negotiable: product.negotiable, clothingSize: product.clothingSize, material: product.material,
    expiresAt: product.expiresAt?.toISOString().slice(0, 10) ?? null, isSealed: product.isSealed, quantityLabel: product.quantityLabel,
    imageAlt: product.imageAlt, categoryId: product.categoryId, sellerId: product.sellerId,
    condition: product.condition, conditionDescription: product.conditionDescription,
    listingType: product.listingType, status: product.status, rejectionReason: product.rejectionReason, location: product.location,
    isPlanLocked: Boolean(product.isPlanLocked),
    provinceCode: product.provinceCode, provinceName: product.provinceName, wardCode: product.wardCode, wardName: product.wardName,
    allowCod: product.allowCod, allowInspection: product.allowInspection,
    createdAt: product.createdAt.toISOString(),
    images: product.images.sort((a, b) => a.sortOrder - b.sortOrder).map(image => image.url),
    uploads: product.images.map(image => ({ id: image.uploadId, url: image.url })),
    ...(product.seller ? { seller: userView(product.seller) } : {}),
    ageRangeMonths: product.ageMin !== null && product.ageMax !== null ? { min: product.ageMin, max: product.ageMax } : undefined,
  };
}
export function addressView(address: Address) {
  const { quietStart, quietEnd, deletedAt: _deletedAt, ...fields } = address;
  return { ...fields, quietHours: { startHour: quietStart, endHour: quietEnd } };
}
export function orderView(order: Order & { items: OrderItem[] }) {
  return { ...financialOrderView(order), addressId: order.addressId, address: buyerAddressSnapshot(order.addressSnapshot) };
}
