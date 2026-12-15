import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { ToasterService } from '@core/services/toaster/toaster.service';
import { flushQueries } from '@testing/flush-async';
import { provideTestQueryClient } from '@testing/query-client-test.provider';
import {
  CONTENT_EDITOR_STATUS_VIEWS,
  CONTENT_EDITOR_TEXTS,
  CONTENT_STATUS_BADGES,
  CONTENT_TEXTS,
} from '../../constants/content.constants';
import { ContentPage } from '../../models/content-page.model';
import { ContentSchema } from '../../models/content-schema.model';
import { ContentService } from '../../services/content/content.service';
import { ContentEditor } from './content-editor';

const FAQ_SCHEMA: ContentSchema = {
  key: 'faq',
  label: 'Часті запитання',
  paths: ['/faq'],
  fields: [
    { kind: 'text', key: 'title', label: 'Заголовок', maxLength: 100, required: true },
    {
      kind: 'list',
      key: 'items',
      label: 'Запитання',
      itemLabel: 'запитання',
      maxItems: 10,
      fields: [{ kind: 'text', key: 'question', label: 'Запитання', maxLength: 100 }],
    },
  ],
  defaults: { title: 'Стандартний FAQ', items: [{ question: 'Як?' }] },
};

const EMAIL_SCHEMA: ContentSchema = {
  key: 'email-otp-code',
  label: 'Лист: код підтвердження',
  group: 'email',
  paths: [],
  variables: [{ key: 'expiresInMinutes', label: 'скільки хвилин дійсний код' }],
  fields: [{ kind: 'text', key: 'title', label: 'Заголовок', maxLength: 100, required: true }],
  defaults: { title: 'Код підтвердження' },
};

const buildPage = (overrides: Partial<ContentPage> = {}): ContentPage => ({
  key: 'faq',
  label: 'Часті запитання',
  status: 'published',
  publishedAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  draft: { title: 'FAQ', items: [{ question: 'Коли?' }] },
  published: { title: 'FAQ', items: [{ question: 'Коли?' }] },
  ...overrides,
});

