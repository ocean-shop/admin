import { ContentPageSectionConfig } from './content-page-section-config.model';
import { ContentPageView } from './content-page-view.model';

/** A titled card of the content list: storefront pages or emails. */
export type ContentPageSection = ContentPageSectionConfig & {
  pages: ContentPageView[];
};
