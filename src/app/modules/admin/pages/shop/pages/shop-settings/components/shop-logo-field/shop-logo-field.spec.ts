import type { Mock } from 'vitest';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  IMAGE_UPLOAD_ACCEPT,
  IMAGE_UPLOAD_MAX_FILE_SIZE_BYTES,
} from '@core/constants/image-upload.constants';
import {
  SHOP_SETTINGS_LOGO_FIELD_ID,
  SHOP_SETTINGS_TEXTS,
} from '../../constants/shop-settings.constants';
import { ShopLogoField } from './shop-logo-field';

const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const PNG_DATA_URL = `data:image/png;base64,${PNG_BASE64}`;
const LOGO_URL = 'https://cdn.test/logo.png';

describe('ShopLogoField', () => {
  let fixture: ComponentFixture<ShopLogoField>;
  let component: ShopLogoField;
  let element: HTMLElement;
  let pickedSpy: Mock<(value: string) => void>;
  let deletedSpy: Mock<() => void>;
  let restoredSpy: Mock<() => void>;

  const fileInput = (): HTMLInputElement =>
    element.querySelector('input[type="file"]') as HTMLInputElement;
  const preview = (): HTMLImageElement | null =>
    element.querySelector(`img[alt="${SHOP_SETTINGS_TEXTS.LOGO_PREVIEW_ALT}"]`);
  const buttonByText = (text: string): HTMLButtonElement | null =>
    Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.includes(text),
    ) ?? null;
  const restoreButton = (): HTMLButtonElement | null =>
    element.querySelector(`button[aria-label="${SHOP_SETTINGS_TEXTS.LOGO_RESTORE_LABEL}"]`);
  const setInputs = async (logo: string, isChanged = false): Promise<void> => {
    fixture.componentRef.setInput('logo', logo);
    fixture.componentRef.setInput('isChanged', isChanged);
    await fixture.whenStable();
  };

  const pngFile = (): File =>
    new File([Uint8Array.from(atob(PNG_BASE64), (char) => char.charCodeAt(0))], 'logo.png', {
      type: 'image/png',
    });

  const pickFiles = async (...files: File[]): Promise<void> => {
    const fileList = Object.assign([...files], {
      item: (index: number): File | null => files[index] ?? null,
    }) as unknown as FileList;
    const input = fileInput();
    Object.defineProperty(input, 'files', { value: fileList, configurable: true });
    const handler = vi.spyOn(component as any, 'onFileSelected');
    input.dispatchEvent(new Event('change'));
    // wait for the async FileReader inside the handler, not a fixed delay (flaky under load)
    await handler.mock.results.at(-1)?.value;
    handler.mockRestore();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShopLogoField],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(ShopLogoField);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    pickedSpy = vi.fn<(value: string) => void>();
    deletedSpy = vi.fn<() => void>();
    restoredSpy = vi.fn<() => void>();
    component.picked.subscribe(pickedSpy);
    component.deleted.subscribe(deletedSpy);
    component.restored.subscribe(restoredSpy);
    await fixture.whenStable();
  });

  it('renders the hint and a file input limited to image types', () => {
    expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.LOGO_HINT);
    expect(fileInput().id).toBe(SHOP_SETTINGS_LOGO_FIELD_ID);
    expect(fileInput().getAttribute('accept')).toBe(IMAGE_UPLOAD_ACCEPT);
  });

  it('without a logo shows the default state, an upload button and nothing to delete', () => {
    expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.LOGO_STATE_DEFAULT);
    expect(preview()).toBeNull();
    expect(buttonByText(SHOP_SETTINGS_TEXTS.LOGO_UPLOAD_LABEL)).not.toBeNull();
    expect(buttonByText(SHOP_SETTINGS_TEXTS.LOGO_DELETE_LABEL)).toBeNull();
    expect(restoreButton()).toBeNull();
  });

  it('with a saved logo shows the preview, replace and delete, but no restore', async () => {
    await setInputs(LOGO_URL);

    expect(preview()?.getAttribute('src')).toBe(LOGO_URL);
    expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.LOGO_STATE_SAVED);
    expect(buttonByText(SHOP_SETTINGS_TEXTS.LOGO_REPLACE_LABEL)).not.toBeNull();
    expect(buttonByText(SHOP_SETTINGS_TEXTS.LOGO_UPLOAD_LABEL)).toBeNull();
    expect(buttonByText(SHOP_SETTINGS_TEXTS.LOGO_DELETE_LABEL)).not.toBeNull();
    expect(restoreButton()).toBeNull();
  });

  it('with a picked logo shows the pending state and the restore button', async () => {
    await setInputs(PNG_DATA_URL, true);

    expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.LOGO_STATE_PICKED);
    expect(restoreButton()).not.toBeNull();
  });

  it('with a deleted logo shows the deleted state, upload and restore', async () => {
    await setInputs('', true);

    expect(preview()).toBeNull();
    expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.LOGO_STATE_DELETED);
    expect(buttonByText(SHOP_SETTINGS_TEXTS.LOGO_UPLOAD_LABEL)).not.toBeNull();
    expect(buttonByText(SHOP_SETTINGS_TEXTS.LOGO_DELETE_LABEL)).toBeNull();
    expect(restoreButton()).not.toBeNull();
  });

  it('opens the file chooser from the upload button', () => {
    const clickSpy = vi.spyOn(fileInput(), 'click');

    buttonByText(SHOP_SETTINGS_TEXTS.LOGO_UPLOAD_LABEL)?.click();

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('emits deleted when the delete button is clicked', async () => {
    await setInputs(LOGO_URL);

    buttonByText(SHOP_SETTINGS_TEXTS.LOGO_DELETE_LABEL)?.click();

    expect(deletedSpy).toHaveBeenCalledTimes(1);
  });

  it('emits restored when the restore button is clicked', async () => {
    await setInputs('', true);

    restoreButton()?.click();

    expect(restoredSpy).toHaveBeenCalledTimes(1);
  });

  it('emits picked with the data URL for an image and clears the input', async () => {
    await pickFiles(pngFile());

    expect(pickedSpy).toHaveBeenCalledWith(PNG_DATA_URL);
    expect(fileInput().value).toBe('');
  });

  it('does not emit for a file that is not an image', async () => {
    await pickFiles(new File(['hello'], 'note.txt', { type: 'text/plain' }));

    expect(pickedSpy).not.toHaveBeenCalled();
  });

  it('does not emit for an image over the size limit', async () => {
    const big = new File(['x'], 'big.png', { type: 'image/png' });
    Object.defineProperty(big, 'size', { value: IMAGE_UPLOAD_MAX_FILE_SIZE_BYTES + 1 });

    await pickFiles(big);

    expect(pickedSpy).not.toHaveBeenCalled();
  });

  it('does not emit for an empty selection', async () => {
    await pickFiles();

    expect(pickedSpy).not.toHaveBeenCalled();
  });

  it('does not emit when the file content is not an image data URL', async () => {
    vi.spyOn(FileReader.prototype, 'readAsDataURL').mockImplementation(function (this: FileReader) {
      Object.defineProperty(this, 'result', { value: 'data:text/plain;base64,AAAA' });
      this.onload?.(new ProgressEvent('load') as ProgressEvent<FileReader>);
    });

    await pickFiles(pngFile());

    expect(pickedSpy).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });
});
