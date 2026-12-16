import { formatDate } from '@core/helpers/value-format/value-format.helper';
import { CONTENT_STATUS_BADGES, CONTENT_TEXTS } from '../../constants/content.constants';
import { ContentPageSummary } from '../../models/content-page-summary.model';
import {
  buildContentEditorLink,
  buildContentPageSections,
  buildContentPageViews,
  resolveContentEditorStatus,
} from './content-status.helper';

const buildSummary = (overrides: Partial<ContentPageSummary> = {}): ContentPageSummary => ({
  key: 'faq',
  label: 'FAQ',
  status: 'default',
  publishedAt: null,
  updatedAt: null,
  ...overrides,
});

describe('content status helpers', () => {
  describe('resolveContentEditorStatus', () => {
    it('prefers invalid, then dirty, then the page status', () => {
      expect(resolveContentEditorStatus(true, true, 'published')).toBe('invalid');
      expect(resolveContentEditorStatus(false, true, 'published')).toBe('dirty');
      expect(resolveContentEditorStatus(false, false, 'draft')).toBe('draft');
    });
  });

  it('builds the editor link', () => {
    expect(buildContentEditorLink('shop-1', 'faq')).toBe('/admin/shop/shop-1/content/faq');
  });

  describe('buildContentPageViews', () => {
    it('describes a page showing the defaults', () => {
      expect(buildContentPageViews('shop-1', [buildSummary()])).toEqual([
        {
          key: 'faq',
          label: 'FAQ',
          badge: CONTENT_STATUS_BADGES.default,
          meta: CONTENT_TEXTS.META_DEFAULT,
          editLink: '/admin/shop/shop-1/content/faq',
        },
      ]);
    });

    it('shows the publish date of a published page', () => {
      const publishedAt = '2026-12-01T10:00:00.000Z';
      const [view] = buildContentPageViews('shop-1', [
        buildSummary({ status: 'published', publishedAt }),
      ]);

      expect(view.badge).toBe(CONTENT_STATUS_BADGES.published);
      expect(view.meta).toBe(`${CONTENT_TEXTS.META_PUBLISHED_PREFIX} ${formatDate(publishedAt)}`);
    });

    it('marks a never-published draft', () => {
      const updatedAt = '2026-12-02T10:00:00.000Z';
      const [view] = buildContentPageViews('shop-1', [
        buildSummary({ status: 'draft', updatedAt }),
      ]);

      expect(view.badge).toBe(CONTENT_STATUS_BADGES.draft);
      expect(view.meta).toBe(
        `${CONTENT_TEXTS.META_DRAFT_PREFIX} ${formatDate(updatedAt)} · ${CONTENT_TEXTS.META_DRAFT_UNPUBLISHED}`,
      );
    });

    it('omits the unpublished note for a draft over a published page', () => {
      const [view] = buildContentPageViews('shop-1', [
        buildSummary({
          status: 'draft',
          publishedAt: '2026-12-01T10:00:00.000Z',
          updatedAt: '2026-12-02T10:00:00.000Z',
        }),
      ]);

      expect(view.meta).not.toContain(CONTENT_TEXTS.META_DRAFT_UNPUBLISHED);
    });

    it('falls back to the default badge for an unknown status', () => {
      const [view] = buildContentPageViews('shop-1', [
        buildSummary({ status: 'archived' as ContentPageSummary['status'] }),
      ]);

      expect(view.badge).toBe(CONTENT_STATUS_BADGES.default);
    });
  });

  describe('buildContentPageSections', () => {
    it('splits site pages and emails into titled sections', () => {
      const sections = buildContentPageSections('shop-1', [
        buildSummary({ key: 'faq', group: 'site' }),
        buildSummary({ key: 'email-otp-code', group: 'email' }),
        buildSummary({ key: 'about' }),
      ]);

      expect(sections.map((section) => section.title)).toEqual([
        CONTENT_TEXTS.SITE_PAGES_TITLE,
        CONTENT_TEXTS.EMAIL_PAGES_TITLE,
      ]);
      expect(sections[0].pages.map((page) => page.key)).toEqual(['faq', 'about']);
      expect(sections[1].pages.map((page) => page.key)).toEqual(['email-otp-code']);
      expect(sections[1].icon).toBe('mail');
    });

    it('leaves out sections without pages', () => {
      const sections = buildContentPageSections('shop-1', [buildSummary()]);

      expect(sections).toHaveLength(1);
      expect(sections[0].group).toBe('site');
    });
  });
});
