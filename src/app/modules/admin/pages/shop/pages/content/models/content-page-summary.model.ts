import { ContentPageStatus } from './content-page-status.type';

export type ContentPageSummary = {
  key: string;
  label: string;
  status: ContentPageStatus;
  publishedAt: string | null;
  updatedAt: string | null;
};
