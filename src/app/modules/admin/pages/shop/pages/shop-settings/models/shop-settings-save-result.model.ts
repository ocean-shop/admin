import { ShopApiItem } from '../../../../shops/models/shop.model';
import { ShopSettingsApiResponse } from './shop-settings-api.model';

/** What a combined save actually sent: `null` for a part that was skipped. */
export type ShopSettingsSaveResult = {
  settings: ShopSettingsApiResponse | null;
  shop: ShopApiItem | null;
};
