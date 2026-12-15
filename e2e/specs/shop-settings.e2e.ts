import { Page } from '@playwright/test';
import {
  SHOP_FEATURE_OPTIONS,
  SHOP_SETTINGS_STATUS_VIEWS,
  SHOP_SETTINGS_TEXTS,
} from '../../src/app/modules/admin/pages/shop/pages/shop-settings/constants/shop-settings.constants';
import { expect, test } from '../fixtures/test';
import {
  E2E_LOGO_CDN_ORIGIN,
  E2E_SAVED_LOGO_URL,
  E2E_SETTINGS_SHOP_ID,
  mockLogoCdn,
  mockShopSettings,
  mockShopSettingsWithLogo,
} from '../mocks/shop-settings.mock';
import { E2E_LOGO_DATA_URL, E2E_LOGO_PNG_BASE64 } from '../mocks/shops.mock';

const SETTINGS_URL = `/admin/shop/${E2E_SETTINGS_SHOP_ID}/settings`;
const SAVED_LOGO = `${E2E_LOGO_CDN_ORIGIN}/ocean-logo.png`;
const PHONE_LOGIN_TITLE =
  SHOP_FEATURE_OPTIONS.find(({ key }) => key === 'usePhoneLogin')?.title ?? '';

const pngFile = {
  name: 'logo.png',
  mimeType: 'image/png',
  buffer: Buffer.from(E2E_LOGO_PNG_BASE64, 'base64'),
};
const textFile = { name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') };

const pickLogo = async (page: Page, file: typeof pngFile): Promise<void> => {
  const chooserPromise = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.LOGO_PICK_LABEL }).click();
  const chooser = await chooserPromise;
  await chooser.setFiles(file);
};

