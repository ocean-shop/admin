import { Component, computed, input, output } from '@angular/core';
import { IMAGE_DATA_URL_PREFIX, IMAGE_UPLOAD_ACCEPT } from '@core/constants/image-upload.constants';
import {
  filterAllowedImageFiles,
  readFileAsDataUrl,
} from '@core/helpers/image-file/image-file.helper';
import { Button } from '@ui/button/button';
import {
  SHOP_LOGO_STATE_MESSAGES,
  SHOP_SETTINGS_ICONS,
  SHOP_SETTINGS_LOGO_FIELD_ID,
  SHOP_SETTINGS_TEXTS,
} from '../../constants/shop-settings.constants';
import { resolveShopLogoState } from '../../helpers/shop-logo-state/shop-logo-state.helper';

@Component({
  selector: 'app-shop-logo-field',
  imports: [Button],
  templateUrl: './shop-logo-field.html',
  styleUrl: './shop-logo-field.scss',
})
export class ShopLogoField {
  /** Current form value: saved URL, picked data URL or '' (default storefront logo). */
  readonly logo = input<string>('');
  /** The value differs from the saved one. */
  readonly isChanged = input<boolean>(false);

  readonly picked = output<string>();
  /** Clear the logo so the storefront falls back to its default one. */
  readonly deleted = output<void>();
  /** Undo the pending change and go back to the saved logo. */
  readonly restored = output<void>();

  protected readonly fieldId = SHOP_SETTINGS_LOGO_FIELD_ID;
  protected readonly accept = IMAGE_UPLOAD_ACCEPT;
  protected readonly textData = SHOP_SETTINGS_TEXTS;
  protected readonly icons = SHOP_SETTINGS_ICONS;

  protected readonly stateMessage = computed(
    () => SHOP_LOGO_STATE_MESSAGES[resolveShopLogoState(this.logo(), this.isChanged())],
  );
  protected readonly uploadLabel = computed(() =>
    this.logo() ? SHOP_SETTINGS_TEXTS.LOGO_REPLACE_LABEL : SHOP_SETTINGS_TEXTS.LOGO_UPLOAD_LABEL,
  );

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

  protected onDelete(): void {
    this.deleted.emit();
  }

  protected onRestore(): void {
    this.restored.emit();
  }
}
