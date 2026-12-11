import { InputType } from '@ui/input/models/input.type';
import { DropdownOption } from '@ui/dropdown/models/dropdown.type';
import {
  CONTENT_FIELD_TEXTS,
  CONTENT_LONG_TEXT_THRESHOLD,
  CONTENT_LONG_TEXTAREA_ROWS,
  CONTENT_TEXTAREA_ROWS,
} from '../../constants/content.constants';
import { ContentEditorKind } from '../../models/content-editor-kind.type';
import { ContentField } from '../../models/content-field.model';

export const resolveContentEditorKind = (field: ContentField): ContentEditorKind => {
  switch (field.kind) {
    case 'boolean':
      return 'switch';
    case 'select':
      return 'select';
    case 'icon':
      return 'icon';
    case 'list':
      return 'list';
    case 'group':
      return 'group';
    case 'textList':
      return 'textarea';
    case 'text':
      return field.multiline ? 'textarea' : 'input';
    default:
      return 'input';
  }
};

export const resolveContentInputType = (field: ContentField): InputType => {
  switch (field.kind) {
    case 'url':
      return 'url';
    case 'email':
      return 'email';
    case 'datetime':
      return 'datetime-local';
    default:
      return 'text';
  }
};

export const resolveContentTextareaRows = (field: ContentField): number =>
  field.kind === 'text' && field.maxLength > CONTENT_LONG_TEXT_THRESHOLD
    ? CONTENT_LONG_TEXTAREA_ROWS
    : CONTENT_TEXTAREA_ROWS;

/** Label with a required mark, e.g. "Заголовок *". */
export const buildContentFieldLabel = (field: ContentField): string =>
  field.required ? `${field.label} ${CONTENT_FIELD_TEXTS.REQUIRED_MARK}` : field.label;

/** Schema hint; text lists also explain the one-item-per-line format. */
export const buildContentFieldHint = (field: ContentField): string => {
  const hints = [field.hint ?? ''];
  if (field.kind === 'textList') {
    hints.push(CONTENT_FIELD_TEXTS.TEXT_LIST_HINT);
  }

  return hints.filter(Boolean).join('. ');
};

/** Options of a select field; optional ones start with an empty choice. */
export const buildContentSelectOptions = (field: ContentField): DropdownOption[] => {
  if (field.kind !== 'select') {
    return [];
  }

  const options = field.options.map(({ value, label }) => ({ value, label }));
  return field.required
    ? options
    : [{ value: '', label: CONTENT_FIELD_TEXTS.SELECT_EMPTY_OPTION }, ...options];
};
