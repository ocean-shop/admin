import { Signal } from '@angular/core';
import { FieldTree, SchemaPathTree, validateTree, ValidationError } from '@angular/forms/signals';
import {
  CONTENT_FIELD_ID_PREFIX,
  CONTENT_FIELD_ID_SEPARATOR,
  CONTENT_VALIDATION_ERROR_KIND,
} from '../../constants/content.constants';
import { ContentField } from '../../models/content-field.model';
import { ContentFieldView } from '../../models/content-field-view.model';
import { ContentFormPath } from '../../models/content-form-path.type';
import { ContentFormItem } from '../../models/content-form-value.model';
import { collectContentFormIssues } from '../content-form-validation/content-form-validation.helper';

/**
 * Child of a form field by key or list index. The schema is only known at run
 * time, so the typed `FieldTree` navigation is not available here.
 */
export const getContentChildField = (
  parent: FieldTree<unknown>,
  key: string | number,
): FieldTree<unknown> | undefined =>
  (parent as unknown as Record<string | number, FieldTree<unknown> | undefined>)[key];

/** Field at a path from the form root; undefined when the model has no such node. */
export const resolveContentField = (
  root: FieldTree<unknown>,
  path: ContentFormPath,
): FieldTree<unknown> | undefined =>
  path.reduce<FieldTree<unknown> | undefined>(
    (field, key) => (field ? getContentChildField(field, key) : undefined),
    root,
  );

/** Pairs each schema field with its form field; skips fields the model lacks. */
export const buildContentFieldViews = (
  fields: readonly ContentField[],
  parent: FieldTree<unknown>,
): ContentFieldView[] =>
  fields.flatMap((field) => {
    const control = getContentChildField(parent, field.key);
    return control ? [{ field, control }] : [];
  });

export const buildContentFieldId = (idPrefix: string, key: string | number): string =>
  [idPrefix || CONTENT_FIELD_ID_PREFIX, key].join(CONTENT_FIELD_ID_SEPARATOR);

/**
 * Validates the whole form against the page schema and puts each error on the
 * field it belongs to. One tree validator is used because the fields come from
 * the API: `fields` is read when validation runs, not when the form is built.
 */
export const applyContentFormValidators = (
  root: SchemaPathTree<ContentFormItem>,
  fields: Signal<readonly ContentField[]>,
): void => {
  validateTree(root, ({ value, fieldTree }) => {
    const rootField = fieldTree as unknown as FieldTree<unknown>;

    return collectContentFormIssues(fields(), value()).flatMap(
      (issue): ValidationError.WithOptionalFieldTree[] => {
        const target = resolveContentField(rootField, issue.path);
        return target
          ? [{ kind: CONTENT_VALIDATION_ERROR_KIND, message: issue.message, fieldTree: target }]
          : [];
      },
    );
  });
};
