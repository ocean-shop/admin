import { ContentPageStatus } from './content-page-status.type';

/** Local form state first (invalid / unsaved), then the server status. */
export type ContentEditorStatus = 'invalid' | 'dirty' | ContentPageStatus;
