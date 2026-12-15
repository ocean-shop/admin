import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import {
  IMAGE_UPLOAD_ACCEPT,
  IMAGE_UPLOAD_MAX_FILE_SIZE_BYTES,
} from '@core/constants/image-upload.constants';
import { ShopsFormModal } from './shops-form-modal';
import { Shop } from '../../models/shop.model';
import { SHOPS_TEXTS } from '../../constants/shops.constants';

describe('ShopsFormModal', () => {
  let fixture: ComponentFixture<ShopsFormModal>;
  let component: ShopsFormModal;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShopsFormModal],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(ShopsFormModal);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('mode', 'create');
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders create title and confirm label in create mode', () => {
    expect((component as any).title()).toBe(SHOPS_TEXTS.MODAL_CREATE_TITLE);
    expect((component as any).confirmLabel()).toBe(SHOPS_TEXTS.MODAL_CREATE_CONFIRM_LABEL);
  });

  it('renders update title and confirm label in update mode', async () => {
    fixture.componentRef.setInput('mode', 'update');
    await fixture.whenStable();

    expect((component as any).title()).toBe(SHOPS_TEXTS.MODAL_UPDATE_TITLE);
    expect((component as any).confirmLabel()).toBe(SHOPS_TEXTS.MODAL_UPDATE_CONFIRM_LABEL);
  });

  it('emits payload when form is valid', () => {
    const confirmedSpy = vi.fn();
    component.confirmed.subscribe(confirmedSpy);

    (component as any).shopFormModel.set({
      name: 'Ocean Shop',
      description: 'Main warehouse shop',
      url: 'https://ocean-shop.example',
    });
    fixture.detectChanges();

    (component as any).onConfirm();

    expect(confirmedSpy).toHaveBeenCalledWith({
      name: 'Ocean Shop',
      description: 'Main warehouse shop',
      url: 'https://ocean-shop.example',
    });
  });

  it('does not emit confirmed when form is invalid', () => {
    const confirmedSpy = vi.fn();
    component.confirmed.subscribe(confirmedSpy);

    (component as any).shopFormModel.set({
      name: '',
      description: '',
      url: '',
    });
    fixture.detectChanges();

    (component as any).onConfirm();

    expect(confirmedSpy).not.toHaveBeenCalled();
  });

  it('emits payload with only required fields when optional ones are empty', () => {
    const confirmedSpy = vi.fn();
    component.confirmed.subscribe(confirmedSpy);

    (component as any).shopFormModel.set({
      name: 'Ocean Shop',
      description: '',
      url: '',
    });
    fixture.detectChanges();

    (component as any).onConfirm();

    expect(confirmedSpy).toHaveBeenCalledWith({
      name: 'Ocean Shop',
    });
  });

  it('emits closed event when close is requested', () => {
    const closedSpy = vi.fn();
    component.closed.subscribe(closedSpy);

    (component as any).onClose();

    expect(closedSpy).toHaveBeenCalled();
  });

  it('does not emit closed when confirm is loading', async () => {
    fixture.componentRef.setInput('confirmLoading', true);
    await fixture.whenStable();
    fixture.detectChanges();

    const closedSpy = vi.fn();
    component.closed.subscribe(closedSpy);

    (component as any).onClose();

    expect(closedSpy).not.toHaveBeenCalled();
  });

  it('prefills form when shop input is provided for update', async () => {
    const shop: Shop = {
      id: 'shop-1',
      name: 'Ocean Shop',
      description: 'Main warehouse shop',
      url: 'https://ocean-shop.example',
      logo: '',
      createdAt: '2026-01-01T10:00:00Z',
    };
    fixture.componentRef.setInput('mode', 'update');
    fixture.componentRef.setInput('shop', shop);
    await fixture.whenStable();
    fixture.detectChanges();

    expect((component as any).shopFormModel().name).toBe('Ocean Shop');
    expect((component as any).shopFormModel().description).toBe('Main warehouse shop');
    expect((component as any).shopFormModel().url).toBe('https://ocean-shop.example');
  });

  describe('logo', () => {
    const PNG_BASE64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
    const PNG_DATA_URL = `data:image/png;base64,${PNG_BASE64}`;
    const SHOP_LOGO = 'https://cdn.test/shop-logo.png';
    const SHOP: Shop = {
      id: 'shop-1',
      name: 'Ocean Shop',
      description: '',
      url: '',
      logo: SHOP_LOGO,
      createdAt: '',
    };

    const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const fileInput = (): HTMLInputElement =>
      root().querySelector('input[type="file"]') as HTMLInputElement;
    const preview = (): HTMLImageElement | null =>
      root().querySelector(`img[alt="${SHOPS_TEXTS.LOGO_PREVIEW_ALT}"]`);
    const removeButton = (): HTMLButtonElement | null =>
      root().querySelector(`button[aria-label="${SHOPS_TEXTS.LOGO_REMOVE_LABEL}"]`);

    const pickFiles = async (...files: File[]): Promise<void> => {
      const fileList = Object.assign([...files], {
        item: (index: number): File | null => files[index] ?? null,
      }) as unknown as FileList;
      const input = fileInput();
      Object.defineProperty(input, 'files', { value: fileList, configurable: true });
      const handler = vi.spyOn(component as any, 'onLogoSelected');
      input.dispatchEvent(new Event('change'));
      // wait for the async FileReader inside the handler, not a fixed delay (flaky under load)
      await handler.mock.results.at(-1)?.value;
      handler.mockRestore();
      await fixture.whenStable();
      fixture.detectChanges();
    };

    const pngFile = (name = 'logo.png'): File =>
      new File([Uint8Array.from(atob(PNG_BASE64), (char) => char.charCodeAt(0))], name, {
        type: 'image/png',
      });

    const setName = async (name = 'Ocean Shop'): Promise<void> => {
      (component as any).shopFormModel.set({ name, description: '', url: '' });
      await fixture.whenStable();
      fixture.detectChanges();
    };

    const confirmAndGetPayload = (): unknown => {
      const confirmedSpy = vi.fn();
      component.confirmed.subscribe(confirmedSpy);
      (component as any).onConfirm();
      return confirmedSpy.mock.calls[0]?.[0];
    };

    const openUpdate = async (shop: Shop = SHOP): Promise<void> => {
      fixture.componentRef.setInput('mode', 'update');
      fixture.componentRef.setInput('shop', shop);
      await fixture.whenStable();
      fixture.detectChanges();
    };

    it('has no logo field in create mode', () => {
      expect(fileInput()).toBeNull();
      expect(root().textContent).not.toContain(SHOPS_TEXTS.LOGO_LABEL);
      expect(root().textContent).not.toContain(SHOPS_TEXTS.LOGO_HINT);
      expect(preview()).toBeNull();
      expect(removeButton()).toBeNull();
    });

    it('does not send a logo when creating', async () => {
      await setName();

      expect(confirmAndGetPayload()).toEqual({ name: 'Ocean Shop' });
    });

    it('renders a labelled file field limited to the allowed image types in update mode', async () => {
      await openUpdate({ ...SHOP, logo: '' });

      expect(root().textContent).toContain(SHOPS_TEXTS.LOGO_LABEL);
      expect(root().textContent).toContain(SHOPS_TEXTS.LOGO_HINT);
      expect(fileInput().getAttribute('accept')).toBe(IMAGE_UPLOAD_ACCEPT);
      expect(preview()).toBeNull();
      expect(removeButton()).toBeNull();
    });

    it('shows a preview and a remove button for a picked image', async () => {
      await openUpdate({ ...SHOP, logo: '' });
      await pickFiles(pngFile());

      expect(preview()?.getAttribute('src')).toBe(PNG_DATA_URL);
      expect(removeButton()).not.toBeNull();
      expect(fileInput().value).toBe('');
    });

    it('ignores a file that is not an image', async () => {
      await openUpdate({ ...SHOP, logo: '' });
      await pickFiles(new File(['hello'], 'note.txt', { type: 'text/plain' }));

      expect(preview()).toBeNull();
      expect(removeButton()).toBeNull();
    });

    it('ignores an image over the size limit', async () => {
      await openUpdate({ ...SHOP, logo: '' });
      const big = new File(['x'], 'big.png', { type: 'image/png' });
      Object.defineProperty(big, 'size', { value: IMAGE_UPLOAD_MAX_FILE_SIZE_BYTES + 1 });

      await pickFiles(big);

      expect(preview()).toBeNull();
    });

    it('does nothing when the selection is empty', async () => {
      await openUpdate({ ...SHOP, logo: '' });
      await pickFiles();

      expect(preview()).toBeNull();
      expect((component as any).pendingLogo()).toBeNull();
    });

    it('drops a file whose content is not an image data URL', async () => {
      await openUpdate({ ...SHOP, logo: '' });
      vi.spyOn(FileReader.prototype, 'readAsDataURL').mockImplementation(function (
        this: FileReader,
      ) {
        Object.defineProperty(this, 'result', { value: 'data:text/plain;base64,AAAA' });
        this.onload?.(new ProgressEvent('load') as ProgressEvent<FileReader>);
      });

      await pickFiles(pngFile());

      expect(preview()).toBeNull();
      expect((component as any).pendingLogo()).toBeNull();
      vi.restoreAllMocks();
    });

    it('removes the picked logo', async () => {
      await openUpdate({ ...SHOP, logo: '' });
      await pickFiles(pngFile());

      removeButton()?.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(preview()).toBeNull();
      expect(removeButton()).toBeNull();
    });

    it('shows the current shop logo in update mode without a remove button', async () => {
      await openUpdate();

      expect(preview()?.getAttribute('src')).toBe(SHOP_LOGO);
      expect(removeButton()).toBeNull();
    });

    it('does not send the logo in update mode unless a new file is picked', async () => {
      await openUpdate();

      expect(confirmAndGetPayload()).toEqual({ name: 'Ocean Shop' });
    });

    it('sends the new logo in update mode and previews it over the current one', async () => {
      await openUpdate();
      await pickFiles(pngFile());

      expect(preview()?.getAttribute('src')).toBe(PNG_DATA_URL);
      expect(confirmAndGetPayload()).toEqual({ name: 'Ocean Shop', logo: PNG_DATA_URL });
    });

    it('falls back to the current shop logo after removing the new pick', async () => {
      await openUpdate();
      await pickFiles(pngFile());

      removeButton()?.click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(preview()?.getAttribute('src')).toBe(SHOP_LOGO);
      expect(removeButton()).toBeNull();
    });

    it('resets the picked logo when the modal closes', async () => {
      await openUpdate({ ...SHOP, logo: '' });
      await pickFiles(pngFile());

      fixture.componentRef.setInput('isOpen', false);
      await fixture.whenStable();
      fixture.componentRef.setInput('isOpen', true);
      await fixture.whenStable();
      fixture.detectChanges();

      expect((component as any).pendingLogo()).toBeNull();
      expect(preview()).toBeNull();
    });

    it('resets the picked logo when another shop is shown', async () => {
      await openUpdate();
      await pickFiles(pngFile());

      await openUpdate({ ...SHOP, id: 'shop-2', logo: '' });

      expect((component as any).pendingLogo()).toBeNull();
      expect(preview()).toBeNull();
    });
  });

  it('resets form when shop input is null', async () => {
    fixture.componentRef.setInput('shop', null);
    await fixture.whenStable();
    fixture.detectChanges();

    expect((component as any).shopFormModel().name).toBe('');
    expect((component as any).shopFormModel().description).toBe('');
    expect((component as any).shopFormModel().url).toBe('');
  });
});
