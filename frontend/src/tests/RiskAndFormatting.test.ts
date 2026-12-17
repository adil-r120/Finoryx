import { describe, expect, it } from 'vitest';
import {
  formatPredictionStatusLabel,
  formatRiskLevelLabel,
  formatRiskScore,
  formatSegmentLabel,
} from '@/utils/formatRiskScore';
import { formatChangePercentage, formatPercentage } from '@/utils/formatPercentage';
import { resolveReportingPeriod } from '@/utils/formatReportingPeriod';
import { buildCsvDocument } from '@/utils/exportCsv';

describe('Phase 7.3 Risk, Percentage, Date & CSV Utilities', () => {
  it('formats risk scores, levels, prediction statuses, and segments', () => {
    expect(formatRiskScore(0.9663)).toBe('96.63 / 100');
    expect(formatRiskScore(null)).toBe('Unavailable');
    expect(formatRiskLevelLabel('HIGH')).toBe('High');
    expect(formatRiskLevelLabel('UNAVAILABLE')).toBe('Unavailable');
    expect(formatPredictionStatusLabel('NOT_EVALUATED')).toBe('Not Evaluated');
    expect(formatSegmentLabel('HIGH_ACTIVITY')).toBe('High Activity');
  });

  it('formats percentages and handles unavailable/zero denominators', () => {
    expect(formatPercentage(86.67)).toBe('86.67%');
    expect(formatPercentage(null)).toBe('N/A');
    expect(formatChangePercentage(-3.69)).toBe('-3.69%');
    expect(formatChangePercentage(null)).toBe('Unavailable');
  });

  it('resolves reporting periods and protects CSV exports from formula injection', () => {
    const custom = resolveReportingPeriod('custom', '2026-12-01', '2026-12-10');
    expect(custom.startDate).toBe('2026-12-01');
    expect(custom.endDate).toBe('2026-12-10');

    const csv = buildCsvDocument(['ID', 'Amount'], [['=SUM(A1)', 500]]);
    expect(csv).toContain("'=SUM(A1),500");
  });
});
