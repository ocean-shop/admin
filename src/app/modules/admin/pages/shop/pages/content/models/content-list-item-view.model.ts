import { ContentFieldView } from './content-field-view.model';

export type ContentListItemView = {
  index: number;
  title: string;
  idPrefix: string;
  fields: ContentFieldView[];
  isFirst: boolean;
  isLast: boolean;
};
