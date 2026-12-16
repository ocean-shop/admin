import { ContentEmailVariable } from '../../models/content-email-variable.model';
import { ContentVariableView } from '../../models/content-variable-view.model';

export const buildContentVariableViews = (
  variables: readonly ContentEmailVariable[] | undefined,
): ContentVariableView[] =>
  (variables ?? []).map((variable) => ({
    token: `{${variable.key}}`,
    label: variable.label,
  }));
