import { LOGIN_TEXTS } from '../../src/app/pages/login/constants/login.constants';
import { expect, test } from '../fixtures/test';

test.use({ user: null });

test.describe('Login page', () => {
  test('shows the sign-in form to a guest', async ({ page, capture }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: LOGIN_TEXTS.PAGE.WELCOME_TITLE })).toBeVisible();
    await expect(
      page.getByRole('button', { name: LOGIN_TEXTS.LOGIN_FORM.SUBMIT_BUTTON_LABEL }),
    ).toBeVisible();
    await capture('form');
  });

  test('keeps the form disabled for an invalid identity', async ({ page, api, capture }) => {
    await page.goto('/login');

    const identity = page.getByRole('textbox', { name: LOGIN_TEXTS.LOGIN_FORM.IDENTITY_LABEL });
    await identity.fill('not-an-email');
    await identity.blur();

    await expect(page.getByText(LOGIN_TEXTS.LOGIN_FORM.INVALID_MESSAGE)).toBeVisible();
    await expect(
      page.getByRole('button', { name: LOGIN_TEXTS.LOGIN_FORM.SUBMIT_BUTTON_LABEL }),
    ).toBeDisabled();
    expect(api.callsTo('/user/auth/admin/request-otp')).toHaveLength(0);
    await capture('invalid-identity');
  });
});
