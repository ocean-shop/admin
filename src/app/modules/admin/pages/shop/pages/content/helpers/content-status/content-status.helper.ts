import { formatDate } from '@core/helpers/value-format/value-format.helper';
import { APP_ROUTES } from '@core/constants/routes.constants';
import {
  CONTENT_DEFAULT_PAGE_GROUP,
  CONTENT_PAGE_SECTIONS,
  CONTENT_SECTION_PATH,
  CONTENT_STATUS_BADGES,
  CONTENT_TEXTS,
} from '../../constants/content.constants';
import { ContentEditorStatus } from '../../models/content-editor-status.type';
import { ContentPageStatus } from '../../models/content-page-status.type';
import { ContentPageSection } from '../../models/content-page-section.model';
import { ContentPageSummary } from '../../models/content-page-summary.model';
import { ContentPageView } from '../../models/content-page-view.model';

/** Local form problems win over the server status. */
export const resolveContentEditorStatus = (
  isInvalid: boolean,
  isDirty: boolean,
  pageStatus: ContentPageStatus,
): ContentEditorStatus => {
  if (isInvalid) {
    return 'invalid';
  }

  return isDirty ? 'dirty' : pageStatus;
};

const buildContentPageMeta = (page: ContentPageSummary): string => {
  if (page.status === 'default') {
    return CONTENT_TEXTS.META_DEFAULT;
  }

  if (page.status === 'published') {
    return `${CONTENT_TEXTS.META_PUBLISHED_PREFIX} ${formatDate(page.publishedAt)}`;
  }

  const draftDate = `${CONTENT_TEXTS.META_DRAFT_PREFIX} ${formatDate(page.updatedAt)}`;
  return page.publishedAt ? draftDate : `${draftDate} · ${CONTENT_TEXTS.META_DRAFT_UNPUBLISHED}`;
};

export const buildContentEditorLink = (shopId: string, pageKey: string): string =>
  `${APP_ROUTES.ADMIN_SHOP}/${shopId}/${CONTENT_SECTION_PATH}/${pageKey}`;

export const buildContentPageViews = (
  shopId: string,
  pages: readonly ContentPageSummary[],
): ContentPageView[] =>
  pages.map((page) => ({
    key: page.key,
    label: page.label,
    badge: CONTENT_STATUS_BADGES[page.status] ?? CONTENT_STATUS_BADGES.default,
    meta: buildContentPageMeta(page),
    editLink: buildContentEditorLink(shopId, page.key),
  }));

/** Splits the list into titled cards (site pages, emails); empty cards are left out. */
export const buildContentPageSections = (
  shopId: string,
  pages: readonly ContentPageSummary[],
): ContentPageSection[] =>
  CONTENT_PAGE_SECTIONS.map((section) => ({
    ...section,
    pages: buildContentPageViews(
      shopId,
      pages.filter((page) => (page.group ?? CONTENT_DEFAULT_PAGE_GROUP) === section.group),
    ),
  })).filter((section) => section.pages.length > 0);
