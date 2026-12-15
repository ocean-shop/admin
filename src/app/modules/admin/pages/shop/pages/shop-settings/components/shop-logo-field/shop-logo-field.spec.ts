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
  let removedSpy: Mock<() => void>;

  const fileInput = (): HTMLInputElement =>
    element.querySelector('input[type="file"]') as HTMLInputElement;
  const preview = (): HTMLImageElement | null =>
    element.querySelector(`img[alt="${SHOP_SETTINGS_TEXTS.LOGO_PREVIEW_ALT}"]`);
  const removeButton = (): HTMLButtonElement | null =>
    element.querySelector(`button[aria-label="${SHOP_SETTINGS_TEXTS.LOGO_REMOVE_LABEL}"]`);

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
    removedSpy = vi.fn<() => void>();
    component.picked.subscribe(pickedSpy);
    component.removed.subscribe(removedSpy);
    await fixture.whenStable();
  });

  it('renders the dropzone, hint and a file input limited to image types', () => {
    expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.LOGO_PICK_LABEL);
    expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.LOGO_HINT);
    expect(fileInput().id).toBe(SHOP_SETTINGS_LOGO_FIELD_ID);
    expect(fileInput().getAttribute('accept')).toBe(IMAGE_UPLOAD_ACCEPT);
  });

  it('shows the empty message and no preview without a logo', () => {
    expect(element.textContent).toContain(SHOP_SETTINGS_TEXTS.LOGO_EMPTY_MESSAGE);
    expect(preview()).toBeNull();
  });

  it('shows the preview instead of the empty message when a logo is set', async () => {
    fixture.componentRef.setInput('logo', LOGO_URL);
    await fixture.whenStable();

    expect(preview()?.getAttribute('src')).toBe(LOGO_URL);
    expect(element.textContent).not.toContain(SHOP_SETTINGS_TEXTS.LOGO_EMPTY_MESSAGE);
  });

  it('shows the remove button only when canRemove is set', async () => {
    expect(removeButton()).toBeNull();

    fixture.componentRef.setInput('canRemove', true);
    await fixture.whenStable();

    expect(removeButton()).not.toBeNull();
  });

  it('emits removed when the remove button is clicked', async () => {
    fixture.componentRef.setInput('canRemove', true);
    await fixture.whenStable();

    removeButton()?.click();

    expect(removedSpy).toHaveBeenCalledTimes(1);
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
