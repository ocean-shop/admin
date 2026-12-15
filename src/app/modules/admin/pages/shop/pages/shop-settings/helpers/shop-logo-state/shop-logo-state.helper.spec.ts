import { resolveShopLogoState } from './shop-logo-state.helper';

const LOGO_URL = 'https://cdn.test/logo.png';

describe('resolveShopLogoState', () => {
  it('is default without a logo and without changes', () => {
    expect(resolveShopLogoState('', false)).toBe('default');
  });

  it('is saved for an unchanged logo', () => {
    expect(resolveShopLogoState(LOGO_URL, false)).toBe('saved');
  });

  it('is picked for a changed logo', () => {
    expect(resolveShopLogoState(LOGO_URL, true)).toBe('picked');
  });

  it('is deleted when the saved logo was cleared', () => {
    expect(resolveShopLogoState('', true)).toBe('deleted');
  });
});
