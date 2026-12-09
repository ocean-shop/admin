import { BadgeTone } from '@ui/badge/models/badge-tone.type';
import { DropdownOption } from '@ui/dropdown/models/dropdown.type';
import { TableColumn } from '@ui/table/models/table-column.model';
import { AiFeature } from '../models/ai-feature.enum';
import { AiLogFilters } from '../models/ai-log-filters.model';

export const AI_LOGS_TEXTS = {
  PAGE_TITLE: 'AI-логи',
  PAGE_DESCRIPTION:
    'Використання токенів AI-функціями магазину: модерація відгуків, пошук, асистент та інші.',
  FEATURE_FILTER_LABEL: 'Функція',
  SORT_LABEL: 'Сортування',
  FILTER_APPLY_LABEL: 'Застосувати',
  FILTER_RESET_LABEL: 'Скинути',
  SHOP_ID_REQUIRED_MESSAGE:
    'Відкрийте сторінку з коректним шляхом магазину (/shop/:shopId/ai-logs), щоб переглядати AI-логи.',
  TABLE_LOADING_TEXT: 'Завантаження AI-логів...',
  EMPTY_STATE: 'AI-логів не знайдено.',
  TABLE_CREATED_AT_HEADER: 'Дата',
  TABLE_FEATURE_HEADER: 'Функція',
  TABLE_MODEL_HEADER: 'Модель',
  TABLE_INPUT_TOKENS_HEADER: 'Вхідні токени',
  TABLE_OUTPUT_TOKENS_HEADER: 'Вихідні токени',
  TABLE_CACHE_READ_TOKENS_HEADER: 'Кеш: читання',
  TABLE_CACHE_CREATION_TOKENS_HEADER: 'Кеш: запис',
  TABLE_TOTAL_TOKENS_HEADER: 'Усього токенів',
  PAGINATION_LABEL: 'записів',
  LOAD_ERROR_MESSAGE: 'Не вдалося завантажити AI-логи. Спробуйте ще раз.',
} as const;

export const AI_LOGS_SECTION_PATH = 'ai-logs';
export const AI_LOGS_PAGE_SIZE = 20;
export const AI_LOGS_ALL_FILTER = 'all';

export const AI_LOGS_ICONS = {
  FEATURE: 'smart_toy',
  SORT: 'swap_vert',
} as const;

export const AI_LOGS_DEFAULT_FILTERS: AiLogFilters = {
  feature: AI_LOGS_ALL_FILTER,
  sortOrder: 'desc',
};

export const AI_FEATURE_LABELS: Record<AiFeature, string> = {
  [AiFeature.ReviewModeration]: 'Модерація відгуків',
  [AiFeature.ProductEmbedding]: 'Векторизація товарів',
  [AiFeature.SmartSearch]: 'Розумний пошук',
  [AiFeature.ProductLanding]: 'Лендинг товару',
  [AiFeature.Assistant]: 'Асистент',
};

/** Badge tone per feature label (the table looks tones up by the cell text). */
export const AI_FEATURE_BADGE_TONES: Record<string, BadgeTone> = {
  [AI_FEATURE_LABELS[AiFeature.ReviewModeration]]: 'warning',
  [AI_FEATURE_LABELS[AiFeature.ProductEmbedding]]: 'neutral',
  [AI_FEATURE_LABELS[AiFeature.SmartSearch]]: 'info',
  [AI_FEATURE_LABELS[AiFeature.ProductLanding]]: 'success',
  [AI_FEATURE_LABELS[AiFeature.Assistant]]: 'primary',
};

export const AI_LOGS_FEATURE_OPTIONS: DropdownOption[] = [
  { label: 'Усі функції', value: AI_LOGS_ALL_FILTER },
  ...Object.values(AiFeature).map((feature) => ({
    label: AI_FEATURE_LABELS[feature],
    value: feature,
  })),
];

export const AI_LOGS_SORT_OPTIONS: DropdownOption[] = [
  { label: 'Спочатку новіші', value: 'desc' },
  { label: 'Спочатку старіші', value: 'asc' },
];

export const AI_LOGS_TABLE_COLUMNS: TableColumn[] = [
  { key: 'createdAt', header: AI_LOGS_TEXTS.TABLE_CREATED_AT_HEADER },
  {
    key: 'feature',
    header: AI_LOGS_TEXTS.TABLE_FEATURE_HEADER,
    badgeTones: AI_FEATURE_BADGE_TONES,
  },
  { key: 'model', header: AI_LOGS_TEXTS.TABLE_MODEL_HEADER, mono: true },
  { key: 'inputTokens', header: AI_LOGS_TEXTS.TABLE_INPUT_TOKENS_HEADER, align: 'right' },
  { key: 'outputTokens', header: AI_LOGS_TEXTS.TABLE_OUTPUT_TOKENS_HEADER, align: 'right' },
  { key: 'cacheReadTokens', header: AI_LOGS_TEXTS.TABLE_CACHE_READ_TOKENS_HEADER, align: 'right' },
  {
    key: 'cacheCreationTokens',
    header: AI_LOGS_TEXTS.TABLE_CACHE_CREATION_TOKENS_HEADER,
    align: 'right',
  },
  {
    key: 'totalTokens',
    header: AI_LOGS_TEXTS.TABLE_TOTAL_TOKENS_HEADER,
    align: 'right',
    emphasis: true,
  },
];

export const AI_LOG_LOCALE = 'uk-UA';
export const AI_LOG_DATE_FORMAT: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
};
