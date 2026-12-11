import {
  CONTENT_PATTERN_MESSAGES,
  CONTENT_VALIDATION_TEXTS,
} from '../../constants/content.constants';
import { ContentField } from '../../models/content-field.model';
import { ContentFormItem } from '../../models/content-form-value.model';
import { buildContentFormModel } from '../content-form-model/content-form-model.helper';
import { collectContentFormIssues } from './content-form-validation.helper';

const FIELDS: ContentField[] = [
  { kind: 'text', key: 'title', label: 'Title', maxLength: 5, required: true },
  { kind: 'url', key: 'link', label: 'Link', maxLength: 30 },
  { kind: 'email', key: 'email', label: 'Email', maxLength: 10 },
  {
    kind: 'icon',
    key: 'icon',
    label: 'Icon',
    options: [{ value: 'local_shipping', label: 'Доставка' }],
  },
  { kind: 'slug', key: 'slug', label: 'Slug', maxLength: 20 },
  { kind: 'number', key: 'count', label: 'Count', min: 1, max: 10 },
  { kind: 'boolean', key: 'flag', label: 'Flag', required: true },
  { kind: 'datetime', key: 'endsAt', label: 'Ends' },
  {
    kind: 'select',
    key: 'network',
    label: 'Network',
    options: [{ value: 'telegram', label: 'Telegram' }],
  },
  { kind: 'textList', key: 'lines', label: 'Lines', maxItems: 2, maxLength: 3 },
  {
    kind: 'list',
    key: 'items',
    label: 'Items',
    itemLabel: 'item',
    maxItems: 2,
    required: true,
    fields: [{ kind: 'text', key: 'q', label: 'Q', maxLength: 10, required: true }],
  },
  {
    kind: 'group',
    key: 'map',
    label: 'Map',
    fields: [{ kind: 'number', key: 'lat', label: 'Lat', min: -90, max: 90, required: true }],
  },
];

const VALID: ContentFormItem = {
  ...buildContentFormModel(FIELDS, null),
  title: 'Hi',
  items: [{ q: 'Why?' }],
  map: { lat: '50' },
};

const issuesFor = (overrides: ContentFormItem) =>
  collectContentFormIssues(FIELDS, { ...VALID, ...overrides });

describe('collectContentFormIssues', () => {
  it('accepts a valid model', () => {
    expect(collectContentFormIssues(FIELDS, VALID)).toEqual([]);
  });

  it('accepts filled-in valid optional fields', () => {
    expect(
      issuesFor({
        link: 'https://ocean.ua',
        email: 'a@b.ua',
        icon: 'local_shipping',
        slug: 'personal-data',
        count: '5',
        endsAt: '2026-12-31T21:30',
        network: 'telegram',
        lines: 'abc\nde',
      }),
    ).toEqual([]);
  });

  it('reports missing required fields with their paths', () => {
    expect(issuesFor({ title: '  ', items: [], map: { lat: '' } })).toEqual([
      { path: ['title'], message: CONTENT_VALIDATION_TEXTS.REQUIRED },
      { path: ['items'], message: CONTENT_VALIDATION_TEXTS.REQUIRED },
      { path: ['map', 'lat'], message: CONTENT_VALIDATION_TEXTS.REQUIRED },
    ]);
  });

  it('reports issues inside list items', () => {
    expect(issuesFor({ items: [{ q: 'ok' }, { q: '' }] })).toEqual([
      { path: ['items', 1, 'q'], message: CONTENT_VALIDATION_TEXTS.REQUIRED },
    ]);
  });

  it('reports a list over its limit', () => {
    expect(issuesFor({ items: [{ q: 'a' }, { q: 'b' }, { q: 'c' }] })).toEqual([
      { path: ['items'], message: `${CONTENT_VALIDATION_TEXTS.TOO_MANY_ITEMS} 2` },
    ]);
  });

  it.each([
    ['a too long text', { title: 'toolong' }, ['title'], `${CONTENT_VALIDATION_TEXTS.TOO_LONG} 5`],
    ['a javascript: link', { link: 'javascript:x' }, ['link'], CONTENT_PATTERN_MESSAGES.url],
    [
      'a too long email',
      { email: 'long@mail.ua' },
      ['email'],
      `${CONTENT_VALIDATION_TEXTS.TOO_LONG} 10`,
    ],
    ['an invalid email', { email: 'nope' }, ['email'], CONTENT_PATTERN_MESSAGES.email],
    [
      'an icon outside the list',
      { icon: 'rocket' },
      ['icon'],
      CONTENT_VALIDATION_TEXTS.INVALID_ICON,
    ],
    ['an invalid slug', { slug: 'Bad_Slug' }, ['slug'], CONTENT_PATTERN_MESSAGES.slug],
    ['a non-number', { count: 'abc' }, ['count'], CONTENT_VALIDATION_TEXTS.NOT_A_NUMBER],
    ['a number below min', { count: '0' }, ['count'], `${CONTENT_VALIDATION_TEXTS.TOO_SMALL} 1`],
    ['a number above max', { count: '11' }, ['count'], `${CONTENT_VALIDATION_TEXTS.TOO_LARGE} 10`],
    [
      'an invalid date',
      { endsAt: '2026-99-99T99:99' },
      ['endsAt'],
      CONTENT_VALIDATION_TEXTS.INVALID_DATETIME,
    ],
    [
      'an unknown option',
      { network: 'myspace' },
      ['network'],
      CONTENT_VALIDATION_TEXTS.INVALID_OPTION,
    ],
    [
      'too many lines',
      { lines: 'a\nb\nc' },
      ['lines'],
      `${CONTENT_VALIDATION_TEXTS.TOO_MANY_ITEMS} 2`,
    ],
    ['a too long line', { lines: 'a\nlong' }, ['lines'], `${CONTENT_VALIDATION_TEXTS.TOO_LONG} 3`],
  ])('reports %s', (_case, overrides, path, message) => {
    expect(issuesFor(overrides as ContentFormItem)).toEqual([{ path, message }]);
  });
});
