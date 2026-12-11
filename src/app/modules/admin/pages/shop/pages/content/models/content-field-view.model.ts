import { FieldTree } from '@angular/forms/signals';
import { ContentField } from './content-field.model';

/** A schema field paired with its form field, ready to render. */
export type ContentFieldView = {
  field: ContentField;
  control: FieldTree<unknown>;
};
