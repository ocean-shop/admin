import { ContentPageGroup } from './content-page-group.type';

/** How one group of pages is titled on the content list. */
export type ContentPageSectionConfig = {
  group: ContentPageGroup;
  title: string;
  icon: string;
};
