import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FieldTree, form } from '@angular/forms/signals';
import {
  injectMutation,
  injectQuery,
  injectQueryClient,
} from '@tanstack/angular-query-experimental';
import { lastValueFrom, of, switchMap } from 'rxjs';
import { injectRouteParam } from '@core/helpers/route-param/route-param.helper';
import { ToasterService } from '@core/services/toaster/toaster.service';
import { ActionBar } from '@ui/action-bar/action-bar';
import { Badge } from '@ui/badge/badge';
import { Breadcrumbs } from '@ui/breadcrumbs/breadcrumbs';
import { Button } from '@ui/button/button';
import { ConfirmModal } from '@ui/confirm-modal/confirm-modal';
import { PageHeader } from '@ui/page-header/page-header';
import { PageLayout } from '@ui/page-layout/page-layout';
import { SectionCard } from '@ui/section-card/section-card';
import { StateMessage } from '@ui/state-message/state-message';
import { SHOP_QUERY_KEYS } from '../../../../constants/shop-query-keys.constants';
import { buildShopSectionPageBreadcrumbs } from '../../../../helpers/shop-breadcrumbs/shop-breadcrumbs.helper';
import { ContentFieldEditor } from '../../components/content-field-editor/content-field-editor';
import {
  CONTENT_EDITOR_STATUS_VIEWS,
  CONTENT_EDITOR_TEXTS,
  CONTENT_ICONS,
  CONTENT_SCHEMAS_STALE_TIME_MS,
  CONTENT_SECTION_PATH,
  CONTENT_STATUS_BADGES,
  CONTENT_TEXTS,
} from '../../constants/content.constants';
import {
  buildContentFormModel,
  buildContentPayload,
  isContentFormDirty,
} from '../../helpers/content-form-model/content-form-model.helper';
import {
  applyContentFormValidators,
  buildContentFieldViews,
} from '../../helpers/content-form-schema/content-form-schema.helper';
import { resolveContentEditorStatus } from '../../helpers/content-status/content-status.helper';
import { buildContentVariableViews } from '../../helpers/content-variables/content-variables.helper';
import { ContentField } from '../../models/content-field.model';
import { ContentPage } from '../../models/content-page.model';
import { ContentPageVariables } from '../../models/content-page-variables.model';
import { ContentSaveVariables } from '../../models/content-save-variables.model';
import { ContentService } from '../../services/content/content.service';

/**
 * Edits one content page. The form is built from the page schema the API
 * serves, so a new field or page needs no admin change. Saving stores a
 * draft; only publishing changes what the storefront shows.
 */
@Component({
  selector: 'app-content-editor',
  imports: [
    PageLayout,
    PageHeader,
    Breadcrumbs,
    StateMessage,
    SectionCard,
    Badge,
    Button,
    ActionBar,
    ConfirmModal,
    ContentFieldEditor,
  ],
  templateUrl: './content-editor.html',
  styleUrl: './content-editor.scss',
})
export class ContentEditor {
  private readonly contentService = inject(ContentService);
  private readonly toasterService = inject(ToasterService);
  private readonly queryClient = injectQueryClient();

  protected readonly textData = CONTENT_EDITOR_TEXTS;
  protected readonly texts = CONTENT_TEXTS;
  protected readonly icons = CONTENT_ICONS;

  protected readonly shopId = injectRouteParam('shopId');
  protected readonly pageKey = injectRouteParam('pageKey');

  protected readonly schemasQuery = injectQuery(() => ({
    queryKey: SHOP_QUERY_KEYS.contentSchemas(),
    staleTime: CONTENT_SCHEMAS_STALE_TIME_MS,
    queryFn: () => lastValueFrom(this.contentService.getSchemas()),
  }));

