import { ContentField } from '../../models/content-field.model';
import {
  buildContentFormModel,
  buildContentPayload,
  buildEmptyContentFormItem,
  fromDateTimeLocal,
  isContentFormDirty,
  moveContentItem,
  splitTextList,
  toDateTimeLocal,
} from './content-form-model.helper';

const FIELDS: ContentField[] = [
  { kind: 'text', key: 'title', label: 'Title', maxLength: 50 },
  { kind: 'number', key: 'threshold', label: 'Threshold', min: 0, max: 10 },
  { kind: 'boolean', key: 'featured', label: 'Featured' },
  { kind: 'datetime', key: 'endsAt', label: 'Ends' },
  {
    kind: 'select',
    key: 'network',
    label: 'Network',
    options: [{ value: 'telegram', label: 'Telegram' }],
  },
  { kind: 'textList', key: 'lines', label: 'Lines', maxItems: 5, maxLength: 20 },
  {
    kind: 'list',
    key: 'items',
    label: 'Items',
    itemLabel: 'item',
    maxItems: 5,
    fields: [{ kind: 'text', key: 'q', label: 'Q', maxLength: 20 }],
  },
  {
    kind: 'group',
    key: 'map',
    label: 'Map',
    fields: [{ kind: 'number', key: 'lat', label: 'Lat', min: -90, max: 90 }],
  },
];

describe('content form model helpers', () => {
  describe('toDateTimeLocal / fromDateTimeLocal', () => {
    it('round-trips a date through the local input format', () => {
      const local = toDateTimeLocal('2026-12-31T21:30:00.000Z');

      expect(local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
      expect(fromDateTimeLocal(local)).toBe('2026-12-31T21:30:00.000Z');
    });

    it('returns an empty string for missing or invalid values', () => {
      expect(toDateTimeLocal(null)).toBe('');
      expect(toDateTimeLocal('not a date')).toBe('');
      expect(fromDateTimeLocal('2026-12')).toBe('');
      expect(fromDateTimeLocal('2026-99-99T99:99')).toBe('');
    });
  });

  it('splits a text list into trimmed non-empty lines', () => {
    expect(splitTextList(' a \n\n b \n ')).toEqual(['a', 'b']);
  });

  describe('buildContentFormModel', () => {
    it('maps a document to a form model with every field present', () => {
      const model = buildContentFormModel(FIELDS, {
        title: 'Hello',
        threshold: 3,
        featured: true,
        network: 'telegram',
        lines: ['a', 'b'],
        items: [{ q: 'Why?', extra: 'dropped' }, 'not an item'],
        map: { lat: 50.4 },
        unknown: 'dropped',
      });

      expect(model).toEqual({
        title: 'Hello',
        threshold: '3',
        featured: true,
        endsAt: '',
        network: 'telegram',
        lines: 'a\nb',
        items: [{ q: 'Why?' }, { q: '' }],
        map: { lat: '50.4' },
      });
    });

    it('fills blanks for a missing document', () => {
      expect(buildContentFormModel(FIELDS, null)).toEqual({
        title: '',
        threshold: '',
        featured: false,
        endsAt: '',
        network: '',
        lines: '',
        items: [],
        map: { lat: '' },
      });
    });

    it('ignores values of the wrong shape', () => {
      const model = buildContentFormModel(FIELDS, { lines: 'x', items: {}, map: [] });

      expect(model['lines']).toBe('');
      expect(model['items']).toEqual([]);
      expect(model['map']).toEqual({ lat: '' });
    });
  });

  it('builds a blank list item', () => {
    expect(
      buildEmptyContentFormItem([{ kind: 'text', key: 'q', label: 'Q', maxLength: 5 }]),
    ).toEqual({ q: '' });
  });

  describe('buildContentPayload', () => {
    it('converts the form model back to a document', () => {
      const payload = buildContentPayload(FIELDS, {
        title: '  Hello  ',
        threshold: '3',
        featured: true,
        endsAt: toDateTimeLocal('2026-12-31T21:30:00.000Z'),
        network: 'telegram',
        lines: 'a\n\nb',
        items: [{ q: 'Why?' }],
        map: { lat: '50.4' },
      });

      expect(payload).toEqual({
        title: 'Hello',
        threshold: 3,
        featured: true,
        endsAt: '2026-12-31T21:30:00.000Z',
        network: 'telegram',
        lines: ['a', 'b'],
        items: [{ q: 'Why?' }],
        map: { lat: 50.4 },
      });
    });

    it('leaves out empty values but keeps false booleans', () => {
      expect(buildContentPayload(FIELDS, buildContentFormModel(FIELDS, null))).toEqual({
        featured: false,
      });
    });
  });

  describe('isContentFormDirty', () => {
    it('ignores whitespace-only edits', () => {
      const saved = buildContentFormModel(FIELDS, { title: 'Hello' });

      expect(isContentFormDirty(FIELDS, { ...saved, title: ' Hello ' }, saved)).toBe(false);
      expect(isContentFormDirty(FIELDS, { ...saved, title: 'Hi' }, saved)).toBe(true);
    });
  });

  describe('moveContentItem', () => {
    it('swaps an item with its neighbour', () => {
      expect(moveContentItem(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
      expect(moveContentItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
    });

    it('keeps the order when the move is impossible', () => {
      expect(moveContentItem(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
      expect(moveContentItem(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
      expect(moveContentItem(['a', 'b'], 5, 1)).toEqual(['a', 'b']);
    });
  });
});
