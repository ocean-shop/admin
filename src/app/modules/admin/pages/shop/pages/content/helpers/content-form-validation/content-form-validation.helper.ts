import {
  CONTENT_PATTERN_MESSAGES,
  CONTENT_PATTERNS,
  CONTENT_VALIDATION_TEXTS,
} from '../../constants/content.constants';
import {
  ContentField,
  ContentListField,
  ContentNumberField,
  ContentTextListField,
} from '../../models/content-field.model';
import { ContentFormIssue } from '../../models/content-form-issue.model';
import { ContentFormPath } from '../../models/content-form-path.type';
import { ContentSelectOption } from '../../models/content-select-option.model';
import { ContentFormItem, ContentFormValue } from '../../models/content-form-value.model';
import { fromDateTimeLocal, splitTextList } from '../content-form-model/content-form-model.helper';

const withLimit = (message: string, limit: number): string => `${message} ${limit}`;

const asText = (value: ContentFormValue | undefined): string =>
  typeof value === 'string' ? value.trim() : '';

const isEmpty = (field: ContentField, value: ContentFormValue | undefined): boolean => {
  switch (field.kind) {
    case 'boolean':
    case 'group':
      return false;
    case 'list':
      return !Array.isArray(value) || value.length === 0;
    case 'textList':
      return splitTextList(asText(value)).length === 0;
    default:
      return asText(value) === '';
  }
};

const checkNumber = (field: ContentNumberField, text: string): string | null => {
  const value = Number(text);
  if (!Number.isFinite(value)) {
    return CONTENT_VALIDATION_TEXTS.NOT_A_NUMBER;
  }
  if (value < field.min) {
    return withLimit(CONTENT_VALIDATION_TEXTS.TOO_SMALL, field.min);
  }
  if (value > field.max) {
    return withLimit(CONTENT_VALIDATION_TEXTS.TOO_LARGE, field.max);
  }
  return null;
};

const checkTextList = (field: ContentTextListField, text: string): string | null => {
  const lines = splitTextList(text);
  if (lines.length > field.maxItems) {
    return withLimit(CONTENT_VALIDATION_TEXTS.TOO_MANY_ITEMS, field.maxItems);
  }
  if (lines.some((line) => line.length > field.maxLength)) {
    return withLimit(CONTENT_VALIDATION_TEXTS.TOO_LONG, field.maxLength);
  }
  return null;
};

const checkOption = (
  options: ContentSelectOption[],
  text: string,
  message: string,
): string | null => (options.some((option) => option.value === text) ? null : message);

/** Error of a filled-in scalar field, or null when it is valid. */
const checkScalar = (field: ContentField, text: string): string | null => {
  switch (field.kind) {
    case 'text':
      return text.length > field.maxLength
        ? withLimit(CONTENT_VALIDATION_TEXTS.TOO_LONG, field.maxLength)
        : null;
    case 'url':
    case 'email':
    case 'slug':
      if (text.length > field.maxLength) {
        return withLimit(CONTENT_VALIDATION_TEXTS.TOO_LONG, field.maxLength);
      }
      return CONTENT_PATTERNS[field.kind].test(text) ? null : CONTENT_PATTERN_MESSAGES[field.kind];
    case 'number':
      return checkNumber(field, text);
    case 'datetime':
      return fromDateTimeLocal(text) ? null : CONTENT_VALIDATION_TEXTS.INVALID_DATETIME;
    case 'select':
      return checkOption(field.options, text, CONTENT_VALIDATION_TEXTS.INVALID_OPTION);
    case 'icon':
      return checkOption(field.options, text, CONTENT_VALIDATION_TEXTS.INVALID_ICON);
    case 'textList':
      return checkTextList(field, text);
    default:
      return null;
  }
};

const collectListIssues = (
  field: ContentListField,
  value: ContentFormValue | undefined,
  path: ContentFormPath,
): ContentFormIssue[] => {
  const items = Array.isArray(value) ? value : [];
  const issues: ContentFormIssue[] =
    items.length > field.maxItems
      ? [{ path, message: withLimit(CONTENT_VALIDATION_TEXTS.TOO_MANY_ITEMS, field.maxItems) }]
      : [];

  items.forEach((item, index) => {
    issues.push(...collectContentFormIssues(field.fields, item, [...path, index]));
  });

  return issues;
};

const collectFieldIssues = (
  field: ContentField,
  value: ContentFormValue | undefined,
  path: ContentFormPath,
): ContentFormIssue[] => {
  if (isEmpty(field, value)) {
    return field.required ? [{ path, message: CONTENT_VALIDATION_TEXTS.REQUIRED }] : [];
  }

  if (field.kind === 'list') {
    return collectListIssues(field, value, path);
  }

  if (field.kind === 'group') {
    const group = typeof value === 'object' && !Array.isArray(value) ? value : {};
    return collectContentFormIssues(field.fields, group, path);
  }

  const message = checkScalar(field, asText(value));
  return message ? [{ path, message }] : [];
};

/**
 * Mirrors the API's checks (required, lengths, formats, ranges, list sizes) on
 * the form model, so mistakes show next to the field before saving.
 */
export const collectContentFormIssues = (
  fields: readonly ContentField[],
  model: ContentFormItem,
  path: ContentFormPath = [],
): ContentFormIssue[] =>
  fields.flatMap((field) => collectFieldIssues(field, model[field.key], [...path, field.key]));
