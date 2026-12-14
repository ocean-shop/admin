import { Component, input, output } from '@angular/core';
import { IMAGE_DATA_URL_PREFIX, IMAGE_UPLOAD_ACCEPT } from '@core/constants/image-upload.constants';
import {
  filterAllowedImageFiles,
  readFileAsDataUrl,
} from '@core/helpers/image-file/image-file.helper';
import {
  SHOP_SETTINGS_ICONS,
  SHOP_SETTINGS_LOGO_FIELD_ID,
  SHOP_SETTINGS_TEXTS,
} from '../../constants/shop-settings.constants';

@Component({
  selector: 'app-shop-logo-field',
  templateUrl: './shop-logo-field.html',
  styleUrl: './shop-logo-field.scss',
})
export class ShopLogoField {
  readonly logo = input<string>('');
  readonly canRemove = input<boolean>(false);

  readonly picked = output<string>();
  readonly removed = output<void>();

  protected readonly fieldId = SHOP_SETTINGS_LOGO_FIELD_ID;
  protected readonly accept = IMAGE_UPLOAD_ACCEPT;
  protected readonly textData = SHOP_SETTINGS_TEXTS;
  protected readonly icons = SHOP_SETTINGS_ICONS;

  protected async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement | null;
    const [file] = filterAllowedImageFiles(input?.files);
    if (file) {
      const dataUrl = await readFileAsDataUrl(file);
      if (dataUrl.startsWith(IMAGE_DATA_URL_PREFIX)) {
        this.picked.emit(dataUrl);
      }
    }

    if (input) {
      input.value = '';
    }
  }

  protected onRemove(): void {
    this.removed.emit();
  }
}
