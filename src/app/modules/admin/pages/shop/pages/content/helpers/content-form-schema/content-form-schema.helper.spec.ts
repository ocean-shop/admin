import { provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FieldTree, form } from '@angular/forms/signals';
import { CONTENT_VALIDATION_TEXTS } from '../../constants/content.constants';
import { ContentField } from '../../models/content-field.model';
import { ContentFormItem } from '../../models/content-form-value.model';
import {
  applyContentFormValidators,
  buildContentFieldId,
  buildContentFieldViews,
  getContentChildField,
  resolveContentField,
} from './content-form-schema.helper';

const FIELDS: ContentField[] = [
  { kind: 'text', key: 'title', label: 'Title', maxLength: 10, required: true },
  {
    kind: 'list',
    key: 'items',
    label: 'Items',
    itemLabel: 'item',
    maxItems: 3,
    fields: [{ kind: 'text', key: 'q', label: 'Q', maxLength: 10, required: true }],
  },
];

const buildForm = (model: ContentFormItem, fields: ContentField[] = FIELDS) => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  const fieldsSignal = signal<readonly ContentField[]>(fields);

  return TestBed.runInInjectionContext(() => {
    const contentForm = form(signal(model), (root) =>
      applyContentFormValidators(root, fieldsSignal),
    );
    return { root: contentForm as unknown as FieldTree<unknown>, fieldsSignal };
  });
};

describe('content form schema helpers', () => {
  it('navigates to child fields by key and index', () => {
    const { root } = buildForm({ title: 'Hi', items: [{ q: 'a' }] });

    expect(getContentChildField(root, 'title')?.().value()).toBe('Hi');
    expect(resolveContentField(root, ['items', 0, 'q'])?.().value()).toBe('a');
    expect(resolveContentField(root, ['items', 5, 'q'])).toBeUndefined();
  });

  it('pairs schema fields with existing form fields', () => {
    const { root } = buildForm({ title: 'Hi', items: [] });

    const views = buildContentFieldViews(
      [...FIELDS, { kind: 'text', key: 'missing', label: 'M', maxLength: 1 }],
      root,
    );

    expect(views.map((view) => view.field.key)).toEqual(['title', 'items']);
  });

  it('builds input ids from the field path', () => {
    expect(buildContentFieldId('content-field-items', 0)).toBe('content-field-items-0');
    expect(buildContentFieldId('', 'title')).toBe('content-field-title');
  });

  it('puts validation errors on the fields they belong to', () => {
    const { root } = buildForm({ title: '', items: [{ q: 'ok' }, { q: '' }] });

    expect(root().invalid()).toBe(true);
    expect(getContentChildField(root, 'title')?.().errors()[0]?.message).toBe(
      CONTENT_VALIDATION_TEXTS.REQUIRED,
    );
    expect(resolveContentField(root, ['items', 1, 'q'])?.().errors()[0]?.message).toBe(
      CONTENT_VALIDATION_TEXTS.REQUIRED,
    );
    expect(resolveContentField(root, ['items', 0, 'q'])?.().errors()).toEqual([]);
  });

  it('re-validates when the schema arrives later', () => {
    const { root, fieldsSignal } = buildForm({ title: '' }, []);

    expect(root().invalid()).toBe(false);

    fieldsSignal.set(FIELDS);

    expect(root().invalid()).toBe(true);
  });
});
