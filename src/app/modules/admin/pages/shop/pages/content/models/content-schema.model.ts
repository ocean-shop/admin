import { ContentDocument } from './content-document.model';
import { ContentField } from './content-field.model';

export type ContentSchema = {
  key: string;
  label: string;
  /** Storefront paths that render this content. */
  paths: string[];
  fields: ContentField[];
  /** What the storefront shows until the page is published. */
  defaults: ContentDocument;
};
