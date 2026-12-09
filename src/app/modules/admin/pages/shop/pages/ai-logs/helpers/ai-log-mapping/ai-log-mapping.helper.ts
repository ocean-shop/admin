import { EMPTY_VALUE_PLACEHOLDER } from '@core/constants/placeholder.constants';
import { formatText } from '@core/helpers/value-format/value-format.helper';
import {
  AI_FEATURE_LABELS,
  AI_LOG_DATE_FORMAT,
  AI_LOG_LOCALE,
  AI_LOGS_ALL_FILTER,
} from '../../constants/ai-logs.constants';
import { AiFeature } from '../../models/ai-feature.enum';
import { AiLogFilters } from '../../models/ai-log-filters.model';
import { AiLog, AiLogApiItem, AiLogListQueryParams } from '../../models/ai-log.model';

/** Non-negative whole token count; missing or invalid values become 0. */
export const normalizeTokenCount = (value: number | null | undefined): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;

/** `12345` → `12 345` (Ukrainian digit grouping). */
export const formatTokenCount = (value: number): string => value.toLocaleString(AI_LOG_LOCALE);

export const formatAiLogDate = (value: string | null | undefined): string => {
  const normalized = value?.trim();
  const parsed = new Date(normalized ?? '');
  return normalized && !Number.isNaN(parsed.getTime())
    ? parsed.toLocaleString(AI_LOG_LOCALE, AI_LOG_DATE_FORMAT)
    : EMPTY_VALUE_PLACEHOLDER;
};

/** Known features get a Ukrainian label; unknown ones are shown as sent by the API. */
export const formatAiFeature = (value: string | null | undefined): string => {
  const feature = Object.values(AiFeature).find((item) => item === value);
  return feature ? AI_FEATURE_LABELS[feature] : formatText(value);
};

export const mapAiLog = (item: AiLogApiItem): AiLog => {
  const inputTokens = normalizeTokenCount(item.inputTokens);
  const outputTokens = normalizeTokenCount(item.outputTokens);
  const cacheReadTokens = normalizeTokenCount(item.cacheReadTokens);
  const cacheCreationTokens = normalizeTokenCount(item.cacheCreationTokens);

  return {
    id: item.id,
    createdAt: formatAiLogDate(item.createdAt),
    feature: formatAiFeature(item.feature),
    model: formatText(item.model),
    inputTokens: formatTokenCount(inputTokens),
    outputTokens: formatTokenCount(outputTokens),
    cacheReadTokens: formatTokenCount(cacheReadTokens),
    cacheCreationTokens: formatTokenCount(cacheCreationTokens),
    totalTokens: formatTokenCount(
      inputTokens + outputTokens + cacheReadTokens + cacheCreationTokens,
    ),
  };
};

/** Optional list params for the applied filters; `all` sends no feature. */
export const buildAiLogFiltersQuery = (
  filters: AiLogFilters,
): Pick<AiLogListQueryParams, 'feature' | 'sortOrder'> => ({
  ...(filters.feature !== AI_LOGS_ALL_FILTER ? { feature: filters.feature } : {}),
  sortOrder: filters.sortOrder,
});

export const areAiLogFiltersEqual = (left: AiLogFilters, right: AiLogFilters): boolean =>
  left.feature === right.feature && left.sortOrder === right.sortOrder;
