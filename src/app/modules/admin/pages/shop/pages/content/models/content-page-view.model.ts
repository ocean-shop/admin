import { ContentStatusBadge } from './content-status-badge.model';

/** A row of the content pages list. */
export type ContentPageView = {
  key: string;
  label: string;
  badge: ContentStatusBadge;
  /** "Опубліковано 01.12.2026" or "Показується стандартний текст". */
  meta: string;
  editLink: string;
};
