import type { CSSProperties } from "react";

export interface CardAppearance {
  className?: string;
  style?: CSSProperties;
  favoriteClassName?: string;
  discountClassName?: string;
  sellerAvatarClassName?: string | null;
}
export const cardAppearance: Record<string, CardAppearance> = {
  "product-001": {
    className:
      "absolute top-3 right-3 w-9 h-9 rounded-full bg-surface-container-lowest/90 backdrop-blur-xs flex items-center justify-center text-primary-container hover:bg-primary-container hover:text-on-primary transition-colors shadow-xs",
    style: {
      fontVariationSettings: "'FILL' 1",
    },
  },
  "product-002": {
    className:
      "absolute top-3 right-3 w-9 h-9 rounded-full bg-surface-container-lowest/90 backdrop-blur-xs flex items-center justify-center text-secondary hover:text-primary-container transition-colors shadow-xs",
    style: {},
  },
  "product-003": {
    className:
      "absolute top-3 right-3 w-9 h-9 rounded-full bg-surface-container-lowest/90 backdrop-blur-xs flex items-center justify-center text-primary-container hover:bg-primary-container hover:text-on-primary transition-colors shadow-xs",
    style: {
      fontVariationSettings: "'FILL' 1",
    },
  },
  "product-004": {
    className:
      "absolute top-3 right-3 w-8 h-8 rounded-full bg-surface-container-lowest/80 backdrop-blur-xs flex items-center justify-center text-secondary hover:text-primary transition-colors",
    style: {},
  },
  "product-005": {
    className:
      "absolute top-3 right-3 w-8 h-8 rounded-full bg-surface-container-lowest/80 backdrop-blur-xs flex items-center justify-center text-primary-container hover:text-primary transition-colors",
    style: {
      fontVariationSettings: "'FILL' 1",
    },
  },
  "product-006": {
    className:
      "absolute top-3 right-3 w-8 h-8 rounded-full bg-surface-container-lowest/80 backdrop-blur-xs flex items-center justify-center text-secondary hover:text-primary transition-colors",
    style: {},
  },
  "product-007": {
    className:
      "absolute top-3 right-3 w-8 h-8 rounded-full bg-surface-container-lowest/80 backdrop-blur-xs flex items-center justify-center text-secondary hover:text-primary transition-colors",
    style: {},
  },
  "product-008": {
    favoriteClassName:
      "absolute top-3 right-3 w-8 h-8 rounded-full bg-surface-container-lowest/90 text-primary hover:bg-surface-container-lowest flex items-center justify-center shadow-xs transition-transform active:scale-90",
    discountClassName:
      "font-label-sm text-label-sm text-secondary bg-surface-container px-2 py-0.5 rounded",
    sellerAvatarClassName: null,
  },
  "product-009": {
    favoriteClassName:
      "absolute top-3 right-3 w-8 h-8 rounded-full bg-surface-container-lowest/90 text-on-surface-variant hover:text-primary flex items-center justify-center shadow-xs transition-transform active:scale-90",
    discountClassName:
      "font-label-sm text-label-sm text-primary bg-secondary-container px-2 py-0.5 rounded font-semibold",
    sellerAvatarClassName:
      "w-6 h-6 rounded-full bg-primary-fixed flex items-center justify-center text-primary font-bold text-label-sm",
  },
  "product-010": {
    favoriteClassName:
      "absolute top-3 right-3 w-8 h-8 rounded-full bg-surface-container-lowest/90 text-on-surface-variant hover:text-primary flex items-center justify-center shadow-xs transition-transform active:scale-90",
    discountClassName:
      "font-label-sm text-label-sm text-secondary bg-surface-container px-2 py-0.5 rounded",
    sellerAvatarClassName:
      "w-6 h-6 rounded-full bg-tertiary-fixed flex items-center justify-center text-tertiary font-bold text-label-sm",
  },
  "product-011": {
    favoriteClassName:
      "absolute top-3 right-3 w-8 h-8 rounded-full bg-surface-container-lowest/90 text-on-surface-variant hover:text-primary flex items-center justify-center shadow-xs transition-transform active:scale-90",
    discountClassName:
      "font-label-sm text-label-sm text-secondary bg-surface-container px-2 py-0.5 rounded",
    sellerAvatarClassName:
      "w-6 h-6 rounded-full bg-secondary-fixed flex items-center justify-center text-primary font-bold text-label-sm",
  },
  "product-012": {
    favoriteClassName:
      "absolute top-3 right-3 w-8 h-8 rounded-full bg-surface-container-lowest/90 text-on-surface-variant hover:text-primary flex items-center justify-center shadow-xs transition-transform active:scale-90",
    discountClassName:
      "font-label-sm text-label-sm text-secondary bg-surface-container px-2 py-0.5 rounded",
    sellerAvatarClassName:
      "w-6 h-6 rounded-full bg-primary-fixed-dim flex items-center justify-center text-primary font-bold text-label-sm",
  },
  "product-013": {
    favoriteClassName:
      "absolute top-3 right-3 w-8 h-8 rounded-full bg-surface-container-lowest/90 text-on-surface-variant hover:text-primary flex items-center justify-center shadow-xs transition-transform active:scale-90",
    discountClassName:
      "font-label-sm text-label-sm text-primary bg-secondary-container px-2 py-0.5 rounded font-semibold",
    sellerAvatarClassName:
      "w-6 h-6 rounded-full bg-surface-container-highest flex items-center justify-center text-on-surface font-bold text-label-sm",
  },
  "product-014": {},
  "product-015": {},
  "product-016": {},
  "product-017": {},
  "product-018": {},
  "product-019": {},
  "product-020": {},
  "product-021": {},
  "product-022": {},
  "product-023": {},
  "product-024": {},
  "product-025": {},
  "product-026": {},
  "product-027": {},
  "product-028": {},
  "product-029": {},
};