  protected readonly pageQuery = injectQuery(() => {
    const shopId = this.shopId();
    const pageKey = this.pageKey();
    return {
      queryKey:
        shopId && pageKey
          ? SHOP_QUERY_KEYS.contentPage(shopId, pageKey)
          : SHOP_QUERY_KEYS.disabled('content-page'),
      enabled: Boolean(shopId && pageKey),
      queryFn: () => lastValueFrom(this.contentService.getPage(shopId ?? '', pageKey ?? '')),
    };
  });

  protected readonly saveMutation = injectMutation(() => ({
    mutationFn: ({ shopId, pageKey, content, publishAfterSave }: ContentSaveVariables) =>
      lastValueFrom(
        this.contentService
          .saveDraft(shopId, pageKey, content)
          .pipe(
            switchMap((page) =>
              publishAfterSave ? this.contentService.publish(shopId, pageKey) : of(page),
            ),
          ),
      ),
  }));

  protected readonly publishMutation = injectMutation(() => ({
    mutationFn: ({ shopId, pageKey }: ContentPageVariables) =>
      lastValueFrom(this.contentService.publish(shopId, pageKey)),
  }));

  protected readonly discardMutation = injectMutation(() => ({
    mutationFn: ({ shopId, pageKey }: ContentPageVariables) =>
      lastValueFrom(this.contentService.discardDraft(shopId, pageKey)),
  }));

  protected readonly schema = computed(
    () => this.schemasQuery.data()?.find((schema) => schema.key === this.pageKey()) ?? null,
  );
  private readonly fields = computed<readonly ContentField[]>(() => this.schema()?.fields ?? []);

  protected readonly pageTitle = computed(() => this.schema()?.label ?? CONTENT_TEXTS.PAGE_TITLE);
  protected readonly storefrontPaths = computed(() => this.schema()?.paths.join(', ') ?? '');
  protected readonly variables = computed(() =>
    buildContentVariableViews(this.schema()?.variables),
  );
  protected readonly breadcrumbItems = computed(() =>
    buildShopSectionPageBreadcrumbs(
      this.shopId(),
      CONTENT_SECTION_PATH,
      CONTENT_TEXTS.PAGE_TITLE,
      this.pageTitle(),
    ),
  );

  /** Last saved draft; the form resets to it whenever the server data changes. */
  private readonly savedModel = computed(() =>
    buildContentFormModel(this.fields(), this.pageQuery.data()?.draft),
  );
  private readonly defaultsModel = computed(() =>
    buildContentFormModel(this.fields(), this.schema()?.defaults),
  );
  private readonly formModel = linkedSignal(() => this.savedModel());
  protected readonly contentForm = form(this.formModel, (root) =>
    applyContentFormValidators(root, this.fields),
  );
  protected readonly fieldViews = computed(() =>
    buildContentFieldViews(this.fields(), this.contentForm as unknown as FieldTree<unknown>),
  );

  protected readonly isShopContextReady = computed(() => Boolean(this.shopId() && this.pageKey()));
  protected readonly isLoading = computed(
    () =>
      this.isShopContextReady() && (this.schemasQuery.isPending() || this.pageQuery.isPending()),
  );
  protected readonly hasError = computed(
    () => this.schemasQuery.isError() || this.pageQuery.isError(),
  );
  protected readonly isPageMissing = computed(
    () => this.schemasQuery.isSuccess() && this.schema() === null,
  );
  protected readonly isReady = computed(
    () => Boolean(this.schema()) && Boolean(this.pageQuery.data()),
  );

  protected readonly pageStatus = computed(() => this.pageQuery.data()?.status ?? 'default');
  protected readonly statusBadge = computed(() => CONTENT_STATUS_BADGES[this.pageStatus()]);
  protected readonly isDirty = computed(() =>
    isContentFormDirty(this.fields(), this.formModel(), this.savedModel()),
  );
  protected readonly isInvalid = computed(() => this.contentForm().invalid());
  protected readonly status = computed(
    () =>
      CONTENT_EDITOR_STATUS_VIEWS[
        resolveContentEditorStatus(this.isInvalid(), this.isDirty(), this.pageStatus())
      ],
  );

