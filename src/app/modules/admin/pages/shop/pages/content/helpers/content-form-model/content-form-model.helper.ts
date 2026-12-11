import {
  CONTENT_DATETIME_LOCAL_LENGTH,
  CONTENT_TEXT_LIST_SEPARATOR,
} from '../../constants/content.constants';
import { ContentDocument } from '../../models/content-document.model';
import { ContentField } from '../../models/content-field.model';
import { ContentFormItem, ContentFormValue } from '../../models/content-form-value.model';
import { ContentMoveDirection } from '../../models/content-move-direction.type';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const toText = (value: unknown): string =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : '';

const padTwo = (value: number): string => String(value).padStart(2, '0');

/** ISO string → `YYYY-MM-DDTHH:mm` in the browser's time zone, for `datetime-local`. */
export const toDateTimeLocal = (value: unknown): string => {
  if (typeof value !== 'string' || !value) {
    return '';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return (
    `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}` +
    `T${padTwo(date.getHours())}:${padTwo(date.getMinutes())}`
  );
};

/** `datetime-local` value (local time) → UTC ISO string; '' when not a date. */
export const fromDateTimeLocal = (value: string): string => {
  const trimmed = value.trim();
  if (trimmed.length < CONTENT_DATETIME_LOCAL_LENGTH) {
    return '';
  }

  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
};

export const splitTextList = (value: string): string[] =>
  value
    .split(CONTENT_TEXT_LIST_SEPARATOR)
    .map((line) => line.trim())
    .filter(Boolean);

const toFormValue = (field: ContentField, value: unknown): ContentFormValue => {
  switch (field.kind) {
    case 'boolean':
      return value === true;
    case 'datetime':
      return toDateTimeLocal(value);
    case 'textList':
      return Array.isArray(value)
        ? value.map(toText).filter(Boolean).join(CONTENT_TEXT_LIST_SEPARATOR)
        : '';
    case 'list':
      return Array.isArray(value)
        ? value.map((item) => buildContentFormModel(field.fields, isRecord(item) ? item : {}))
        : [];
    case 'group':
      return buildContentFormModel(field.fields, isRecord(value) ? value : {});
    default:
      return toText(value);
  }
};

/**
 * API document → form model. Every schema field gets a value, so the form tree
 * has a node for each input; unknown keys in the document are dropped.
 */
export const buildContentFormModel = (
  fields: readonly ContentField[],
  document: ContentDocument | null | undefined,
): ContentFormItem =>
  Object.fromEntries(fields.map((field) => [field.key, toFormValue(field, document?.[field.key])]));

/** A blank list item for the "add" button. */
export const buildEmptyContentFormItem = (fields: readonly ContentField[]): ContentFormItem =>
  buildContentFormModel(fields, {});

const asText = (value: ContentFormValue | undefined): string =>
  typeof value === 'string' ? value.trim() : '';

const asItems = (value: ContentFormValue | undefined): ContentFormItem[] =>
  Array.isArray(value) ? value : [];

const asItem = (value: ContentFormValue | undefined): ContentFormItem =>
  isRecord(value) ? (value as ContentFormItem) : {};

/** `undefined` means "leave the key out": the API treats it as empty. */
const toPayloadValue = (field: ContentField, value: ContentFormValue | undefined): unknown => {
  switch (field.kind) {
    case 'boolean':
      return value === true;
    case 'number': {
      const text = asText(value);
      return text ? Number(text) : undefined;
    }
    case 'datetime':
      return fromDateTimeLocal(asText(value)) || undefined;
    case 'textList': {
      const lines = splitTextList(asText(value));
      return lines.length > 0 ? lines : undefined;
    }
    case 'list': {
      const items = asItems(value).map((item) => buildContentPayload(field.fields, item));
      return items.length > 0 ? items : undefined;
    }
    case 'group': {
      const group = buildContentPayload(field.fields, asItem(value));
      return Object.keys(group).length > 0 ? group : undefined;
    }
    default:
      return asText(value) || undefined;
  }
};

/** Form model → API document: trimmed strings, parsed numbers and dates, no empty values. */
export const buildContentPayload = (
  fields: readonly ContentField[],
  model: ContentFormItem,
): ContentDocument => {
  const payload: ContentDocument = {};

  for (const field of fields) {
    const value = toPayloadValue(field, model[field.key]);
    if (value !== undefined) {
      payload[field.key] = value;
    }
  }

  return payload;
};

/** Compares what would be saved, so whitespace-only edits do not count as changes. */
export const isContentFormDirty = (
  fields: readonly ContentField[],
  model: ContentFormItem,
  saved: ContentFormItem,
): boolean =>
  JSON.stringify(buildContentPayload(fields, model)) !==
  JSON.stringify(buildContentPayload(fields, saved));

/** Swaps an item with its neighbour; returns the same array when the move is impossible. */
export const moveContentItem = <T>(
  items: readonly T[],
  index: number,
  direction: ContentMoveDirection,
): T[] => {
  const targetIndex = index + direction;
  if (index < 0 || index >= items.length || targetIndex < 0 || targetIndex >= items.length) {
    return [...items];
  }

  const nextItems = [...items];
  [nextItems[index], nextItems[targetIndex]] = [nextItems[targetIndex], nextItems[index]];
  return nextItems;
};
