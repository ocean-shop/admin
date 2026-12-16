import { ShopLogoState } from '../../models/shop-logo-state.type';

/** `logo` is the current form value; `isChanged` — it differs from the saved one. */
export const resolveShopLogoState = (logo: string, isChanged: boolean): ShopLogoState => {
  if (logo) {
    return isChanged ? 'picked' : 'saved';
  }

  return isChanged ? 'deleted' : 'default';
};
