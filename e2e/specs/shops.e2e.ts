import { ENTITY_CARD_TEXTS } from '../../src/ui/entity-card/constants/entity-card.constants';
import { SHOPS_TEXTS } from '../../src/app/modules/admin/pages/shops/constants/shops.constants';
import { MODAL_TEXTS } from '../../src/ui/modal/constants/modal.constants';
import { expect, test } from '../fixtures/test';
import { SUPER_ADMIN } from '../mocks/auth.mock';
import {
  E2E_LOGO_DATA_URL,
  E2E_LOGO_PNG_BASE64,
  E2E_MANAGED_SHOPS,
  mockAdminProfile,
  mockShopsList,
} from '../mocks/shops.mock';

const [OCEAN, CORAL] = E2E_MANAGED_SHOPS;

const pngFile = (name = 'logo.png') => ({
  name,
  mimeType: 'image/png',
  buffer: Buffer.from(E2E_LOGO_PNG_BASE64, 'base64'),
});

const textFile = { name: 'note.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') };

test.describe('Shops (logo)', () => {
  test.beforeEach(({ api }) => {
    mockAdminProfile(api, SUPER_ADMIN);
    mockShopsList(api);
    api.post('/catalog/shops', { body: { id: 'shop-new' } });
    api.patch('/catalog/shops/:id', { body: { id: 'shop-ocean' } });
  });

  test('list shows a logo on the card that has one only', async ({ page, capture }) => {
    await page.goto('/admin/shops');

    const oceanCard = page.locator('article', {
      has: page.getByRole('link', { name: OCEAN.name }),
    });
    const coralCard = page.locator('article', {
      has: page.getByRole('link', { name: CORAL.name }),
    });
    await expect(oceanCard.getByRole('img', { name: OCEAN.name })).toBeVisible();
    await expect(coralCard).toBeVisible();
    await expect(coralCard.getByRole('img')).toHaveCount(0);
    await capture('list-with-and-without-logo');
  });

  test('create modal shows an empty logo field', async ({ page, capture }) => {
    await page.goto('/admin/shops');
    await page.getByRole('button', { name: SHOPS_TEXTS.CREATE_LABEL }).click();

    const dialog = page.getByRole('dialog', { name: SHOPS_TEXTS.MODAL_CREATE_TITLE });
    await expect(dialog.getByLabel(SHOPS_TEXTS.LOGO_LABEL)).toBeVisible();
    await expect(dialog.getByText(SHOPS_TEXTS.LOGO_HINT)).toBeVisible();
    await expect(dialog.getByRole('img', { name: SHOPS_TEXTS.LOGO_PREVIEW_ALT })).toHaveCount(0);
    await capture('create-modal-default');
  });

  test('create with a picked logo sends the data URL', async ({ page, api, capture }) => {
    await page.goto('/admin/shops');
    await page.getByRole('button', { name: SHOPS_TEXTS.CREATE_LABEL }).click();
    const dialog = page.getByRole('dialog', { name: SHOPS_TEXTS.MODAL_CREATE_TITLE });

    await dialog.getByLabel(SHOPS_TEXTS.NAME_LABEL).fill('New Shop');
    await dialog.getByLabel(SHOPS_TEXTS.LOGO_LABEL).setInputFiles(pngFile());

    await expect(dialog.getByRole('img', { name: SHOPS_TEXTS.LOGO_PREVIEW_ALT })).toBeVisible();
    await expect(dialog.getByRole('button', { name: SHOPS_TEXTS.LOGO_REMOVE_LABEL })).toBeVisible();
    await capture('create-modal-logo-selected');

    await dialog.getByRole('button', { name: SHOPS_TEXTS.MODAL_CREATE_CONFIRM_LABEL }).click();

    await expect(dialog).toBeHidden();
    const calls = api.callsTo('/catalog/shops', 'POST');
    expect(calls).toHaveLength(1);
    expect(calls[0].body).toEqual({ name: 'New Shop', logo: E2E_LOGO_DATA_URL });
    expect((calls[0].body as { logo: string }).logo.startsWith('data:image/png;base64,')).toBe(
      true,
    );
  });

  test('create without a logo sends no logo key', async ({ page, api }) => {
    await page.goto('/admin/shops');
    await page.getByRole('button', { name: SHOPS_TEXTS.CREATE_LABEL }).click();
    const dialog = page.getByRole('dialog', { name: SHOPS_TEXTS.MODAL_CREATE_TITLE });

    await dialog.getByLabel(SHOPS_TEXTS.NAME_LABEL).fill('New Shop');
    await dialog.getByRole('button', { name: SHOPS_TEXTS.MODAL_CREATE_CONFIRM_LABEL }).click();

    await expect(dialog).toBeHidden();
    expect(api.callsTo('/catalog/shops', 'POST').map((call) => call.body)).toEqual([
      { name: 'New Shop' },
    ]);
  });

  test('a non-image file is ignored', async ({ page, capture }) => {
    await page.goto('/admin/shops');
    await page.getByRole('button', { name: SHOPS_TEXTS.CREATE_LABEL }).click();
    const dialog = page.getByRole('dialog', { name: SHOPS_TEXTS.MODAL_CREATE_TITLE });

    await dialog.getByLabel(SHOPS_TEXTS.LOGO_LABEL).setInputFiles(textFile);

    await expect(dialog.getByRole('img', { name: SHOPS_TEXTS.LOGO_PREVIEW_ALT })).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: SHOPS_TEXTS.LOGO_REMOVE_LABEL })).toHaveCount(
      0,
    );
    await capture('create-modal-invalid-file-ignored');
  });

  test('the remove button clears the picked logo', async ({ page }) => {
    await page.goto('/admin/shops');
    await page.getByRole('button', { name: SHOPS_TEXTS.CREATE_LABEL }).click();
    const dialog = page.getByRole('dialog', { name: SHOPS_TEXTS.MODAL_CREATE_TITLE });

    await dialog.getByLabel(SHOPS_TEXTS.LOGO_LABEL).setInputFiles(pngFile());
    await expect(dialog.getByRole('img', { name: SHOPS_TEXTS.LOGO_PREVIEW_ALT })).toBeVisible();

    await dialog.getByRole('button', { name: SHOPS_TEXTS.LOGO_REMOVE_LABEL }).click();

    await expect(dialog.getByRole('img', { name: SHOPS_TEXTS.LOGO_PREVIEW_ALT })).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: SHOPS_TEXTS.LOGO_REMOVE_LABEL })).toHaveCount(
      0,
    );
  });

  test('update modal previews the current logo and sends no logo unless changed', async ({
    page,
    api,
    capture,
  }) => {
    await page.goto('/admin/shops');
    const oceanCard = page.locator('article', {
      has: page.getByRole('link', { name: OCEAN.name }),
    });
    await oceanCard.getByRole('button', { name: ENTITY_CARD_TEXTS.EDIT_LABEL }).click();
    const dialog = page.getByRole('dialog', { name: SHOPS_TEXTS.MODAL_UPDATE_TITLE });

    const preview = dialog.getByRole('img', { name: SHOPS_TEXTS.LOGO_PREVIEW_ALT });
    await expect(preview).toBeVisible();
    await expect(preview).toHaveAttribute('src', OCEAN.logo);
    await expect(dialog.getByRole('button', { name: SHOPS_TEXTS.LOGO_REMOVE_LABEL })).toHaveCount(
      0,
    );
    await capture('update-modal-existing-logo');

    await dialog.getByRole('button', { name: SHOPS_TEXTS.MODAL_UPDATE_CONFIRM_LABEL }).click();

    await expect(dialog).toBeHidden();
    const calls = api.callsTo('/catalog/shops/shop-ocean', 'PATCH');
    expect(calls).toHaveLength(1);
    expect(calls[0].body).not.toHaveProperty('logo');
  });

  test('update with a new file sends the new logo', async ({ page, api }) => {
    await page.goto('/admin/shops');
    const oceanCard = page.locator('article', {
      has: page.getByRole('link', { name: OCEAN.name }),
    });
    await oceanCard.getByRole('button', { name: ENTITY_CARD_TEXTS.EDIT_LABEL }).click();
    const dialog = page.getByRole('dialog', { name: SHOPS_TEXTS.MODAL_UPDATE_TITLE });

    await dialog.getByLabel(SHOPS_TEXTS.LOGO_LABEL).setInputFiles(pngFile('new.png'));
    await expect(dialog.getByRole('button', { name: SHOPS_TEXTS.LOGO_REMOVE_LABEL })).toBeVisible();
    await dialog.getByRole('button', { name: SHOPS_TEXTS.MODAL_UPDATE_CONFIRM_LABEL }).click();

    await expect(dialog).toBeHidden();
    const calls = api.callsTo('/catalog/shops/shop-ocean', 'PATCH');
    expect(calls).toHaveLength(1);
    expect((calls[0].body as { logo: string }).logo).toBe(E2E_LOGO_DATA_URL);
  });

  test('reopening the create modal resets the picked logo', async ({ page }) => {
    await page.goto('/admin/shops');
    await page.getByRole('button', { name: SHOPS_TEXTS.CREATE_LABEL }).click();
    const dialog = page.getByRole('dialog', { name: SHOPS_TEXTS.MODAL_CREATE_TITLE });
    await dialog.getByLabel(SHOPS_TEXTS.LOGO_LABEL).setInputFiles(pngFile());
    await expect(dialog.getByRole('img', { name: SHOPS_TEXTS.LOGO_PREVIEW_ALT })).toBeVisible();

    await dialog.getByRole('button', { name: MODAL_TEXTS.CLOSE_LABEL }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: SHOPS_TEXTS.CREATE_LABEL }).click();

    const reopened = page.getByRole('dialog', { name: SHOPS_TEXTS.MODAL_CREATE_TITLE });
    await expect(reopened.getByLabel(SHOPS_TEXTS.LOGO_LABEL)).toBeVisible();
    await expect(reopened.getByRole('img', { name: SHOPS_TEXTS.LOGO_PREVIEW_ALT })).toHaveCount(0);
  });
});
