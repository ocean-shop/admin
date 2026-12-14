import { ApiMock } from '../fixtures/api-mock';

export const E2E_SETTINGS_SHOP_ID = 'shop-ocean';

/** GET/PATCH /settings/shops/:shopId body; `logo` is the current logo (data URL / URL) or null. */
export const buildShopSettingsResponse = (overrides: object = {}): object => ({
  shopId: E2E_SETTINGS_SHOP_ID,
  useUkrposhta: false,
  usePhoneLogin: false,
  useAutomaticPayment: false,
  useOneClickPurchase: false,
  useCoupons: false,
  useAiReviewModeration: false,
  colorScheme: {},
  logo: null,
  updatedAt: '2026-11-18T07:00:00.000Z',
  ...overrides,
});

/** GET /settings/shops/:shopId. */
export const mockShopSettings = (api: ApiMock, overrides: object = {}): ApiMock =>
  api.get('/settings/shops/:shopId', { body: buildShopSettingsResponse(overrides) });

/** PATCH /settings/shops/:shopId: echoes the settings with the sent `logo` applied. */
export const mockShopSettingsUpdate = (api: ApiMock): ApiMock =>
  api.patch('/settings/shops/:shopId', ({ body }) => ({
    body: buildShopSettingsResponse(body as object),
  }));
