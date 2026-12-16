import { ContentDocument } from './content-document.model';
import { ContentEmailVariable } from './content-email-variable.model';
import { ContentPageGroup } from './content-page-group.type';
import { ContentField } from './content-field.model';

export type ContentSchema = {
  key: string;
  label: string;
  group?: ContentPageGroup;
  /** Storefront paths that render this content; empty for emails. */
  paths: string[];
  /** Placeholders the email texts accept; emails only. */
  variables?: ContentEmailVariable[];
  fields: ContentField[];
  /** What the storefront shows until the page is published. */
  defaults: ContentDocument;
};
