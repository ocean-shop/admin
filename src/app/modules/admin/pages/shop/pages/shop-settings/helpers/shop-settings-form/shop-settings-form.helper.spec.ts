import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import {
  SHOP_DEFAULT_COLOR_SCHEME,
  SHOP_DEFAULT_FEATURE_FLAGS,
  SHOP_SETTINGS_TEXTS,
} from '../../constants/shop-settings.constants';
import { ShopSettingsFormData } from '../../models/shop-settings-form.model';
import {
  applyShopSettingsValidators,
  buildShopLogoPayload,
  buildShopSettingsPayload,
  isColorChanged,
  isDefaultColorScheme,
  isShopSettingsDirty,
  mapShopSettingsToFormData,
  resolveEffectiveColors,
  resolveShopSettingsStatus,
} from './shop-settings-form.helper';

const buildFormData = (overrides: Partial<ShopSettingsFormData> = {}): ShopSettingsFormData => ({
  features: { ...SHOP_DEFAULT_FEATURE_FLAGS },
  colors: { ...SHOP_DEFAULT_COLOR_SCHEME },
  logo: '',
  ...overrides,
});

const LOGO_URL = 'https://cdn.test/logo.png';
const LOGO_DATA_URL = 'data:image/png;base64,AAAA';

describe('shop settings form helper', () => {
  describe('mapShopSettingsToFormData', () => {
    it('falls back to defaults without a response', () => {
      expect(mapShopSettingsToFormData(undefined)).toEqual(buildFormData());
      expect(mapShopSettingsToFormData(null)).toEqual(buildFormData());
    });

    it('maps flags and normalizes valid colors, defaulting missing or invalid ones', () => {
      const data = mapShopSettingsToFormData({
        useUkrposhta: true,
        usePhoneLogin: null,
        useOneClickPurchase: true,
        useCoupons: true,
        useAiReviewModeration: true,
        colorScheme: { accent: '#ABCDEF', muted: 'oops', footer: null as unknown as string },
      });

      expect(data.features).toEqual({
        useUkrposhta: true,
        usePhoneLogin: false,
        useAutomaticPayment: false,
        useOneClickPurchase: true,
        useCoupons: true,
        useAiReviewModeration: true,
      });
      expect(data.colors.accent).toBe('#abcdef');
      expect(data.colors.muted).toBe(SHOP_DEFAULT_COLOR_SCHEME.muted);
      expect(data.colors.footer).toBe(SHOP_DEFAULT_COLOR_SCHEME.footer);
    });

    it('maps the logo, trimming it and falling back to an empty string', () => {
      expect(mapShopSettingsToFormData({ logo: `  ${LOGO_URL} ` }).logo).toBe(LOGO_URL);
      expect(mapShopSettingsToFormData({ logo: null }).logo).toBe('');
      expect(mapShopSettingsToFormData({}).logo).toBe('');
      expect(mapShopSettingsToFormData({ logo: '   ' }).logo).toBe('');
    });

    it('prefers the shop logo over the settings logo', () => {
      expect(mapShopSettingsToFormData({ logo: LOGO_DATA_URL }, LOGO_URL).logo).toBe(LOGO_URL);
      expect(mapShopSettingsToFormData(null, LOGO_URL).logo).toBe(LOGO_URL);
    });

    it('falls back to the settings logo when the shop logo is empty or missing', () => {
      expect(mapShopSettingsToFormData({ logo: LOGO_URL }, '').logo).toBe(LOGO_URL);
      expect(mapShopSettingsToFormData({ logo: LOGO_URL }, undefined).logo).toBe(LOGO_URL);
      expect(mapShopSettingsToFormData({ logo: LOGO_URL }, '   ').logo).toBe(LOGO_URL);
      expect(mapShopSettingsToFormData({ logo: null }, '').logo).toBe('');
    });

    it('handles a null color scheme', () => {
      expect(mapShopSettingsToFormData({ colorScheme: null }).colors).toEqual(
        SHOP_DEFAULT_COLOR_SCHEME,
      );
    });
  });

  describe('resolveEffectiveColors', () => {
    it('normalizes valid colors and falls back for invalid ones', () => {
      const fallback = { ...SHOP_DEFAULT_COLOR_SCHEME, muted: '#111111' };
      const colors = { ...SHOP_DEFAULT_COLOR_SCHEME, accent: 'ABCDEF', muted: '#12' };

      const effective = resolveEffectiveColors(colors, fallback);

      expect(effective.accent).toBe('#abcdef');
      expect(effective.muted).toBe('#111111');
    });
  });

  describe('isColorChanged', () => {
    it('is true only for a valid color different from the saved one', () => {
      expect(isColorChanged('#123456', '#00685f')).toBe(true);
      expect(isColorChanged('00685F', '#00685f')).toBe(false);
      expect(isColorChanged('#12', '#00685f')).toBe(false);
    });
  });

  describe('isShopSettingsDirty', () => {
    const saved = buildFormData();

    it('is false for identical data, including differently cased colors', () => {
      const current = buildFormData({
        colors: { ...SHOP_DEFAULT_COLOR_SCHEME, accent: '00685F' },
      });
      expect(isShopSettingsDirty(current, saved)).toBe(false);
    });

    it('is true when a feature flag changes', () => {
      const current = buildFormData({
        features: { ...SHOP_DEFAULT_FEATURE_FLAGS, usePhoneLogin: true },
      });
      expect(isShopSettingsDirty(current, saved)).toBe(true);
    });

    it('is true when the logo changes', () => {
      expect(isShopSettingsDirty(buildFormData({ logo: LOGO_DATA_URL }), saved)).toBe(true);
      expect(
        isShopSettingsDirty(buildFormData({ logo: LOGO_URL }), buildFormData({ logo: LOGO_URL })),
      ).toBe(false);
    });

    it('is true when a color changes or becomes invalid', () => {
      expect(
        isShopSettingsDirty(
          buildFormData({ colors: { ...SHOP_DEFAULT_COLOR_SCHEME, accent: '#000000' } }),
          saved,
        ),
      ).toBe(true);
      expect(
        isShopSettingsDirty(
          buildFormData({ colors: { ...SHOP_DEFAULT_COLOR_SCHEME, accent: '#00' } }),
          saved,
        ),
      ).toBe(true);
    });
  });

  describe('isDefaultColorScheme', () => {
    it('detects the default palette', () => {
      expect(isDefaultColorScheme(SHOP_DEFAULT_COLOR_SCHEME)).toBe(true);
      expect(isDefaultColorScheme({ ...SHOP_DEFAULT_COLOR_SCHEME, accent: '00685F' })).toBe(true);
    });

    it('is false for a changed or invalid color', () => {
      expect(isDefaultColorScheme({ ...SHOP_DEFAULT_COLOR_SCHEME, accent: '#000000' })).toBe(false);
      expect(isDefaultColorScheme({ ...SHOP_DEFAULT_COLOR_SCHEME, accent: 'bad' })).toBe(false);
    });
  });

  describe('buildShopSettingsPayload', () => {
    it('is empty when nothing changed', () => {
      expect(buildShopSettingsPayload(buildFormData(), buildFormData())).toEqual({});
    });

    it('sends changed flags and colors, resetting default colors with null', () => {
      const saved = buildFormData({
        colors: { ...SHOP_DEFAULT_COLOR_SCHEME, accent: '#123456' },
      });
      const current = buildFormData({
        features: { ...SHOP_DEFAULT_FEATURE_FLAGS, useAutomaticPayment: true },
        colors: {
          ...SHOP_DEFAULT_COLOR_SCHEME,
          accent: SHOP_DEFAULT_COLOR_SCHEME.accent,
          muted: 'ABCDEF',
          footer: 'bad',
        },
      });

      expect(buildShopSettingsPayload(current, saved)).toEqual({
        useAutomaticPayment: true,
        colorScheme: { accent: null, muted: '#abcdef' },
      });
    });
  });

  describe('buildShopSettingsPayload logo', () => {
    it('never includes the logo, even when it changed', () => {
      const payload = buildShopSettingsPayload(
        buildFormData({ logo: LOGO_DATA_URL }),
        buildFormData({ logo: LOGO_URL }),
      );

      expect(payload).toEqual({});
      expect(payload).not.toHaveProperty('logo');
    });

    it('keeps flags and colors when the logo changed too', () => {
      const payload = buildShopSettingsPayload(
        buildFormData({
          logo: LOGO_DATA_URL,
          features: { ...SHOP_DEFAULT_FEATURE_FLAGS, usePhoneLogin: true },
        }),
        buildFormData(),
      );

      expect(payload).toEqual({ usePhoneLogin: true });
    });
  });

  describe('buildShopLogoPayload', () => {
    it('sends a newly picked logo', () => {
      expect(
        buildShopLogoPayload(
          buildFormData({ logo: LOGO_DATA_URL }),
          buildFormData({ logo: LOGO_URL }),
        ),
      ).toEqual({ logo: LOGO_DATA_URL });
    });

    it('sends a logo when there was none saved', () => {
      expect(buildShopLogoPayload(buildFormData({ logo: LOGO_DATA_URL }), buildFormData())).toEqual(
        { logo: LOGO_DATA_URL },
      );
    });

    it('is null when the logo is unchanged', () => {
      const same = buildFormData({ logo: LOGO_URL });
      expect(buildShopLogoPayload(same, same)).toBeNull();
    });

    it('is null when the logo is empty', () => {
      expect(
        buildShopLogoPayload(buildFormData({ logo: '' }), buildFormData({ logo: LOGO_URL })),
      ).toBeNull();
      expect(buildShopLogoPayload(buildFormData(), buildFormData())).toBeNull();
    });
  });

  describe('resolveShopSettingsStatus', () => {
    it('prioritizes invalid over dirty over clean', () => {
      expect(resolveShopSettingsStatus(true, true)).toBe('invalid');
      expect(resolveShopSettingsStatus(false, true)).toBe('dirty');
      expect(resolveShopSettingsStatus(false, false)).toBe('clean');
    });
  });

  describe('applyShopSettingsValidators', () => {
    it('validates every color as a hex value', () => {
      const model = signal(buildFormData());
      const settingsForm = TestBed.runInInjectionContext(() =>
        form(model, applyShopSettingsValidators),
      );

      expect(settingsForm().valid()).toBe(true);

      model.update((data) => ({ ...data, colors: { ...data.colors, footer: '#12' } }));

      expect(settingsForm.colors.footer().invalid()).toBe(true);
      expect(settingsForm.colors.footer().errors()[0]?.message).toBe(
        SHOP_SETTINGS_TEXTS.COLOR_HEX_INVALID,
      );
      expect(settingsForm.colors.accent().valid()).toBe(true);
    });
  });
});
