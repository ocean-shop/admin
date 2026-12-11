import { ContentPatternKind } from './content-pattern-kind.type';
import { ContentSelectOption } from './content-select-option.model';

/** Field of a page schema as `GET /content/schemas` describes it. */
export type ContentFieldBase = {
  key: string;
  label: string;
  hint?: string;
  required?: boolean;
};

export type ContentTextField = ContentFieldBase & {
  kind: 'text';
  maxLength: number;
  multiline?: boolean;
};

export type ContentPatternField = ContentFieldBase & {
  kind: ContentPatternKind;
  maxLength: number;
};

export type ContentNumberField = ContentFieldBase & {
  kind: 'number';
  min: number;
  max: number;
};

export type ContentBooleanField = ContentFieldBase & { kind: 'boolean' };

export type ContentDateTimeField = ContentFieldBase & { kind: 'datetime' };

export type ContentSelectField = ContentFieldBase & {
  kind: 'select';
  options: ContentSelectOption[];
};

/** A Material Symbols icon picked from `options`, the icons the storefront font ships. */
export type ContentIconField = ContentFieldBase & {
  kind: 'icon';
  options: ContentSelectOption[];
};

export type ContentTextListField = ContentFieldBase & {
  kind: 'textList';
  maxItems: number;
  maxLength: number;
};

export type ContentListField = ContentFieldBase & {
  kind: 'list';
  maxItems: number;
  itemLabel: string;
  fields: ContentField[];
};

export type ContentGroupField = ContentFieldBase & {
  kind: 'group';
  fields: ContentField[];
};

export type ContentField =
  | ContentTextField
  | ContentPatternField
  | ContentNumberField
  | ContentBooleanField
  | ContentDateTimeField
  | ContentSelectField
  | ContentIconField
  | ContentTextListField
  | ContentListField
  | ContentGroupField;
