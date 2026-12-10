import { PaginatedResponse } from '@core/models/paginated-response.model';
import { SortOrder } from '../../../models/sort-order.type';
import { AiFeature } from './ai-feature.enum';

/** Token usage of one AI call as `GET /ai-usage/logs` returns it. */
export type AiLogApiItem = {
  id: string;
  shopId?: string | null;
  feature?: AiFeature | string | null;
  model?: string | null;
  inputTokens?: number | null;
  outputTokens?: number | null;
  cacheReadTokens?: number | null;
  cacheCreationTokens?: number | null;
  createdAt?: string | null;
};

export type AiLogListResponse = PaginatedResponse<AiLogApiItem>;

export type AiLogListQueryParams = {
  page: number;
  limit: number;
  shopId: string;
  feature?: AiFeature;
  sortOrder?: SortOrder;
};

/** An AI usage log row ready for the table; token counts are formatted for display. */
export type AiLog = {
  id: string;
  createdAt: string;
  feature: string;
  model: string;
  inputTokens: string;
  outputTokens: string;
  cacheReadTokens: string;
  cacheCreationTokens: string;
  totalTokens: string;
};
