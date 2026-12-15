import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { QueryClient } from '@tanstack/angular-query-experimental';
import { BehaviorSubject, Subject, of, throwError } from 'rxjs';
import { ToasterService } from '@core/services/toaster/toaster.service';
import { flushQueries } from '@testing/flush-async';
import { provideTestQueryClient } from '@testing/query-client-test.provider';
import { SHOP_QUERY_KEYS } from '../../constants/shop-query-keys.constants';
import { SHOPS_ALL_PAGE_SIZE } from '../../../shops/constants/shops.constants';
import { SHOPS_QUERY_KEYS } from '../../../shops/constants/shops-query-keys.constants';
import { ShopApiItem } from '../../../shops/models/shop.model';
import { ShopsService } from '../../../shops/services/shops/shops.service';
import {
  SHOP_FEATURE_OPTIONS,
  SHOP_DEFAULT_COLOR_SCHEME,
  SHOP_SETTINGS_STATUS_VIEWS,
  SHOP_SETTINGS_TEXTS,
} from './constants/shop-settings.constants';
import { ShopSettingsApiResponse } from './models/shop-settings-api.model';
import { ShopSettingsService } from './services/shop-settings/shop-settings.service';
import { ShopSettings } from './shop-settings';

const buildResponse = (
  overrides: Partial<ShopSettingsApiResponse> = {},
): ShopSettingsApiResponse => ({
  shopId: 'shop-1',
  useUkrposhta: true,
  usePhoneLogin: false,
  useAutomaticPayment: false,
  useOneClickPurchase: true,
  colorScheme: { ...SHOP_DEFAULT_COLOR_SCHEME, accent: '#123456' },
  updatedAt: '2026-11-18T07:00:00.000Z',
  ...overrides,
});

