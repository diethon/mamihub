import type { Product, Category } from '../types';
// Explicit whitelist: no user ID, email, phone, avatar or exact delivery address.
export function listingPricingContext(product: Product, category: Category) {
  return {
    title: product.name, category: { id: category.id, name: category.name, slug: category.slug },
    brand: product.brand ?? null, model: product.model ?? null, condition: product.condition,
    usageDuration: product.usageDuration ?? null, originalPrice: product.originalPrice, sellerPrice: product.price,
    hasDefects: product.hasDefects ?? null, defectDescription: product.defectDescription ?? null,
    accessories: product.accessories ?? [], accessoriesOther: product.accessoriesOther ?? null,
    warranty: { status: product.warrantyStatus ?? null, expiresAt: product.warrantyExpiresAt ?? null },
    attributes: { clothingSize: product.clothingSize ?? null, material: product.material ?? null, expiresAt: product.expiresAt ?? null, isSealed: product.isSealed ?? null, quantityLabel: product.quantityLabel ?? null },
    location: { provinceCode: product.provinceCode ?? null, provinceName: product.provinceName ?? null },
  };
}