test.describe('Shop settings (logo)', () => {
  test.beforeEach(async ({ page }) => {
    await mockLogoCdn(page);
  });

  test('shows an empty hint when the shop has no logo', async ({ page, api, capture }) => {
    mockShopSettingsWithLogo(api, { logo: null });
    await page.goto(SETTINGS_URL);

    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_TITLE, { exact: true })).toBeVisible();
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_EMPTY_MESSAGE)).toBeVisible();
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_HINT)).toBeVisible();
    await expect(page.getByRole('img', { name: SHOP_SETTINGS_TEXTS.LOGO_PREVIEW_ALT })).toHaveCount(
      0,
    );
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();
    await capture('logo-empty');
  });

  test('shows the current logo of the shop', async ({ page, api, capture }) => {
    mockShopSettingsWithLogo(api, { logo: SAVED_LOGO });
    await page.goto(SETTINGS_URL);

    const preview = page.getByRole('img', { name: SHOP_SETTINGS_TEXTS.LOGO_PREVIEW_ALT });
    await expect(preview).toBeVisible();
    await expect(preview).toHaveAttribute('src', SAVED_LOGO);
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_EMPTY_MESSAGE)).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.LOGO_REMOVE_LABEL }),
    ).toHaveCount(0);
    await capture('logo-current');
  });

  test('a picked logo is saved through the shop, not the settings', async ({
    page,
    api,
    capture,
  }) => {
    mockShopSettingsWithLogo(api, { logo: null });
    await page.goto(SETTINGS_URL);
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_EMPTY_MESSAGE)).toBeVisible();

    await pickLogo(page, pngFile);

    const preview = page.getByRole('img', { name: SHOP_SETTINGS_TEXTS.LOGO_PREVIEW_ALT });
    await expect(preview).toHaveAttribute('src', E2E_LOGO_DATA_URL);
    await expect(
      page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.LOGO_REMOVE_LABEL }),
    ).toBeVisible();
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.dirty.message)).toBeVisible();
    const save = page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.SAVE_LABEL });
    await expect(save).toBeEnabled();
    await capture('logo-picked');

    await save.click();

    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();
    await expect(preview).toHaveAttribute('src', E2E_SAVED_LOGO_URL);
    await expect(
      page.getByRole('status').filter({ hasText: SHOP_SETTINGS_TEXTS.SAVE_SUCCESS_TITLE }),
    ).toHaveCount(1);

    const shopCalls = api.callsTo(`/catalog/shops/${E2E_SETTINGS_SHOP_ID}`, 'PATCH');
    expect(shopCalls).toHaveLength(1);
    expect(shopCalls[0].body).toEqual({ logo: E2E_LOGO_DATA_URL });
    expect(api.callsTo(`/settings/shops/${E2E_SETTINGS_SHOP_ID}`, 'PATCH')).toHaveLength(0);
    await capture('logo-saved');
  });

  test('the saved logo survives a reload', async ({ page, api, capture }) => {
    mockShopSettingsWithLogo(api, { logo: null });
    await page.goto(SETTINGS_URL);
    await pickLogo(page, pngFile);
    await page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.SAVE_LABEL }).click();
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();

    await page.reload();

    const preview = page.getByRole('img', { name: SHOP_SETTINGS_TEXTS.LOGO_PREVIEW_ALT });
    await expect(preview).toHaveAttribute('src', E2E_SAVED_LOGO_URL);
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();
    await capture('logo-after-reload');
  });

  test('a logo and a feature change are both saved with one toast', async ({
    page,
    api,
    capture,
  }) => {
    mockShopSettingsWithLogo(api, { logo: null });
    await page.goto(SETTINGS_URL);
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_EMPTY_MESSAGE)).toBeVisible();

    await pickLogo(page, pngFile);
    await page.getByRole('switch', { name: PHONE_LOGIN_TITLE }).click();
    await page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.SAVE_LABEL }).click();

    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();
    await expect(
      page.getByRole('img', { name: SHOP_SETTINGS_TEXTS.LOGO_PREVIEW_ALT }),
    ).toHaveAttribute('src', E2E_SAVED_LOGO_URL);
    await expect(
      page.getByRole('status').filter({ hasText: SHOP_SETTINGS_TEXTS.SAVE_SUCCESS_TITLE }),
    ).toHaveCount(1);

    const settingsCalls = api.callsTo(`/settings/shops/${E2E_SETTINGS_SHOP_ID}`, 'PATCH');
    expect(settingsCalls).toHaveLength(1);
    expect(settingsCalls[0].body).toEqual({ usePhoneLogin: true });
    const shopCalls = api.callsTo(`/catalog/shops/${E2E_SETTINGS_SHOP_ID}`, 'PATCH');
    expect(shopCalls).toHaveLength(1);
    expect(shopCalls[0].body).toEqual({ logo: E2E_LOGO_DATA_URL });
    await capture('logo-and-feature-saved');
  });

  test('a feature-only change does not touch the shop', async ({ page, api }) => {
    mockShopSettingsWithLogo(api, { logo: SAVED_LOGO });
    await page.goto(SETTINGS_URL);
    await expect(
      page.getByRole('img', { name: SHOP_SETTINGS_TEXTS.LOGO_PREVIEW_ALT }),
    ).toHaveAttribute('src', SAVED_LOGO);

    await page.getByRole('switch', { name: PHONE_LOGIN_TITLE }).click();
    await page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.SAVE_LABEL }).click();

    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();
    const settingsCalls = api.callsTo(`/settings/shops/${E2E_SETTINGS_SHOP_ID}`, 'PATCH');
    expect(settingsCalls).toHaveLength(1);
    expect(settingsCalls[0].body).toEqual({ usePhoneLogin: true });
    expect(api.callsTo(`/catalog/shops/${E2E_SETTINGS_SHOP_ID}`, 'PATCH')).toHaveLength(0);
  });

  test('the remove button drops the picked logo', async ({ page, api }) => {
    mockShopSettingsWithLogo(api, { logo: SAVED_LOGO });
    await page.goto(SETTINGS_URL);
    await pickLogo(page, pngFile);
    const preview = page.getByRole('img', { name: SHOP_SETTINGS_TEXTS.LOGO_PREVIEW_ALT });
    await expect(preview).toHaveAttribute('src', E2E_LOGO_DATA_URL);

    await page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.LOGO_REMOVE_LABEL }).click();

    await expect(preview).toHaveAttribute('src', SAVED_LOGO);
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();
    expect(api.callsTo(`/settings/shops/${E2E_SETTINGS_SHOP_ID}`, 'PATCH')).toHaveLength(0);
    expect(api.callsTo(`/catalog/shops/${E2E_SETTINGS_SHOP_ID}`, 'PATCH')).toHaveLength(0);
  });

  test('discarding the changes drops the picked logo', async ({ page, api }) => {
    mockShopSettingsWithLogo(api, { logo: null });
    await page.goto(SETTINGS_URL);
    await pickLogo(page, pngFile);
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.dirty.message)).toBeVisible();

    await page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.DISCARD_LABEL }).click();

    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_EMPTY_MESSAGE)).toBeVisible();
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();
  });

  test('a non-image file is ignored', async ({ page, api, capture }) => {
    mockShopSettingsWithLogo(api, { logo: null });
    await page.goto(SETTINGS_URL);
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_EMPTY_MESSAGE)).toBeVisible();

    await pickLogo(page, textFile);

    await expect(page.getByRole('img', { name: SHOP_SETTINGS_TEXTS.LOGO_PREVIEW_ALT })).toHaveCount(
      0,
    );
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_EMPTY_MESSAGE)).toBeVisible();
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();
    await expect(page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.SAVE_LABEL })).toBeDisabled();
    await capture('logo-invalid-file-ignored');
  });
});

test.describe('Shop settings (session)', () => {
  test('an expired token whose retry fails keeps the admin on the page', async ({
    page,
    api,
    capture,
    allowConsoleErrors,
  }) => {
    allowConsoleErrors(/status of 401/, /status of 500/);
    mockShopSettings(api);
    api.get('/catalog/shops', { body: [] });
    let settingsCalls = 0;
    api.get('/settings/shops/:shopId', () => {
      settingsCalls += 1;
      return settingsCalls === 1
        ? { status: 401, body: { message: 'Unauthorized' } }
        : { status: 500, body: { message: 'Server error' } };
    });

    await page.goto(SETTINGS_URL);

    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOAD_ERROR_MESSAGE)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${SETTINGS_URL}$`));
    expect(api.callsTo('/user/auth/refresh', 'POST').length).toBeGreaterThan(0);
    await capture('settings-retry-failed-stays-signed-in');
  });
});
