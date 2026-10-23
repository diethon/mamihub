import { BadRequestException } from '@nestjs/common';
import { ListingAccessory, ListingType, WarrantyStatus } from '../../generated/prisma/enums.js';
import type { CreateListingDto } from './listings.dto.js';

// Merged values are used so PATCH preserves omitted metadata and can explicitly clear it with null.
export function normalizeListingMetadata(values: Partial<Pick<CreateListingDto, 'brand' | 'model' | 'usageDuration' | 'hasDefects' | 'defectDescription' | 'accessories' | 'accessoriesOther' | 'warrantyStatus' | 'negotiable' | 'clothingSize' | 'material' | 'isSealed' | 'quantityLabel' | 'listingType'>> & { warrantyExpiresAt?: string | Date | null; expiresAt?: string | Date | null }) {
  const text = (value: string | null | undefined) => value?.trim() || null;
  const defectDescription = text(values.defectDescription);
  if (values.hasDefects === true && (!defectDescription || defectDescription.length < 3)) throw new BadRequestException('Describe the defects when hasDefects is true');
  const date = (value: string | Date | null | undefined) => value ? new Date(value) : null;
  return {
    brand: text(values.brand), model: text(values.model), usageDuration: values.usageDuration ?? null,
    hasDefects: values.hasDefects ?? null, defectDescription: values.hasDefects === true ? defectDescription : null,
    accessories: values.accessories ?? [],
    accessoriesOther: values.accessories?.includes(ListingAccessory.OTHER) ? text(values.accessoriesOther) : null,
    warrantyStatus: values.warrantyStatus ?? null,
    warrantyExpiresAt: values.warrantyStatus === WarrantyStatus.ACTIVE ? date(values.warrantyExpiresAt) : null,
    negotiable: values.listingType === ListingType.SALE && Boolean(values.negotiable),
    clothingSize: text(values.clothingSize), material: text(values.material),
    expiresAt: date(values.expiresAt), isSealed: values.isSealed ?? null, quantityLabel: text(values.quantityLabel),
  };
}
