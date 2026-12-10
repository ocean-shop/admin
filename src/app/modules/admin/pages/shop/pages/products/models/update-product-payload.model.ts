import { ProductStatus } from './product-status.enum';
import { ProductType } from './product-type.enum';

export type UpdateProductPayload = {
  type?: ProductType;
  name?: string;
  description?: string;
  status?: ProductStatus;
  available?: boolean;
  isPopular?: boolean;
  isMainBanner?: boolean;
  /** Switching it on starts an AI landing generation on the API. */
  useAiLanding?: boolean;
  sku?: string;
  price?: number;
  oldPrice?: number;
  slug?: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  canonicalUrl?: string | null;
  noIndex?: boolean;
};

export type UpdateProductVariables = {
  productId: string;
  payload: UpdateProductPayload;
};
