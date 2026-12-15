import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { test as base, expect } from '@playwright/test';
import {
  E2E_IGNORED_CONSOLE_ERRORS,
  E2E_SCREENSHOTS_DIR,
  E2E_SESSION_HINT_KEY,
} from '../constants/e2e.constants';
import { E2eUser, SUPER_ADMIN, mockSession } from '../mocks/auth.mock';
import { mockLayout } from '../mocks/layout.mock';
import { mockAdminProfile } from '../mocks/shops.mock';
import { ApiMock } from './api-mock';

type E2eOptions = {
  /** Signed-in user, or null for a guest (login page). Override with `test.use({ user: … })`. */
  user: E2eUser | null;
};

type ConsoleGuard = {
  allow: (patterns: RegExp[]) => void;
};

type E2eFixtures = {
  /** The mocked API. Auto: installed for every test, so no test ever reaches a real server. */
  api: ApiMock;
  /** Auto: fails the test on console errors and uncaught exceptions. */
  consoleGuard: ConsoleGuard;
  /** Console errors matching these patterns don't fail this test (e.g. an expected 500). */
  allowConsoleErrors: (...patterns: RegExp[]) => void;
  /**
   * Full-page screenshot of the current state, for the visual review and the PR.
   * Name it after what it shows: `capture('empty-state')`, `capture('create-modal-errors')`.
   */
  capture: (name: string) => Promise<void>;
};

const slug = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9а-яіїєґ]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

export const test = base.extend<E2eOptions & E2eFixtures>({
  user: [SUPER_ADMIN, { option: true }],

  api: [
    async ({ page, user }, use) => {
      const api = new ApiMock();
      mockLayout(api);
      if (user) {
        mockSession(api, user);
        // The layout's notifications load the signed-in admin's profile on every page.
        mockAdminProfile(api, user);
        await page.addInitScript(
          ([key]) => window.localStorage.setItem(key, 'true'),
          [E2E_SESSION_HINT_KEY],
        );
      }
      await api.install(page);

      await use(api);

      expect(api.unmocked, 'API requests without a mock (add them with api.get/post/…)').toEqual(
        [],
      );
    },
    { auto: true },
  ],

  consoleGuard: [
    async ({ page }, use) => {
      const allowed: RegExp[] = [...E2E_IGNORED_CONSOLE_ERRORS];
      const errors: string[] = [];
      const isAllowed = (text: string): boolean => allowed.some((pattern) => pattern.test(text));

      page.on('console', (message) => {
        if (message.type() !== 'error') {
          return;
        }
        const text = `${message.text()} (${message.location().url})`;
        if (!isAllowed(text)) {
          errors.push(text);
        }
      });
      page.on('pageerror', (error) => {
        if (!isAllowed(error.message)) {
          errors.push(`Uncaught: ${error.message}`);
        }
      });

      await use({ allow: (patterns) => allowed.push(...patterns) });

      expect(errors, 'console errors / uncaught exceptions in the browser').toEqual([]);
    },
    { auto: true },
  ],

  allowConsoleErrors: async ({ consoleGuard }, use) => {
    await use((...patterns) => consoleGuard.allow(patterns));
  },

  capture: async ({ page }, use, testInfo) => {
    const prefix = [path.basename(testInfo.file, '.e2e.ts'), slug(testInfo.title)].join('--');
    mkdirSync(E2E_SCREENSHOTS_DIR, { recursive: true });

    await use(async (name) => {
      await page.evaluate(() => document.fonts.ready);
      const file = path.join(E2E_SCREENSHOTS_DIR, `${prefix}--${slug(name)}.png`);
      const body = await page.screenshot({
        path: file,
        fullPage: true,
        animations: 'disabled',
        caret: 'hide',
      });
      await testInfo.attach(name, { body, contentType: 'image/png' });
    });
  },
});

export { expect };
