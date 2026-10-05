export interface ListingDraft {
  productId: string;
  ageRangeMonths: { min: number; max: number };
  cityId: string;
  districtId: string;
  allowInspection: boolean;
  allowCod: boolean;
}

export interface LocationOption {
  id: string;
  name: string;
  parentId?: string;
}

export interface CategoryOption {
  categoryId: string;
  label: string;
}
