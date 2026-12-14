import { Component, computed, effect, input, output, signal } from '@angular/core';
import { form, pattern, required } from '@angular/forms/signals';
import { IMAGE_DATA_URL_PREFIX, IMAGE_UPLOAD_ACCEPT } from '@core/constants/image-upload.constants';
import {
  filterAllowedImageFiles,
  readFileAsDataUrl,
} from '@core/helpers/image-file/image-file.helper';
import { Input } from '@ui/input/input';
import { Modal } from '@ui/modal/modal';
import { Textarea } from '@ui/textarea/textarea';
import { Shop } from '../../models/shop.model';
import { ShopCreatePayload } from '../../models/shop-payload.model';
import { ShopFormData } from '../../models/shop-form.model';
import {
  SHOPS_DESCRIPTION_FIELD_ID,
  SHOPS_LOGO_FIELD_ID,
  SHOPS_LOGO_REMOVE_ICON,
  SHOPS_LOGO_UPLOAD_ICON,
  SHOPS_NAME_FIELD_ID,
  SHOPS_TEXTS,
  SHOPS_URL_FIELD_ID,
  SHOPS_URL_PATTERN,
} from '../../constants/shops.constants';
import { ShopModalModeEnum } from '../../models/shop-modal-mode.type';
import { ShopFormModalMode } from '../../models/shop-form-modal-mode.type';

@Component({
  selector: 'app-shops-form-modal',
  imports: [Modal, Input, Textarea],
  templateUrl: './shops-form-modal.html',
  styleUrl: './shops-form-modal.scss',
})
export class ShopsFormModal {
  readonly isOpen = input.required<boolean>();
  readonly mode = input.required<ShopFormModalMode>();
  readonly shop = input<Shop | null>(null);
  readonly confirmLoading = input<boolean>(false);

  readonly closed = output<void>();
  readonly confirmed = output<ShopCreatePayload>();

  protected readonly nameFieldId = SHOPS_NAME_FIELD_ID;
  protected readonly descriptionFieldId = SHOPS_DESCRIPTION_FIELD_ID;
  protected readonly urlFieldId = SHOPS_URL_FIELD_ID;
  protected readonly logoFieldId = SHOPS_LOGO_FIELD_ID;
  protected readonly logoAccept = IMAGE_UPLOAD_ACCEPT;
  protected readonly logoRemoveIcon = SHOPS_LOGO_REMOVE_ICON;
  protected readonly logoUploadIcon = SHOPS_LOGO_UPLOAD_ICON;
  protected readonly texts = SHOPS_TEXTS;

  protected readonly pendingLogo = signal<string | null>(null);
  protected readonly logoPreview = computed(() => this.pendingLogo() || this.shop()?.logo || '');
  protected readonly hasPendingLogo = computed(() => !!this.pendingLogo());

  protected readonly shopFormModel = signal<ShopFormData>({
    name: '',
    description: '',
    url: '',
  });

  protected readonly shopForm = form(this.shopFormModel, (schemaPath) => {
    required(schemaPath.name, { message: SHOPS_TEXTS.NAME_REQUIRED_MESSAGE });
    pattern(schemaPath.url, SHOPS_URL_PATTERN, { message: SHOPS_TEXTS.URL_INVALID_MESSAGE });
  });

  protected readonly title = computed(() =>
    this.mode() === ShopModalModeEnum.Create
      ? SHOPS_TEXTS.MODAL_CREATE_TITLE
      : SHOPS_TEXTS.MODAL_UPDATE_TITLE,
  );
  protected readonly confirmLabel = computed(() =>
    this.mode() === ShopModalModeEnum.Create
      ? SHOPS_TEXTS.MODAL_CREATE_CONFIRM_LABEL
      : SHOPS_TEXTS.MODAL_UPDATE_CONFIRM_LABEL,
  );
  protected readonly isLogoFieldVisible = computed(() => this.mode() === ShopModalModeEnum.Update);
  protected readonly isFormValid = computed(
    () =>
      this.shopForm.name().valid() &&
      this.shopForm.description().valid() &&
      this.shopForm.url().valid(),
  );

  constructor() {
    effect(() => {
      const shop = this.shop();
      if (shop) {
        this.prefillShopForm(shop);
      } else {
        this.resetShopForm();
      }
    });

    effect(() => {
      const isOpen = this.isOpen();
      if (!isOpen) {
        this.resetShopForm();
      }
    });
  }

  protected onClose(): void {
    if (this.confirmLoading()) {
      return;
    }

    this.closed.emit();
  }

  protected async onLogoSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement | null;
    const [file] = filterAllowedImageFiles(input?.files);
    if (!file) {
      this.clearInput(input);
      return;
    }

    const dataUrl = await readFileAsDataUrl(file);
    if (dataUrl.startsWith(IMAGE_DATA_URL_PREFIX) && this.isOpen()) {
      this.pendingLogo.set(dataUrl);
    }
    this.clearInput(input);
  }

  protected onLogoRemove(): void {
    this.pendingLogo.set(null);
  }

  protected onConfirm(): void {
    if (!this.isFormValid() || this.confirmLoading()) {
      return;
    }

    const payload = this.buildPayload();
    if (!payload) {
      return;
    }

    this.confirmed.emit(payload);
  }

  private buildPayload(): ShopCreatePayload | null {
    const name = this.shopForm.name().value()?.trim() ?? '';
    const description = this.shopForm.description().value()?.trim() ?? '';
    const url = this.shopForm.url().value()?.trim() ?? '';

    if (!name) {
      return null;
    }

    const logo = this.isLogoFieldVisible() ? this.pendingLogo() : null;

    return {
      name,
      ...(description ? { description } : {}),
      ...(url ? { url } : {}),
      ...(logo ? { logo } : {}),
    };
  }

  private clearInput(input: HTMLInputElement | null): void {
    if (input) {
      input.value = '';
    }
  }

  private prefillShopForm(shop: Shop): void {
    this.pendingLogo.set(null);
    this.shopFormModel.set({
      name: shop.name,
      description: shop.description || '',
      url: shop.url || '',
    });
  }

  private resetShopForm(): void {
    this.pendingLogo.set(null);
    this.shopForm().reset({
      name: '',
      description: '',
      url: '',
    });
  }
}
