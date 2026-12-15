import { ShopUpdatePayload } from '../../../../shops/models/shop-payload.model';
import { ShopSettingsUpdatePayload } from './shop-settings-api.model';

export type ShopSettingsSaveVariables = {
  shopId: string;
  settingsPayload: ShopSettingsUpdatePayload | null;
  logoPayload: ShopUpdatePayload | null;
};
