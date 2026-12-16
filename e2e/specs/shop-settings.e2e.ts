import { Page } from '@playwright/test';
import {
  SHOP_SETTINGS_STATUS_VIEWS,
  SHOP_SETTINGS_TEXTS,
} from '../../src/app/modules/admin/pages/shop/pages/shop-settings/constants/shop-settings.constants';
import { expect, test } from '../fixtures/test';
import {
  E2E_LOGO_CDN_ORIGIN,
  E2E_SETTINGS_SHOP_ID,
  mockLogoCdn,
  mockShopSettings,
} from '../mocks/shop-settings.mock';
import { E2E_LOGO_DATA_URL, E2E_LOGO_PNG_BASE64 } from '../mocks/shops.mock';

const SETTINGS_URL = `/admin/shop/${E2E_SETTINGS_SHOP_ID}/settings`;
const SETTINGS_API = `/settings/shops/${E2E_SETTINGS_SHOP_ID}`;
const SAVED_LOGO = `${E2E_LOGO_CDN_ORIGIN}/ocean-logo.png`;

const pngFile = {
  name: 'logo.png',
  mimeType: 'image/png',
  buffer: Buffer.from(E2E_LOGO_PNG_BASE64, 'base64'),
};
const textFile = { name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') };

/** "Завантажити" without a logo, "Замінити" with one. */
const uploadButton = (page: Page) =>
  page.getByRole('button', {
    name: new RegExp(
      `^(${SHOP_SETTINGS_TEXTS.LOGO_UPLOAD_LABEL}|${SHOP_SETTINGS_TEXTS.LOGO_REPLACE_LABEL})$`,
    ),
  });
const deleteButton = (page: Page) =>
  page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.LOGO_DELETE_LABEL, exact: true });
const restoreButton = (page: Page) =>
  page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.LOGO_RESTORE_LABEL });
const logoPreview = (page: Page) =>
  page.getByRole('img', { name: SHOP_SETTINGS_TEXTS.LOGO_PREVIEW_ALT });

const pickLogo = async (page: Page, file: typeof pngFile): Promise<void> => {
  const chooserPromise = page.waitForEvent('filechooser');
  await uploadButton(page).click();
  const chooser = await chooserPromise;
  await chooser.setFiles(file);
};

test.describe('Shop settings (logo)', () => {
  test.beforeEach(async ({ page }) => {
    await mockLogoCdn(page);
  });

  test('shows the default state when the shop has no logo', async ({ page, api, capture }) => {
    mockShopSettings(api, { logoUrl: null });
    await page.goto(SETTINGS_URL);

    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_TITLE, { exact: true })).toBeVisible();
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_STATE_DEFAULT)).toBeVisible();
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_HINT)).toBeVisible();
    await expect(
      page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.LOGO_UPLOAD_LABEL }),
    ).toBeVisible();
    await expect(logoPreview(page)).toHaveCount(0);
    await expect(deleteButton(page)).toHaveCount(0);
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();
    await capture('logo-empty');
  });

  test('shows the current logo of the shop', async ({ page, api, capture }) => {
    mockShopSettings(api, { logoUrl: SAVED_LOGO });
    await page.goto(SETTINGS_URL);

    await expect(logoPreview(page)).toBeVisible();
    await expect(logoPreview(page)).toHaveAttribute('src', SAVED_LOGO);
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_STATE_SAVED)).toBeVisible();
    await expect(
      page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.LOGO_REPLACE_LABEL }),
    ).toBeVisible();
    await expect(deleteButton(page)).toBeVisible();
    await expect(restoreButton(page)).toHaveCount(0);
    await capture('logo-current');
  });

  test('a picked logo makes the page dirty and is sent on save', async ({ page, api, capture }) => {
    mockShopSettings(api, { logoUrl: null });
    await page.goto(SETTINGS_URL);
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_STATE_DEFAULT)).toBeVisible();

    await pickLogo(page, pngFile);

    await expect(logoPreview(page)).toHaveAttribute('src', E2E_LOGO_DATA_URL);
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_STATE_PICKED)).toBeVisible();
    await expect(restoreButton(page)).toBeVisible();
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.dirty.message)).toBeVisible();
    const save = page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.SAVE_LABEL });
    await expect(save).toBeEnabled();
    await capture('logo-picked');

    await save.click();

    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();
    const calls = api.callsTo(SETTINGS_API, 'PATCH');
    expect(calls).toHaveLength(1);
    expect(calls[0].body).toEqual({ logo: E2E_LOGO_DATA_URL });
    await expect(logoPreview(page)).toHaveAttribute('src', E2E_LOGO_DATA_URL);
  });

  test('the restore button drops the picked logo', async ({ page, api }) => {
    mockShopSettings(api, { logoUrl: SAVED_LOGO });
    await page.goto(SETTINGS_URL);
    await pickLogo(page, pngFile);
    await expect(logoPreview(page)).toHaveAttribute('src', E2E_LOGO_DATA_URL);

    await restoreButton(page).click();

    await expect(logoPreview(page)).toHaveAttribute('src', SAVED_LOGO);
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();
    expect(api.callsTo(SETTINGS_API, 'PATCH')).toHaveLength(0);
  });

  test('deleting the logo sends null and falls back to the default', async ({
    page,
    api,
    capture,
  }) => {
    mockShopSettings(api, { logoUrl: SAVED_LOGO });
    await page.goto(SETTINGS_URL);
    await expect(logoPreview(page)).toBeVisible();

    await deleteButton(page).click();

    await expect(logoPreview(page)).toHaveCount(0);
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_STATE_DELETED)).toBeVisible();
    await expect(restoreButton(page)).toBeVisible();
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.dirty.message)).toBeVisible();
    await capture('logo-deleted');

    await page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.SAVE_LABEL }).click();

    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();
    const calls = api.callsTo(SETTINGS_API, 'PATCH');
    expect(calls).toHaveLength(1);
    expect(calls[0].body).toEqual({ logo: null });
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_STATE_DEFAULT)).toBeVisible();
    await expect(deleteButton(page)).toHaveCount(0);
  });

  test('the restore button brings back a deleted logo', async ({ page, api }) => {
    mockShopSettings(api, { logoUrl: SAVED_LOGO });
    await page.goto(SETTINGS_URL);
    await deleteButton(page).click();
    await expect(logoPreview(page)).toHaveCount(0);

    await restoreButton(page).click();

    await expect(logoPreview(page)).toHaveAttribute('src', SAVED_LOGO);
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();
  });

  test('discarding the changes drops the picked logo', async ({ page, api }) => {
    mockShopSettings(api, { logoUrl: null });
    await page.goto(SETTINGS_URL);
    await pickLogo(page, pngFile);
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.dirty.message)).toBeVisible();

    await page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.DISCARD_LABEL }).click();

    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_STATE_DEFAULT)).toBeVisible();
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();
  });

  test('a non-image file is ignored', async ({ page, api, capture }) => {
    mockShopSettings(api, { logoUrl: null });
    await page.goto(SETTINGS_URL);
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_STATE_DEFAULT)).toBeVisible();

    await pickLogo(page, textFile);

    await expect(logoPreview(page)).toHaveCount(0);
    await expect(page.getByText(SHOP_SETTINGS_TEXTS.LOGO_STATE_DEFAULT)).toBeVisible();
    await expect(page.getByText(SHOP_SETTINGS_STATUS_VIEWS.clean.message)).toBeVisible();
    await expect(page.getByRole('button', { name: SHOP_SETTINGS_TEXTS.SAVE_LABEL })).toBeDisabled();
    await capture('logo-invalid-file-ignored');
  });
});
