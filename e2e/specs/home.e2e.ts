import { HOME_TEXTS } from '../../src/app/modules/admin/pages/home/constants/home.constants';
import { expect, test } from '../fixtures/test';
import { SUPER_ADMIN } from '../mocks/auth.mock';
import { E2E_SHOPS, mockAdminProfile, mockShopStatistic } from '../mocks/shops.mock';

test.describe('Home (shops overview)', () => {
  test('shows a card per assigned shop with its totals', async ({ page, api, capture }) => {
    mockAdminProfile(api, SUPER_ADMIN);
    mockShopStatistic(api);

    await page.goto('/admin');

    await expect(page.getByRole('heading', { name: HOME_TEXTS.PAGE_TITLE })).toBeVisible();
    for (const shop of E2E_SHOPS) {
      await expect(page.getByRole('heading', { name: shop.name })).toBeVisible();
    }
    await expect(page.getByText('108').first()).toBeVisible();
    await capture('shops');
  });

  test('shows the empty state when no shop is assigned', async ({ page, api, capture }) => {
    mockAdminProfile(api, SUPER_ADMIN, []);

    await page.goto('/admin');

    await expect(page.getByText(HOME_TEXTS.EMPTY_STATE)).toBeVisible();
    await capture('empty');
  });

  test('shows an error message when the profile fails to load', async ({
    page,
    api,
    allowConsoleErrors,
    capture,
  }) => {
    allowConsoleErrors(/status of 500/);
    api.get(`/user/admins/${SUPER_ADMIN.id}`, { status: 500, body: { message: 'boom' } });

    await page.goto('/admin');

    await expect(page.getByText(HOME_TEXTS.LOAD_ERROR_MESSAGE)).toBeVisible();
    await capture('load-error');
  });
});
