import { Component, computed, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FieldTree, form } from '@angular/forms/signals';
import { CONTENT_FIELD_TEXTS, CONTENT_VALIDATION_TEXTS } from '../../constants/content.constants';
import {
  applyContentFormValidators,
  buildContentFieldViews,
} from '../../helpers/content-form-schema/content-form-schema.helper';
import { ContentField } from '../../models/content-field.model';
import { ContentFormItem } from '../../models/content-form-value.model';
import { ContentFieldEditor } from './content-field-editor';

const FIELDS: ContentField[] = [
  { kind: 'text', key: 'title', label: 'Title', maxLength: 50, required: true, hint: 'Main' },
  { kind: 'text', key: 'lead', label: 'Lead', maxLength: 500, multiline: true },
  {
    kind: 'icon',
    key: 'icon',
    label: 'Icon',
    options: [
      { value: 'verified', label: 'Перевірено' },
      { value: 'local_shipping', label: 'Доставка' },
    ],
  },
  { kind: 'boolean', key: 'featured', label: 'Featured' },
  {
    kind: 'select',
    key: 'network',
    label: 'Network',
    options: [{ value: 'telegram', label: 'Telegram' }],
  },
  {
    kind: 'group',
    key: 'map',
    label: 'Map',
    fields: [{ kind: 'text', key: 'city', label: 'City', maxLength: 20 }],
  },
  {
    kind: 'list',
    key: 'items',
    label: 'Questions',
    itemLabel: 'питання',
    maxItems: 2,
    required: true,
    fields: [{ kind: 'text', key: 'q', label: 'Question', maxLength: 50 }],
  },
];

const INITIAL: ContentFormItem = {
  title: 'Hello',
  lead: 'Lead text',
  icon: 'verified',
  featured: false,
  network: '',
  map: { city: 'Kyiv' },
  items: [{ q: 'First' }],
};

@Component({
  imports: [ContentFieldEditor],
  template: `@for (view of views(); track view.field.key) {
    <app-content-field-editor [field]="view.field" [control]="view.control" />
  }`,
})
class ContentFieldEditorHost {
  readonly model = signal<ContentFormItem>(structuredClone(INITIAL));
  readonly contentForm = form(this.model, (root) =>
    applyContentFormValidators(root, signal<readonly ContentField[]>(FIELDS)),
  );
  readonly views = computed(() =>
    buildContentFieldViews(FIELDS, this.contentForm as unknown as FieldTree<unknown>),
  );
}

describe('ContentFieldEditor', () => {
  let fixture: ComponentFixture<ContentFieldEditorHost>;
  let host: ContentFieldEditorHost;
  let element: HTMLElement;

  const buttonsByText = (text: string): HTMLButtonElement[] =>
    Array.from(element.querySelectorAll('button')).filter((button) =>
      button.textContent?.includes(text),
    );

  /** JSON round trip drops the identity symbol Signal Forms attaches to array items. */
  const items = (): ContentFormItem[] => JSON.parse(JSON.stringify(host.model()['items']));

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ContentFieldEditorHost],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(ContentFieldEditorHost);
    host = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
  });

  it('renders inputs with path-based ids, labels and hints', () => {
    const title = element.querySelector('#content-field-title') as HTMLInputElement;

    expect(title.value).toBe('Hello');
    expect(element.textContent).toContain(`Title ${CONTENT_FIELD_TEXTS.REQUIRED_MARK}`);
    expect(element.textContent).toContain('Main');
    expect(element.querySelector('textarea#content-field-lead')).not.toBeNull();
    expect(element.querySelector('#content-field-map-city')).not.toBeNull();
    expect(element.querySelector('#content-field-items-0-q')).not.toBeNull();
  });

  it('writes typed values to the form model', async () => {
    const title = element.querySelector('#content-field-title') as HTMLInputElement;
    title.value = 'Updated';
    title.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(host.model()['title']).toBe('Updated');
  });

  it('renders icon fields as a picker of the allowed icons', () => {
    const picker = element.querySelector('app-content-icon-picker') as HTMLElement;

    expect(picker.querySelectorAll('input[type="radio"]')).toHaveLength(2);
    expect((picker.querySelector('#content-field-icon-verified') as HTMLInputElement).checked).toBe(
      true,
    );
  });

  it('writes the picked icon to the form model', async () => {
    (element.querySelector('#content-field-icon-local_shipping') as HTMLInputElement).click();
    await fixture.whenStable();

    expect(host.model()['icon']).toBe('local_shipping');
  });

  it('binds booleans to a switch', async () => {
    (element.querySelector('#content-field-featured') as HTMLInputElement).click();
    await fixture.whenStable();

    expect(host.model()['featured']).toBe(true);
  });

  it('renders the select with an empty choice for optional fields', () => {
    expect(element.querySelector('app-dropdown')?.textContent).toContain(
      CONTENT_FIELD_TEXTS.SELECT_EMPTY_OPTION,
    );
  });

  it('adds list items up to the limit', async () => {
    buttonsByText(CONTENT_FIELD_TEXTS.ADD_ITEM_PREFIX)[0].click();
    await fixture.whenStable();

    expect(items()).toEqual([{ q: 'First' }, { q: '' }]);
    expect(element.querySelector('#content-field-items-1-q')).not.toBeNull();
    expect(buttonsByText(CONTENT_FIELD_TEXTS.ADD_ITEM_PREFIX)[0].disabled).toBe(true);

    buttonsByText(CONTENT_FIELD_TEXTS.ADD_ITEM_PREFIX)[0].click();
    await fixture.whenStable();

    expect(items()).toHaveLength(2);
  });

  it('moves list items and disables impossible moves', async () => {
    host.model.update((model) => ({ ...model, items: [{ q: 'First' }, { q: 'Second' }] }));
    await fixture.whenStable();

    expect(buttonsByText(CONTENT_FIELD_TEXTS.MOVE_UP_LABEL)[0].disabled).toBe(true);
    expect(buttonsByText(CONTENT_FIELD_TEXTS.MOVE_DOWN_LABEL)[1].disabled).toBe(true);

    buttonsByText(CONTENT_FIELD_TEXTS.MOVE_DOWN_LABEL)[0].click();
    await fixture.whenStable();

    expect(items()).toEqual([{ q: 'Second' }, { q: 'First' }]);
    expect((element.querySelector('#content-field-items-0-q') as HTMLInputElement).value).toBe(
      'Second',
    );

    buttonsByText(CONTENT_FIELD_TEXTS.MOVE_UP_LABEL)[1].click();
    await fixture.whenStable();

    expect(items()).toEqual([{ q: 'First' }, { q: 'Second' }]);
  });

  it('removes items and shows the empty and required states', async () => {
    buttonsByText(CONTENT_FIELD_TEXTS.REMOVE_ITEM_LABEL)[0].click();
    await fixture.whenStable();

    expect(items()).toEqual([]);
    expect(element.textContent).toContain(CONTENT_FIELD_TEXTS.EMPTY_LIST);
    expect(element.textContent).toContain(CONTENT_VALIDATION_TEXTS.REQUIRED);
  });

  it('shows the field error once the input is touched', async () => {
    const title = element.querySelector('#content-field-title') as HTMLInputElement;
    title.value = '';
    title.dispatchEvent(new Event('input'));
    title.dispatchEvent(new Event('blur'));
    await fixture.whenStable();

    expect(element.querySelector('.admin-field-error')?.textContent).toContain(
      CONTENT_VALIDATION_TEXTS.REQUIRED,
    );
  });
});
