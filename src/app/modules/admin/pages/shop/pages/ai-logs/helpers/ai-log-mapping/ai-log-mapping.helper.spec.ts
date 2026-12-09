import { EMPTY_VALUE_PLACEHOLDER } from '@core/constants/placeholder.constants';
import { AI_FEATURE_LABELS, AI_LOGS_DEFAULT_FILTERS } from '../../constants/ai-logs.constants';
import { AiFeature } from '../../models/ai-feature.enum';
import {
  areAiLogFiltersEqual,
  buildAiLogFiltersQuery,
  formatAiFeature,
  formatAiLogDate,
  formatTokenCount,
  mapAiLog,
  normalizeTokenCount,
} from './ai-log-mapping.helper';

describe('ai-log-mapping helper', () => {
  describe('normalizeTokenCount', () => {
    it('keeps valid counts and rounds them', () => {
      expect(normalizeTokenCount(120)).toBe(120);
      expect(normalizeTokenCount(2.6)).toBe(3);
    });

    it('falls back to 0 for missing, invalid and negative values', () => {
      expect(normalizeTokenCount(null)).toBe(0);
      expect(normalizeTokenCount(undefined)).toBe(0);
      expect(normalizeTokenCount(Number.NaN)).toBe(0);
      expect(normalizeTokenCount(-5)).toBe(0);
    });
  });

  it('formats token counts with digit grouping', () => {
    expect(formatTokenCount(12345).replace(/\s/g, ' ')).toBe('12 345');
    expect(formatTokenCount(0)).toBe('0');
  });

  describe('formatAiLogDate', () => {
    it('formats a valid date with time', () => {
      const result = formatAiLogDate('2026-12-01T10:30:00.000Z');
      expect(result).toContain('2026');
      expect(result).not.toBe(EMPTY_VALUE_PLACEHOLDER);
    });

    it('returns the placeholder for empty or invalid dates', () => {
      expect(formatAiLogDate(null)).toBe(EMPTY_VALUE_PLACEHOLDER);
      expect(formatAiLogDate('  ')).toBe(EMPTY_VALUE_PLACEHOLDER);
      expect(formatAiLogDate('not-a-date')).toBe(EMPTY_VALUE_PLACEHOLDER);
    });
  });

  describe('formatAiFeature', () => {
    it('translates known features', () => {
      expect(formatAiFeature(AiFeature.SmartSearch)).toBe(AI_FEATURE_LABELS[AiFeature.SmartSearch]);
    });

    it('shows unknown features as is and missing ones as the placeholder', () => {
      expect(formatAiFeature('new_feature')).toBe('new_feature');
      expect(formatAiFeature(null)).toBe(EMPTY_VALUE_PLACEHOLDER);
    });
  });

  describe('mapAiLog', () => {
    it('maps an API item to a table row with a total', () => {
      const result = mapAiLog({
        id: 'log-1',
        feature: AiFeature.Assistant,
        model: ' claude-haiku-5-5 ',
        inputTokens: 100,
        outputTokens: 20,
        cacheReadTokens: 5,
        cacheCreationTokens: 1,
        createdAt: '2026-12-01T10:30:00.000Z',
      });

      expect(result).toEqual(
        expect.objectContaining({
          id: 'log-1',
          feature: AI_FEATURE_LABELS[AiFeature.Assistant],
          model: 'claude-haiku-5-5',
          inputTokens: '100',
          outputTokens: '20',
          cacheReadTokens: '5',
          cacheCreationTokens: '1',
          totalTokens: '126',
        }),
      );
    });

    it('uses fallbacks for missing fields', () => {
      const result = mapAiLog({ id: 'log-2' });

      expect(result).toEqual({
        id: 'log-2',
        createdAt: EMPTY_VALUE_PLACEHOLDER,
        feature: EMPTY_VALUE_PLACEHOLDER,
        model: EMPTY_VALUE_PLACEHOLDER,
        inputTokens: '0',
        outputTokens: '0',
        cacheReadTokens: '0',
        cacheCreationTokens: '0',
        totalTokens: '0',
      });
    });
  });

  describe('buildAiLogFiltersQuery', () => {
    it('omits the feature for the all filter', () => {
      expect(buildAiLogFiltersQuery(AI_LOGS_DEFAULT_FILTERS)).toEqual({ sortOrder: 'desc' });
    });

    it('sends a selected feature', () => {
      expect(
        buildAiLogFiltersQuery({ feature: AiFeature.ReviewModeration, sortOrder: 'asc' }),
      ).toEqual({ feature: AiFeature.ReviewModeration, sortOrder: 'asc' });
    });
  });

  it('compares filters by value', () => {
    expect(areAiLogFiltersEqual(AI_LOGS_DEFAULT_FILTERS, { ...AI_LOGS_DEFAULT_FILTERS })).toBe(
      true,
    );
    expect(
      areAiLogFiltersEqual(AI_LOGS_DEFAULT_FILTERS, {
        ...AI_LOGS_DEFAULT_FILTERS,
        feature: AiFeature.Assistant,
      }),
    ).toBe(false);
    expect(
      areAiLogFiltersEqual(AI_LOGS_DEFAULT_FILTERS, {
        ...AI_LOGS_DEFAULT_FILTERS,
        sortOrder: 'asc',
      }),
    ).toBe(false);
  });
});