  protected readonly isBusy = computed(
    () =>
      this.saveMutation.isPending() ||
      this.publishMutation.isPending() ||
      this.discardMutation.isPending(),
  );
  protected readonly canSave = computed(() => this.isDirty() && !this.isBusy());
  protected readonly canPublish = computed(
    () => !this.isBusy() && (this.isDirty() || this.pageStatus() === 'draft'),
  );
  protected readonly publishLabel = computed(() =>
    this.isDirty()
      ? CONTENT_EDITOR_TEXTS.SAVE_AND_PUBLISH_LABEL
      : CONTENT_EDITOR_TEXTS.PUBLISH_LABEL,
  );
  protected readonly canDiscardDraft = computed(
    () => this.pageStatus() === 'draft' && !this.isBusy(),
  );
  protected readonly isShowingDefaults = computed(
    () => !isContentFormDirty(this.fields(), this.formModel(), this.defaultsModel()),
  );
  protected readonly isDiscardModalOpen = signal(false);

  protected onResetToDefaults(): void {
    this.formModel.set(this.defaultsModel());
  }

  protected onDiscardChanges(): void {
    this.formModel.set(this.savedModel());
  }

  protected onSave(): void {
    this.saveDraft(false);
  }

  protected onPublish(): void {
    if (this.isDirty()) {
      this.saveDraft(true);
      return;
    }

    const variables = this.resolveVariables();
    if (!variables || !this.canPublish()) {
      return;
    }

    this.publishMutation.mutate(variables, {
      onSuccess: (page) =>
        this.applyPage(
          variables,
          page,
          CONTENT_EDITOR_TEXTS.PUBLISH_SUCCESS_TITLE,
          CONTENT_EDITOR_TEXTS.PUBLISH_SUCCESS_MESSAGE,
        ),
    });
  }

  protected openDiscardModal(): void {
    this.isDiscardModalOpen.set(true);
  }

  protected closeDiscardModal(): void {
    this.isDiscardModalOpen.set(false);
  }

  protected onDiscardDraft(): void {
    const variables = this.resolveVariables();
    if (!variables || !this.canDiscardDraft()) {
      return;
    }

    this.discardMutation.mutate(variables, {
      onSuccess: (page) => {
        this.isDiscardModalOpen.set(false);
        this.applyPage(variables, page, CONTENT_EDITOR_TEXTS.DISCARD_SUCCESS_TITLE);
      },
    });
  }

  private saveDraft(publishAfterSave: boolean): void {
    const variables = this.resolveVariables();
    if (!variables || !this.canSave()) {
      return;
    }

    if (this.isInvalid()) {
      // Untouched fields hide their errors; show every one before refusing.
      this.contentForm().markAsTouched();
      return;
    }

    const content = buildContentPayload(this.fields(), this.formModel());

    this.saveMutation.mutate(
      { ...variables, content, publishAfterSave },
      {
        onSuccess: (page) =>
          publishAfterSave
            ? this.applyPage(
                variables,
                page,
                CONTENT_EDITOR_TEXTS.PUBLISH_SUCCESS_TITLE,
                CONTENT_EDITOR_TEXTS.PUBLISH_SUCCESS_MESSAGE,
              )
            : this.applyPage(variables, page, CONTENT_EDITOR_TEXTS.SAVE_SUCCESS_TITLE),
      },
    );
  }

  private resolveVariables(): ContentPageVariables | null {
    const shopId = this.shopId();
    const pageKey = this.pageKey();
    return shopId && pageKey ? { shopId, pageKey } : null;
  }

  private applyPage(
    { shopId, pageKey }: ContentPageVariables,
    page: ContentPage,
    title: string,
    message?: string,
  ): void {
    this.queryClient.setQueryData(SHOP_QUERY_KEYS.contentPage(shopId, pageKey), page);
    this.toasterService.success(title, message);
    void this.queryClient.invalidateQueries({ queryKey: SHOP_QUERY_KEYS.contentPages(shopId) });
  }
}