describe('ContentEditor', () => {
  let fixture: ComponentFixture<ContentEditor>;
  let component: any;
  let element: HTMLElement;
  let mockService: {
    getSchemas: ReturnType<typeof vi.fn>;
    getPage: ReturnType<typeof vi.fn>;
    saveDraft: ReturnType<typeof vi.fn>;
    publish: ReturnType<typeof vi.fn>;
    discardDraft: ReturnType<typeof vi.fn>;
  };
  let mockToaster: { success: ReturnType<typeof vi.fn> };

  const setup = async (pageKey = 'faq') => {
    const params = { shopId: 'shop-1', pageKey };

    await TestBed.configureTestingModule({
      imports: [ContentEditor],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        ...provideTestQueryClient(),
        { provide: ContentService, useValue: mockService },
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

    fixture = TestBed.createComponent(ContentEditor);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    await flushQueries(fixture);
  };

  const buttonByText = (text: string): HTMLButtonElement =>
    Array.from(element.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === text || button.textContent?.includes(text),
    ) as HTMLButtonElement;

  const setTitle = async (value: string): Promise<void> => {
    component.formModel.update((model: any) => ({ ...model, title: value }));
    await fixture.whenStable();
  };

  beforeEach(() => {
    mockService = {
      getSchemas: vi.fn(() => of([FAQ_SCHEMA])),
      getPage: vi.fn(() => of(buildPage())),
      saveDraft: vi.fn((_shopId: string, _key: string, content: Record<string, unknown>) =>
        of(buildPage({ status: 'draft', draft: content })),
      ),
      publish: vi.fn(() => of(buildPage({ draft: { title: 'New' }, published: { title: 'New' } }))),
      discardDraft: vi.fn(() => of(buildPage())),
    };
    mockToaster = { success: vi.fn() };
  });

  it('loads the schema and the draft into a clean form', async () => {
    await setup();

    expect(mockService.getPage).toHaveBeenCalledWith('shop-1', 'faq');
    expect(element.querySelector('h1')?.textContent).toContain('Часті запитання');
    expect(element.textContent).toContain(CONTENT_STATUS_BADGES.published.label);
    expect(element.textContent).toContain('/faq');
    expect((element.querySelector('#content-field-title') as HTMLInputElement).value).toBe('FAQ');
    expect(element.querySelector('#content-field-items-0-question')).not.toBeNull();
    expect(component.status()).toEqual(CONTENT_EDITOR_STATUS_VIEWS.published);
    expect(buttonByText(CONTENT_EDITOR_TEXTS.SAVE_LABEL).disabled).toBe(true);
    expect(buttonByText(CONTENT_EDITOR_TEXTS.PUBLISH_LABEL).disabled).toBe(true);
    expect(buttonByText(CONTENT_EDITOR_TEXTS.DISCARD_DRAFT_LABEL).disabled).toBe(true);
  });

  it('does not list variables for a storefront page', async () => {
    await setup();

    expect(element.querySelector('.content-editor-variables')).toBeNull();
  });

  it('lists the email variables and hides the storefront paths for an email', async () => {
    mockService.getSchemas.mockReturnValue(of([FAQ_SCHEMA, EMAIL_SCHEMA]));
    mockService.getPage.mockReturnValue(
      of(buildPage({ key: 'email-otp-code', draft: { title: 'Код' }, published: null })),
    );
    await setup('email-otp-code');

    const variables = element.querySelector('.content-editor-variables');

    expect(variables?.textContent).toContain(CONTENT_EDITOR_TEXTS.VARIABLES_TITLE);
    expect(variables?.textContent).toContain('{expiresInMinutes}');
    expect(variables?.textContent).toContain('скільки хвилин дійсний код');
    expect(element.querySelector('.content-editor-paths')).toBeNull();
  });

  it('reports an unknown page', async () => {
    await setup('unknown');

    expect(element.textContent).toContain(CONTENT_EDITOR_TEXTS.PAGE_NOT_FOUND_MESSAGE);
    expect(element.querySelector('app-action-bar')).toBeNull();
  });

  it('shows the error message when loading fails', async () => {
    mockService.getPage.mockReturnValue(throwError(() => new Error('fail')));
    await setup();

    expect(element.textContent).toContain(CONTENT_TEXTS.LOAD_ERROR_MESSAGE);
    expect(element.querySelector('app-action-bar')).toBeNull();
  });

  it('tracks unsaved changes and discards them', async () => {
    await setup();

    await setTitle('Новий заголовок');

    expect(component.status()).toEqual(CONTENT_EDITOR_STATUS_VIEWS.dirty);
    expect(buttonByText(CONTENT_EDITOR_TEXTS.SAVE_AND_PUBLISH_LABEL).disabled).toBe(false);

    buttonByText(CONTENT_EDITOR_TEXTS.DISCARD_LABEL).click();
    await fixture.whenStable();

    expect(component.formModel().title).toBe('FAQ');
    expect(component.status()).toEqual(CONTENT_EDITOR_STATUS_VIEWS.published);
  });

  it('refuses to save an invalid form and reveals the errors', async () => {
    await setup();
    await setTitle('   x');
    await setTitle('');

    expect(component.status()).toEqual(CONTENT_EDITOR_STATUS_VIEWS.invalid);

    buttonByText(CONTENT_EDITOR_TEXTS.SAVE_LABEL).click();
    await fixture.whenStable();

    expect(mockService.saveDraft).not.toHaveBeenCalled();
    expect(element.querySelector('.admin-field-error')).not.toBeNull();
  });

  it('saves the draft and resets the form to the saved state', async () => {
    await setup();
    await setTitle('  Оновлений FAQ  ');
    // The list refetch after saving must see the new draft too.
    mockService.getPage.mockReturnValue(
      of(
        buildPage({
          status: 'draft',
          draft: { title: 'Оновлений FAQ', items: [{ question: 'Коли?' }] },
        }),
      ),
    );

    buttonByText(CONTENT_EDITOR_TEXTS.SAVE_LABEL).click();
    await flushQueries(fixture);

    expect(mockService.saveDraft).toHaveBeenCalledWith('shop-1', 'faq', {
      title: 'Оновлений FAQ',
      items: [{ question: 'Коли?' }],
    });
    expect(mockService.publish).not.toHaveBeenCalled();
    expect(mockToaster.success).toHaveBeenCalledWith(
      CONTENT_EDITOR_TEXTS.SAVE_SUCCESS_TITLE,
      undefined,
    );
    expect(component.isDirty()).toBe(false);
    expect(component.status()).toEqual(CONTENT_EDITOR_STATUS_VIEWS.draft);
  });

  it('saves and publishes in one step', async () => {
    await setup();
    await setTitle('New');

    buttonByText(CONTENT_EDITOR_TEXTS.SAVE_AND_PUBLISH_LABEL).click();
    await flushQueries(fixture);

    expect(mockService.saveDraft).toHaveBeenCalled();
    expect(mockService.publish).toHaveBeenCalledWith('shop-1', 'faq');
    expect(mockToaster.success).toHaveBeenCalledWith(
      CONTENT_EDITOR_TEXTS.PUBLISH_SUCCESS_TITLE,
      CONTENT_EDITOR_TEXTS.PUBLISH_SUCCESS_MESSAGE,
    );
  });

  it('publishes a saved draft without saving again', async () => {
    mockService.getPage.mockReturnValue(of(buildPage({ status: 'draft' })));
    await setup();

    expect(component.status()).toEqual(CONTENT_EDITOR_STATUS_VIEWS.draft);

    buttonByText(CONTENT_EDITOR_TEXTS.PUBLISH_LABEL).click();
    await flushQueries(fixture);

    expect(mockService.saveDraft).not.toHaveBeenCalled();
    expect(mockService.publish).toHaveBeenCalledWith('shop-1', 'faq');
  });

  it('restores the default texts into the form', async () => {
    await setup();

    buttonByText(CONTENT_EDITOR_TEXTS.RESET_TO_DEFAULTS_LABEL).click();
    await fixture.whenStable();

    // JSON round trip drops the identity symbol Signal Forms attaches to array items.
    expect(JSON.parse(JSON.stringify(component.formModel()))).toEqual({
      title: 'Стандартний FAQ',
      items: [{ question: 'Як?' }],
    });
    expect(component.isDirty()).toBe(true);
    expect(buttonByText(CONTENT_EDITOR_TEXTS.RESET_TO_DEFAULTS_LABEL).disabled).toBe(true);
  });

  it('deletes the draft after confirmation', async () => {
    mockService.getPage.mockReturnValue(of(buildPage({ status: 'draft' })));
    await setup();

    buttonByText(CONTENT_EDITOR_TEXTS.DISCARD_DRAFT_LABEL).click();
    await fixture.whenStable();

    expect(component.isDiscardModalOpen()).toBe(true);

    component.onDiscardDraft();
    await flushQueries(fixture);

    expect(mockService.discardDraft).toHaveBeenCalledWith('shop-1', 'faq');
    expect(component.isDiscardModalOpen()).toBe(false);
    expect(mockToaster.success).toHaveBeenCalledWith(
      CONTENT_EDITOR_TEXTS.DISCARD_SUCCESS_TITLE,
      undefined,
    );
  });

  it('closes the discard modal without deleting', async () => {
    mockService.getPage.mockReturnValue(of(buildPage({ status: 'draft' })));
    await setup();

    component.openDiscardModal();
    component.closeDiscardModal();

    expect(component.isDiscardModalOpen()).toBe(false);
    expect(mockService.discardDraft).not.toHaveBeenCalled();
  });

  it('ignores publish and discard when there is nothing to do', async () => {
    await setup();

    component.onPublish();
    component.onDiscardDraft();
    await flushQueries(fixture);

    expect(mockService.publish).not.toHaveBeenCalled();
    expect(mockService.discardDraft).not.toHaveBeenCalled();
  });
});
