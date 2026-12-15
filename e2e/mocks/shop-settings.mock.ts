import { Page } from '@playwright/test';
import { ApiMock } from '../fixtures/api-mock';
import { E2E_LOGO_PNG_BASE64 } from './shops.mock';

export const E2E_SETTINGS_SHOP_ID = 'shop-ocean';

/** Host of saved logos (the backend returns CDN URLs). Served locally by `mockLogoCdn`. */
export const E2E_LOGO_CDN_ORIGIN = 'https://cdn.test';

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

/**
 * GET + PATCH /settings/shops/:shopId backed by one in-memory record, like the real backend:
 * PATCH applies the sent fields and echoes the result, so the refetch after a save sees them.
 */
export const mockShopSettings = (api: ApiMock, overrides: object = {}): ApiMock => {
  let settings = buildShopSettingsResponse(overrides);
  return api
    .get('/settings/shops/:shopId', () => ({ body: settings }))
    .patch('/settings/shops/:shopId', ({ body }) => {
      settings = { ...settings, ...(body as object) };
      return { body: settings };
    });
};

/** Logo URL the mocked `PATCH /catalog/shops/:id` stores for a picked data URL. */
export const E2E_SAVED_LOGO_URL = `${E2E_LOGO_CDN_ORIGIN}/saved-logo.png`;

export type ShopSettingsWithLogoOptions = {
  /** Logo stored on the shop (`GET /catalog/shops`); null/omitted means no logo. */
  logo?: string | null;
  /** Fields of the settings record (`GET /settings/shops/:shopId`). */
  settings?: object;
};

/**
 * Settings mocks plus the shop the logo lives on. GET /catalog/shops and
 * PATCH /catalog/shops/:id share one in-memory shop, so a reload sees the saved logo.
 * A picked data URL is stored as `E2E_SAVED_LOGO_URL`, like the backend does with a CDN.
 */
export const mockShopSettingsWithLogo = (
  api: ApiMock,
  { logo = null, settings = {} }: ShopSettingsWithLogoOptions = {},
): ApiMock => {
  let shop = {
    id: E2E_SETTINGS_SHOP_ID,
    name: 'Ocean Breeze',
    description: 'Основний магазин',
    url: 'https://ocean.test',
    logo,
    createdAt: '2026-01-01T10:00:00Z',
  };
  const otherShop = {
    id: 'shop-coral',
    name: 'Coral Market',
    description: 'Другий магазин',
    url: 'https://coral.test',
    logo: null,
    createdAt: '2026-02-01T10:00:00Z',
  };

  mockShopSettings(api, settings);
  return api
    .get('/catalog/shops', () => ({
      body: { items: [otherShop, shop], total: 2, page: 1, limit: 100, totalPages: 1 },
    }))
    .patch('/catalog/shops/:shopId', ({ body }) => {
      const sent = body as { logo?: string };
      shop = { ...shop, ...(sent.logo ? { logo: E2E_SAVED_LOGO_URL } : {}) };
      return { body: shop };
    });
};

/** Answers every image request to `E2E_LOGO_CDN_ORIGIN` with a 1x1 PNG. */
export const mockLogoCdn = (page: Page): Promise<void> =>
  page.route(`${E2E_LOGO_CDN_ORIGIN}/**`, (route) =>
    route.fulfill({
      contentType: 'image/png',
      body: Buffer.from(E2E_LOGO_PNG_BASE64, 'base64'),
    }),
  );
