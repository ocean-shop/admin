import { SortOrder } from '../../../models/sort-order.type';
import { AiLogFeatureFilter } from './ai-log-feature-filter.type';

export type AiLogFilters = {
  feature: AiLogFeatureFilter;
  sortOrder: SortOrder;
};
