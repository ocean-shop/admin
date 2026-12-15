import { ContentPageGroup } from './content-page-group.type';
import { ContentPageStatus } from './content-page-status.type';

export type ContentPageSummary = {
  key: string;
  label: string;
  /** Missing from older API versions, which had storefront pages only. */
  group?: ContentPageGroup;
  status: ContentPageStatus;
  publishedAt: string | null;
  updatedAt: string | null;
};
