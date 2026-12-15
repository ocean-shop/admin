import { Page } from '@playwright/test';
import { ApiMock } from '../fixtures/api-mock';
import { E2E_LOGO_PNG_BASE64 } from './shops.mock';

export const E2E_SETTINGS_SHOP_ID = 'shop-ocean';

/** Host of saved logos (the backend returns CDN URLs). Served locally by `mockLogoCdn`. */
export const E2E_LOGO_CDN_ORIGIN = 'https://cdn.test';

/** GET/PATCH /settings/shops/:shopId body; `logoUrl` is the saved logo URL or null. */
export const buildShopSettingsResponse = (overrides: object = {}): object => ({
  shopId: E2E_SETTINGS_SHOP_ID,
  useUkrposhta: false,
  usePhoneLogin: false,
  useAutomaticPayment: false,
  useOneClickPurchase: false,
  useCoupons: false,
  useAiReviewModeration: false,
  colorScheme: {},
  logoUrl: null,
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
      // Like the backend: the logo is sent as `logo` and returned as `logoUrl`.
      const { logo, ...rest } = body as { logo?: string | null };
      settings = { ...settings, ...rest, ...(logo === undefined ? {} : { logoUrl: logo }) };
      return { body: settings };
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
