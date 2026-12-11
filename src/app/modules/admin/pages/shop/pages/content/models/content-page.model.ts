import { ContentDocument } from './content-document.model';
import { ContentPageSummary } from './content-page-summary.model';

export type ContentPage = ContentPageSummary & {
  /** Working copy; the defaults for a page that was never saved. */
  draft: ContentDocument;
  /** What the storefront shows; null while it shows the defaults. */
  published: ContentDocument | null;
};
