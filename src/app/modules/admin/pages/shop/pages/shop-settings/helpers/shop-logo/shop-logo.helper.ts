import { ShopApiItem } from '../../../../../shops/models/shop.model';

const isSameShop = (shop: ShopApiItem, id: string): boolean => String(shop.id) === id;

/** Trimmed logo of the shop with the given id, or an empty string. */
export const findShopLogo = (shops: ShopApiItem[] | undefined, shopId: string): string =>
  shops?.find((shop) => isSameShop(shop, shopId))?.logo?.trim() || '';

/** Merges the saved shop over its cached entry; `undefined` when there is no cached list. */
export const replaceShopInList = (
  shops: ShopApiItem[] | undefined,
  saved: ShopApiItem,
): ShopApiItem[] | undefined =>
  shops?.map((shop) => (isSameShop(shop, String(saved.id)) ? { ...shop, ...saved } : shop));
