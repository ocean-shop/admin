import { ContentDocument } from './content-document.model';
import { ContentPageVariables } from './content-page-variables.model';

export type ContentSaveVariables = ContentPageVariables & {
  content: ContentDocument;
  /** Publish right after the draft is saved ("Зберегти й опублікувати"). */
  publishAfterSave: boolean;
};
