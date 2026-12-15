---
paths:
  - 'e2e/**/*.ts'
  - 'playwright.config.ts'
---

# Browser (e2e) testing rules — Playwright

Browser tests run the real app (`ng serve -c local`, port 4300) in Chromium against a **mocked API**: no backend, database or secrets. They check what the user sees and capture screenshots for the visual review and the PR.

## Layout

```
playwright.config.ts            # dev server, viewport 1440×900, locale uk-UA, reporters
e2e/
├─ constants/e2e.constants.ts   # ports, API_URL, ignored console errors      (guard rails: don't edit in agent runs)
├─ fixtures/                    # test fixture + ApiMock                      (guard rails: don't edit in agent runs)
├─ mocks/<feature>.mock.ts      # reusable mock builders and sample data per feature
└─ specs/<feature>.e2e.ts       # one file per page/feature
```

## Writing a test

- Import `test` and `expect` from `../fixtures/test`, never from `@playwright/test`.
- The fixture signs in as `SUPER_ADMIN` by default (silent refresh mocked). Use `test.use({ user: SHOP_ADMIN })` for a regular admin and `test.use({ user: null })` for a guest.
- **Mock every request the page makes** with `api.get/post/put/patch/delete(path, reply)`; paths are relative to API_URL and may contain `:params`. A request without a mock answers 501 and fails the test with its method and path, so the error tells you what to add. The layout's own requests (notifications, the signed-in admin's profile `GET /user/admins/:id`, logout) are mocked by default.
- Mock shapes follow the API models in `src/**/models/*api*.model.ts`. Put reusable builders and sample data in `e2e/mocks/<feature>.mock.ts` (see `shops.mock.ts`).
- A reply is `{ status?, body?, delayMs? }` or a function of `{ params, query, body, request }`; register a later mock to override an earlier one. Assert what the UI sent with `api.callsTo(path, method)`.
- Find elements as the user does: `getByRole`, `getByLabel`, `getByText` with texts from the `*_TEXTS` constants (import them from `src/…/constants`). No CSS/class selectors, no `waitForTimeout`: use web-first assertions (`await expect(locator).toBeVisible()`).
- **Every console error and uncaught exception fails the test.** For an expected one (a mocked 500 in an error-state test) call `allowConsoleErrors(/status of 500/)` in that test only.

## Screenshots

- Call `await capture('<state>')` once the state is fully rendered (after an assertion on its content): default, empty, error, modal open, validation errors, after a successful action.
- Files go to `test-results/screenshots/` (`.agent/run/screenshots/` in the agent pipeline), named `<file>--<test title>--<state>.png`. Name tests and states so the file name says what it shows.
- Screenshots are for human and AI review, not pixel comparison: there are no baseline images to update.

## Commands

- `npm run e2e` — all browser tests (starts the dev server itself; reuses one already running on 4300 locally).
- `npx playwright test e2e/specs/home.e2e.ts` — one file; add `--headed` or `--ui` to watch it locally.
- First time on a machine: `npx playwright install chromium`.
