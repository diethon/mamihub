import type { Category } from '../../types';
import type { ListingValues } from './listingSchema';
import type { ListingMetadata } from '../../types/listingMetadata';

// A small presentation map keyed by existing category slugs, not a dynamic attributes engine.
export function listingCategoryFields(category?: Pick<Category, 'slug'>) {
  const slug = category?.slug;
  return {
    clothing: slug === 'quan-ao-be', nutrition: slug === 'sua-va-dinh-duong',
    accessories: ['xe-day', 'ghe-an', 'do-choi', 'thiet-bi-cho-be', 'do-dung-me', 'cham-soc-suc-khoe'].includes(slug ?? ''),
    warranty: ['xe-day', 'thiet-bi-cho-be', 'do-dung-me', 'cham-soc-suc-khoe'].includes(slug ?? ''),
  };
}
export function listingMetadataInput(values: ListingValues, category?: Category): ListingMetadata {
  const fields = listingCategoryFields(category);
  return {
    brand: values.brand, model: values.model, usageDuration: values.usageDuration,
    hasDefects: values.hasDefects, defectDescription: values.defectDescription, negotiable: values.negotiable,
    accessories: fields.accessories ? values.accessories : [], accessoriesOther: fields.accessories ? values.accessoriesOther : null,
    warrantyStatus: fields.warranty ? values.warrantyStatus : null, warrantyExpiresAt: fields.warranty ? values.warrantyExpiresAt : null,
    clothingSize: fields.clothing ? values.clothingSize : null, material: fields.clothing ? values.material : null,
    expiresAt: fields.nutrition ? values.expiresAt : null, isSealed: fields.nutrition ? values.isSealed : null, quantityLabel: fields.nutrition ? values.quantityLabel : null,
  };
}
