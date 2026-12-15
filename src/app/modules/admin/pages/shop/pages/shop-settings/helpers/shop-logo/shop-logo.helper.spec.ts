import { ShopApiItem } from '../../../../../shops/models/shop.model';
import { findShopLogo, replaceShopInList } from './shop-logo.helper';

const LOGO_URL = 'https://cdn.test/logo.png';

describe('shop logo helper', () => {
  describe('findShopLogo', () => {
    it('returns the trimmed logo of the shop with the given id', () => {
      const shops: ShopApiItem[] = [
        { id: 'shop-1', logo: 'https://cdn.test/other.png' },
        { id: 'shop-2', logo: `  ${LOGO_URL} ` },
      ];

      expect(findShopLogo(shops, 'shop-2')).toBe(LOGO_URL);
    });

    it('matches numeric ids by their string form', () => {
      expect(findShopLogo([{ id: 7, logo: LOGO_URL }], '7')).toBe(LOGO_URL);
    });

    it('returns an empty string when the shop is missing', () => {
      expect(findShopLogo([{ id: 'shop-1', logo: LOGO_URL }], 'shop-2')).toBe('');
    });

    it('returns an empty string without a list', () => {
      expect(findShopLogo(undefined, 'shop-1')).toBe('');
      expect(findShopLogo([], 'shop-1')).toBe('');
    });

    it('returns an empty string for a missing, null or blank logo', () => {
      expect(findShopLogo([{ id: 'shop-1' }], 'shop-1')).toBe('');
      expect(findShopLogo([{ id: 'shop-1', logo: null }], 'shop-1')).toBe('');
      expect(findShopLogo([{ id: 'shop-1', logo: '   ' }], 'shop-1')).toBe('');
    });
  });

  describe('replaceShopInList', () => {
    it('replaces the saved shop and keeps the other shops and fields', () => {
      const shops: ShopApiItem[] = [
        { id: 'shop-1', name: 'One', logo: null },
        { id: 'shop-2', name: 'Two', url: 'two.test', logo: null },
      ];

      const result = replaceShopInList(shops, { id: 'shop-2', logo: LOGO_URL });

      expect(result).toEqual([
        { id: 'shop-1', name: 'One', logo: null },
        { id: 'shop-2', name: 'Two', url: 'two.test', logo: LOGO_URL },
      ]);
    });

    it('does not mutate the original list', () => {
      const shops: ShopApiItem[] = [{ id: 'shop-1', logo: null }];

      replaceShopInList(shops, { id: 'shop-1', logo: LOGO_URL });

      expect(shops).toEqual([{ id: 'shop-1', logo: null }]);
    });

    it('matches ids across string and number', () => {
      const result = replaceShopInList([{ id: 7, logo: null }], { id: '7', logo: LOGO_URL });

      expect(result?.[0].logo).toBe(LOGO_URL);
    });

    it('leaves the list unchanged when the shop is not in it', () => {
      const shops: ShopApiItem[] = [{ id: 'shop-1', logo: null }];

      expect(replaceShopInList(shops, { id: 'shop-9', logo: LOGO_URL })).toEqual(shops);
    });

    it('returns undefined when there is no cached list', () => {
      expect(replaceShopInList(undefined, { id: 'shop-1', logo: LOGO_URL })).toBeUndefined();
    });
  });
});
