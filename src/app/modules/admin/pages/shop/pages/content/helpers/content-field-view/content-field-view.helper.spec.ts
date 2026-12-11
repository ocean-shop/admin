import {
  CONTENT_FIELD_TEXTS,
  CONTENT_LONG_TEXTAREA_ROWS,
  CONTENT_TEXTAREA_ROWS,
} from '../../constants/content.constants';
import { ContentField } from '../../models/content-field.model';
import {
  buildContentFieldHint,
  buildContentFieldLabel,
  buildContentSelectOptions,
  resolveContentEditorKind,
  resolveContentInputType,
  resolveContentTextareaRows,
} from './content-field-view.helper';

const text = (overrides: Partial<ContentField> = {}): ContentField =>
  ({ kind: 'text', key: 'title', label: 'Title', maxLength: 100, ...overrides }) as ContentField;

const select = (required = false): ContentField => ({
  kind: 'select',
  key: 'network',
  label: 'Network',
  required,
  options: [{ value: 'telegram', label: 'Telegram' }],
});

describe('content field view helpers', () => {
  it.each<[ContentField, string]>([
    [{ kind: 'boolean', key: 'b', label: 'B' }, 'switch'],
    [select(), 'select'],
    [{ kind: 'icon', key: 'icon', label: 'I', options: [] }, 'icon'],
    [{ kind: 'list', key: 'l', label: 'L', itemLabel: 'i', maxItems: 1, fields: [] }, 'list'],
    [{ kind: 'group', key: 'g', label: 'G', fields: [] }, 'group'],
    [{ kind: 'textList', key: 't', label: 'T', maxItems: 1, maxLength: 1 }, 'textarea'],
    [text({ multiline: true } as Partial<ContentField>), 'textarea'],
    [text(), 'input'],
    [{ kind: 'url', key: 'u', label: 'U', maxLength: 1 }, 'input'],
  ])('renders %o as %s', (field, kind) => {
    expect(resolveContentEditorKind(field)).toBe(kind);
  });

  it('picks the native input type', () => {
    expect(resolveContentInputType({ kind: 'url', key: 'u', label: 'U', maxLength: 1 })).toBe(
      'url',
    );
    expect(resolveContentInputType({ kind: 'email', key: 'e', label: 'E', maxLength: 1 })).toBe(
      'email',
    );
    expect(resolveContentInputType({ kind: 'datetime', key: 'd', label: 'D' })).toBe(
      'datetime-local',
    );
    expect(resolveContentInputType(text())).toBe('text');
  });

  it('gives long document sections a taller textarea', () => {
    expect(resolveContentTextareaRows(text({ maxLength: 10_000 } as Partial<ContentField>))).toBe(
      CONTENT_LONG_TEXTAREA_ROWS,
    );
    expect(resolveContentTextareaRows(text())).toBe(CONTENT_TEXTAREA_ROWS);
  });

  it('marks required labels', () => {
    expect(buildContentFieldLabel(text({ required: true }))).toBe(
      `Title ${CONTENT_FIELD_TEXTS.REQUIRED_MARK}`,
    );
    expect(buildContentFieldLabel(text())).toBe('Title');
  });

  it('joins the schema hint with the text list hint', () => {
    expect(
      buildContentFieldHint({
        kind: 'textList',
        key: 't',
        label: 'T',
        hint: 'Bullet points',
        maxItems: 1,
        maxLength: 1,
      }),
    ).toBe(`Bullet points. ${CONTENT_FIELD_TEXTS.TEXT_LIST_HINT}`);
    expect(buildContentFieldHint(text())).toBe('');
  });

  it('adds an empty option to optional selects only', () => {
    expect(buildContentSelectOptions(select())).toEqual([
      { value: '', label: CONTENT_FIELD_TEXTS.SELECT_EMPTY_OPTION },
      { value: 'telegram', label: 'Telegram' },
    ]);
    expect(buildContentSelectOptions(select(true))).toEqual([
      { value: 'telegram', label: 'Telegram' },
    ]);
    expect(buildContentSelectOptions(text())).toEqual([]);
  });
});