describe('ShopSettings', () => {
  let fixture: ComponentFixture<ShopSettings>;
  let component: any;
  let element: HTMLElement;
  let mockService: {
    getShopSettings: ReturnType<typeof vi.fn>;
    updateShopSettings: ReturnType<typeof vi.fn>;
  };
  let mockShopsService: {
    getAllShops: ReturnType<typeof vi.fn>;
    updateShop: ReturnType<typeof vi.fn>;
  };
  let mockToaster: { success: ReturnType<typeof vi.fn> };

  const setup = async (shopId: string | null = 'shop-1') => {
    const params = shopId ? { shopId } : {};

    await TestBed.configureTestingModule({
      imports: [ShopSettings],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        ...provideTestQueryClient(),
        { provide: ShopSettingsService, useValue: mockService },
        { provide: ShopsService, useValue: mockShopsService },
        { provide: ToasterService, useValue: mockToaster },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap(params) },
            paramMap: new BehaviorSubject(convertToParamMap(params)).asObservable(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ShopSettings);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    await flushQueries(fixture);
  };

  const buttonByText = (text: string): HTMLButtonElement =>
    Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.includes(text),
    ) as HTMLButtonElement;

  const setColor = async (token: string, value: string): Promise<void> => {
    component.formModel.update((data: any) => ({
      ...data,
      colors: { ...data.colors, [token]: value },
    }));
    await fixture.whenStable();
  };

  beforeEach(() => {
    mockService = {
      getShopSettings: vi.fn(() => of(buildResponse())),
      updateShopSettings: vi.fn(),
    };
    mockShopsService = {
      getAllShops: vi.fn(() => of([{ id: 'shop-1', name: 'Ocean', logo: null }] as ShopApiItem[])),
      updateShop: vi.fn(),
    };
    mockToaster = { success: vi.fn() };
  });

  it('warns and skips loading without a shop id', async () => {
    await setup(null);

    expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.SHOP_ID_REQUIRED_MESSAGE);
    expect(mockService.getShopSettings).not.toHaveBeenCalled();
    expect(component.isLoading()).toBe(false);
    expect(element.querySelector('app-action-bar')).toBeNull();
  });

  it('shows the error message when loading fails', async () => {
    mockService.getShopSettings.mockReturnValue(throwError(() => new Error('fail')));
    await setup();

    expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.LOAD_ERROR_MESSAGE);
    expect(element.querySelector('app-action-bar')).toBeNull();
  });

  it('shows the error message when loading the shops fails', async () => {
    mockShopsService.getAllShops.mockReturnValue(throwError(() => new Error('fail')));
    await setup();

    expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.LOAD_ERROR_MESSAGE);
    expect(element.querySelector('app-action-bar')).toBeNull();
  });

  it('loads every shop to read the logo', async () => {
    await setup();

    expect(mockShopsService.getAllShops).toHaveBeenCalledWith(SHOPS_ALL_PAGE_SIZE);
  });

  it('does not load the shops without a shop id', async () => {
    await setup(null);

    expect(mockShopsService.getAllShops).not.toHaveBeenCalled();
  });

  it('loads the settings into the form in a clean state', async () => {
    await setup();

    expect(mockService.getShopSettings).toHaveBeenCalledWith('shop-1');
    expect(element.querySelectorAll('app-shop-feature-toggle')).toHaveLength(
      SHOP_FEATURE_OPTIONS.length,
    );
    expect(element.querySelectorAll('app-shop-color-row')).toHaveLength(18);
    expect(component.formModel().features.useUkrposhta).toBe(true);
    expect(component.formModel().colors.accent).toBe('#123456');
    expect(component.status()).toEqual(SHOP_SETTINGS_STATUS_VIEWS.clean);
    expect(buttonByText(SHOP_SETTINGS_TEXTS.SAVE_LABEL).disabled).toBe(true);
    expect(buttonByText(SHOP_SETTINGS_TEXTS.DISCARD_LABEL).disabled).toBe(true);
    expect(buttonByText(SHOP_SETTINGS_TEXTS.COLORS_RESET_LABEL).disabled).toBe(false);
  });

  it('marks the form dirty on a feature toggle and discards the change', async () => {
    await setup();

    (element.querySelector('#shop-feature-usePhoneLogin') as HTMLInputElement).click();
    await fixture.whenStable();

    expect(component.formModel().features.usePhoneLogin).toBe(true);
    expect(component.status()).toEqual(SHOP_SETTINGS_STATUS_VIEWS.dirty);
    expect(buttonByText(SHOP_SETTINGS_TEXTS.SAVE_LABEL).disabled).toBe(false);

    buttonByText(SHOP_SETTINGS_TEXTS.DISCARD_LABEL).click();
    await fixture.whenStable();

    expect(component.formModel().features.usePhoneLogin).toBe(false);
    expect(component.status()).toEqual(SHOP_SETTINGS_STATUS_VIEWS.clean);
  });

  it('blocks saving while a color is invalid and keeps the saved color in the preview', async () => {
    await setup();
    await setColor('accent', '#12');

    expect(component.status()).toEqual(SHOP_SETTINGS_STATUS_VIEWS.invalid);
    expect(component.canSave()).toBe(false);
    expect(component.effectiveColors().accent).toBe('#123456');
    expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.COLOR_HEX_INVALID);

    component.onSave();
    expect(mockService.updateShopSettings).not.toHaveBeenCalled();
  });

  it('resets the colors to the defaults', async () => {
    await setup();

    buttonByText(SHOP_SETTINGS_TEXTS.COLORS_RESET_LABEL).click();
    await fixture.whenStable();

    expect(component.formModel().colors).toEqual(SHOP_DEFAULT_COLOR_SCHEME);
    expect(component.isColorSchemeDefault()).toBe(true);
    expect(buttonByText(SHOP_SETTINGS_TEXTS.COLORS_RESET_LABEL).disabled).toBe(true);
    expect(component.isDirty()).toBe(true);
  });

  it('saves only the changes, updates the cache and shows a toast', async () => {
    const saved = buildResponse({
      usePhoneLogin: true,
      colorScheme: { ...SHOP_DEFAULT_COLOR_SCHEME, muted: '#abcdef' },
    });
    mockService.updateShopSettings.mockReturnValue(of(saved));
    await setup();

    component.formModel.update((data: any) => ({
      ...data,
      features: { ...data.features, usePhoneLogin: true },
      colors: { ...data.colors, accent: SHOP_DEFAULT_COLOR_SCHEME.accent, muted: 'ABCDEF' },
    }));
    await fixture.whenStable();
    mockService.getShopSettings.mockReturnValue(of(saved));

    buttonByText(SHOP_SETTINGS_TEXTS.SAVE_LABEL).click();
    await flushQueries(fixture);

    expect(mockService.updateShopSettings).toHaveBeenCalledWith('shop-1', {
      usePhoneLogin: true,
      colorScheme: { accent: null, muted: '#abcdef' },
    });
    expect(mockToaster.success).toHaveBeenCalledWith(SHOP_SETTINGS_TEXTS.SAVE_SUCCESS_TITLE);
    expect(component.formModel().colors.muted).toBe('#abcdef');
    expect(component.formModel().colors.accent).toBe(SHOP_DEFAULT_COLOR_SCHEME.accent);
    expect(component.status()).toEqual(SHOP_SETTINGS_STATUS_VIEWS.clean);
  });

  describe('logo', () => {
    const SAVED_LOGO = 'https://cdn.test/saved-logo.png';
    const PICKED_LOGO = 'data:image/png;base64,AAAA';

    const preview = (): HTMLImageElement | null =>
      element.querySelector(`img[alt="${SHOP_SETTINGS_TEXTS.LOGO_PREVIEW_ALT}"]`);
    const removeButton = (): HTMLButtonElement | null =>
      element.querySelector(`button[aria-label="${SHOP_SETTINGS_TEXTS.LOGO_REMOVE_LABEL}"]`);
    const pick = async (dataUrl = PICKED_LOGO): Promise<void> => {
      component.onLogoPicked(dataUrl);
      await fixture.whenStable();
    };

    it('shows the logo section with an empty hint when no logo is saved', async () => {
      await setup();

      expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.LOGO_TITLE);
      expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.LOGO_DESCRIPTION);
      expect(element.querySelector('app-shop-logo-field')).not.toBeNull();
      expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.LOGO_EMPTY_MESSAGE);
      expect(preview()).toBeNull();
      expect(component.formModel().logo).toBe('');
      expect(component.status()).toEqual(SHOP_SETTINGS_STATUS_VIEWS.clean);
    });

    const withShopLogo = (logo: string | null): void => {
      mockShopsService.getAllShops.mockReturnValue(
        of([
          { id: 'shop-0', logo: 'https://cdn.test/other.png' },
          { id: 'shop-1', logo },
        ] as ShopApiItem[]),
      );
    };

    it('shows the current logo of the shop from the shops list', async () => {
      withShopLogo(SAVED_LOGO);
      await setup();

      expect(preview()?.getAttribute('src')).toBe(SAVED_LOGO);
      expect(element.textContent).not.toContain(SHOP_SETTINGS_TEXTS.LOGO_EMPTY_MESSAGE);
      expect(removeButton()).toBeNull();
      expect(component.formModel().logo).toBe(SAVED_LOGO);
      expect(component.status()).toEqual(SHOP_SETTINGS_STATUS_VIEWS.clean);
    });

    it('prefers the shop logo over the settings logo', async () => {
      withShopLogo(SAVED_LOGO);
      mockService.getShopSettings.mockReturnValue(
        of(buildResponse({ logo: 'https://cdn.test/legacy.png' })),
      );
      await setup();

      expect(preview()?.getAttribute('src')).toBe(SAVED_LOGO);
    });

    it('falls back to the settings logo when the shop has none', async () => {
      withShopLogo(null);
      mockService.getShopSettings.mockReturnValue(of(buildResponse({ logo: SAVED_LOGO })));
      await setup();

      expect(preview()?.getAttribute('src')).toBe(SAVED_LOGO);
      expect(component.status()).toEqual(SHOP_SETTINGS_STATUS_VIEWS.clean);
    });

    it('shows the empty hint when the shop is not in the list', async () => {
      mockShopsService.getAllShops.mockReturnValue(of([{ id: 'shop-9', logo: SAVED_LOGO }]));
      await setup();

      expect(preview()).toBeNull();
      expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.LOGO_EMPTY_MESSAGE);
    });

    it('makes the page dirty when a logo is picked and previews it', async () => {
      withShopLogo(SAVED_LOGO);
      await setup();

      await pick();

      expect(preview()?.getAttribute('src')).toBe(PICKED_LOGO);
      expect(removeButton()).not.toBeNull();
      expect(component.status()).toEqual(SHOP_SETTINGS_STATUS_VIEWS.dirty);
      expect(buttonByText(SHOP_SETTINGS_TEXTS.SAVE_LABEL).disabled).toBe(false);
    });

    it('drops the pending pick on remove and returns to the saved logo', async () => {
      withShopLogo(SAVED_LOGO);
      await setup();
      await pick();

      removeButton()?.click();
      await fixture.whenStable();

      expect(preview()?.getAttribute('src')).toBe(SAVED_LOGO);
      expect(removeButton()).toBeNull();
      expect(component.status()).toEqual(SHOP_SETTINGS_STATUS_VIEWS.clean);
    });

    it('discard drops the pending logo', async () => {
      await setup();
      await pick();

      buttonByText(SHOP_SETTINGS_TEXTS.DISCARD_LABEL).click();
      await fixture.whenStable();

      expect(component.formModel().logo).toBe('');
      expect(preview()).toBeNull();
      expect(component.status()).toEqual(SHOP_SETTINGS_STATUS_VIEWS.clean);
    });

    it('saves a picked logo through the shop only and shows the server URL afterwards', async () => {
      const savedShop: ShopApiItem = { id: 'shop-1', name: 'Ocean', logo: SAVED_LOGO };
      mockShopsService.updateShop.mockReturnValue(of(savedShop));
      await setup();
      await pick();
      mockShopsService.getAllShops.mockReturnValue(of([savedShop]));

      buttonByText(SHOP_SETTINGS_TEXTS.SAVE_LABEL).click();
      await flushQueries(fixture);

      expect(mockShopsService.updateShop).toHaveBeenCalledTimes(1);
      expect(mockShopsService.updateShop).toHaveBeenCalledWith('shop-1', { logo: PICKED_LOGO });
      expect(mockService.updateShopSettings).not.toHaveBeenCalled();
      expect(mockToaster.success).toHaveBeenCalledTimes(1);
      expect(mockToaster.success).toHaveBeenCalledWith(SHOP_SETTINGS_TEXTS.SAVE_SUCCESS_TITLE);
      expect(preview()?.getAttribute('src')).toBe(SAVED_LOGO);
      expect(removeButton()).toBeNull();
      expect(component.status()).toEqual(SHOP_SETTINGS_STATUS_VIEWS.clean);
    });

    it('updates the shops cache and refreshes the shops queries after saving the logo', async () => {
      mockShopsService.updateShop.mockReturnValue(
        of({ id: 'shop-1', name: 'Ocean', logo: SAVED_LOGO } as ShopApiItem),
      );
      await setup();
      const queryClient = TestBed.inject(QueryClient);
      const setQueryData = vi.spyOn(queryClient, 'setQueryData');
      const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');
      await pick();

      buttonByText(SHOP_SETTINGS_TEXTS.SAVE_LABEL).click();
      await flushQueries(fixture);

      expect(setQueryData.mock.calls.some(([key]) => key === SHOPS_QUERY_KEYS.all)).toBe(true);
      expect(
        invalidateQueries.mock.calls.some(
          ([filters]) => filters?.queryKey === SHOPS_QUERY_KEYS.scope,
        ),
      ).toBe(true);
    });

    it('sends only the feature change and no logo when only a setting changed', async () => {
      withShopLogo(SAVED_LOGO);
      mockService.updateShopSettings.mockReturnValue(of(buildResponse({ usePhoneLogin: true })));
      await setup();

      (element.querySelector('#shop-feature-usePhoneLogin') as HTMLInputElement).click();
      await fixture.whenStable();
      buttonByText(SHOP_SETTINGS_TEXTS.SAVE_LABEL).click();
      await flushQueries(fixture);

      expect(mockService.updateShopSettings).toHaveBeenCalledTimes(1);
      expect(mockService.updateShopSettings).toHaveBeenCalledWith('shop-1', {
        usePhoneLogin: true,
      });
      expect(mockService.updateShopSettings.mock.calls[0][1]).not.toHaveProperty('logo');
      expect(mockShopsService.updateShop).not.toHaveBeenCalled();
      expect(mockToaster.success).toHaveBeenCalledTimes(1);
    });

    it('saves settings and logo together with a single toast', async () => {
      const calls: string[] = [];
      mockService.updateShopSettings.mockImplementation(() => {
        calls.push('settings');
        return of(buildResponse({ usePhoneLogin: true }));
      });
      mockShopsService.updateShop.mockImplementation(() => {
        calls.push('shop');
        return of({ id: 'shop-1', logo: SAVED_LOGO } as ShopApiItem);
      });
      await setup();

      (element.querySelector('#shop-feature-usePhoneLogin') as HTMLInputElement).click();
      await pick();
      buttonByText(SHOP_SETTINGS_TEXTS.SAVE_LABEL).click();
      await flushQueries(fixture);

      expect(mockService.updateShopSettings).toHaveBeenCalledWith('shop-1', {
        usePhoneLogin: true,
      });
      expect(mockShopsService.updateShop).toHaveBeenCalledWith('shop-1', { logo: PICKED_LOGO });
      expect(calls).toEqual(['settings', 'shop']);
      expect(mockToaster.success).toHaveBeenCalledTimes(1);
      expect(mockToaster.success).toHaveBeenCalledWith(SHOP_SETTINGS_TEXTS.SAVE_SUCCESS_TITLE);
    });

    it('refreshes the settings cache when settings were saved', async () => {
      mockService.updateShopSettings.mockReturnValue(of(buildResponse({ usePhoneLogin: true })));
      await setup();
      const invalidateQueries = vi.spyOn(TestBed.inject(QueryClient), 'invalidateQueries');

      (element.querySelector('#shop-feature-usePhoneLogin') as HTMLInputElement).click();
      await fixture.whenStable();
      buttonByText(SHOP_SETTINGS_TEXTS.SAVE_LABEL).click();
      await flushQueries(fixture);

      const settingsKey = SHOP_QUERY_KEYS.settings('shop-1');
      expect(
        invalidateQueries.mock.calls.some(
          ([filters]) => JSON.stringify(filters?.queryKey) === JSON.stringify(settingsKey),
        ),
      ).toBe(true);
    });

    it('shows no toast and stays dirty when saving the logo fails', async () => {
      mockShopsService.updateShop.mockReturnValue(throwError(() => new Error('fail')));
      await setup();
      await pick();

      buttonByText(SHOP_SETTINGS_TEXTS.SAVE_LABEL).click();
      await flushQueries(fixture);

      expect(mockShopsService.updateShop).toHaveBeenCalledTimes(1);
      expect(mockToaster.success).not.toHaveBeenCalled();
      expect(preview()?.getAttribute('src')).toBe(PICKED_LOGO);
      expect(component.status()).toEqual(SHOP_SETTINGS_STATUS_VIEWS.dirty);
    });

    it('does not send the logo when the settings save fails', async () => {
      mockService.updateShopSettings.mockReturnValue(throwError(() => new Error('fail')));
      await setup();

      (element.querySelector('#shop-feature-usePhoneLogin') as HTMLInputElement).click();
      await pick();
      buttonByText(SHOP_SETTINGS_TEXTS.SAVE_LABEL).click();
      await flushQueries(fixture);

      expect(mockShopsService.updateShop).not.toHaveBeenCalled();
      expect(mockToaster.success).not.toHaveBeenCalled();
    });

    it('disables the save button while the logo is being saved', async () => {
      mockShopsService.updateShop.mockReturnValue(new Subject<ShopApiItem>());
      await setup();
      await pick();

      buttonByText(SHOP_SETTINGS_TEXTS.SAVE_LABEL).click();
      // whenStable() never resolves while a mutation is pending (PENDING_TASKS)
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      fixture.detectChanges();

      expect(component.isSaving()).toBe(true);
      expect(component.canSave()).toBe(false);
      expect(buttonByText(SHOP_SETTINGS_TEXTS.SAVE_LABEL).disabled).toBe(true);
    });

    it('disables the save button while the settings are being saved', async () => {
      mockService.updateShopSettings.mockReturnValue(new Subject<ShopSettingsApiResponse>());
      await setup();

      (element.querySelector('#shop-feature-usePhoneLogin') as HTMLInputElement).click();
      await fixture.whenStable();
      buttonByText(SHOP_SETTINGS_TEXTS.SAVE_LABEL).click();
      // whenStable() never resolves while a mutation is pending (PENDING_TASKS)
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      fixture.detectChanges();

      expect(component.isSaving()).toBe(true);
      expect(buttonByText(SHOP_SETTINGS_TEXTS.SAVE_LABEL).disabled).toBe(true);
    });
  });

  it('ignores save when nothing changed', async () => {
    await setup();

    component.onSave();

    expect(mockService.updateShopSettings).not.toHaveBeenCalled();
  });
});
