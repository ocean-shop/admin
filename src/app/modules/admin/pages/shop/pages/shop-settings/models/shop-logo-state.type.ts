/**
 * `default` — no logo, the storefront uses its default one;
 * `saved` — the saved logo, unchanged;
 * `picked` — a new image waiting to be saved;
 * `deleted` — the saved logo will be removed on save.
 */
export type ShopLogoState = 'default' | 'saved' | 'picked' | 'deleted';
