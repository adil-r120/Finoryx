export function formatRiskScore(score: number | null | undefined): string {
  if (score === null || score === undefined || Number.isNaN(score) || !Number.isFinite(score)) {
    return 'Unavailable';
  }
  const normalized = score <= 1 ? score * 100 : score;
  return `${normalized.toFixed(2)} / 100`;
}

export function normalizeRiskScoreTo100(score: number | null | undefined): number | null {
  if (score === null || score === undefined || Number.isNaN(score) || !Number.isFinite(score)) {
    return null;
  }
  return score <= 1 ? score * 100 : score;
}

export function formatRiskLevelLabel(riskLevel: string | null | undefined): string {
  if (!riskLevel) return 'Unknown';
  switch (riskLevel.toUpperCase()) {
    case 'HIGH':
      return 'High';
    case 'MEDIUM':
      return 'Medium';
    case 'LOW':
      return 'Low';
    case 'UNAVAILABLE':
      return 'Unavailable';
    default:
      return riskLevel;
  }
}

export function formatPredictionStatusLabel(status: string | null | undefined): string {
  if (!status) return 'Not Evaluated';
  switch (status.toUpperCase()) {
    case 'COMPLETED':
      return 'Completed';
    case 'UNAVAILABLE':
      return 'Unavailable';
    case 'NOT_EVALUATED':
      return 'Not Evaluated';
    default:
      return status;
  }
}

export function formatSegmentLabel(segment: string | null | undefined): string {
  switch ((segment ?? '').toUpperCase()) {
    case 'HIGH_ACTIVITY':
      return 'High Activity';
    case 'MODERATE_ACTIVITY':
      return 'Moderate Activity';
    case 'LOW_ACTIVITY':
      return 'Low Activity';
    case 'INACTIVE':
      return 'Inactive';
    case 'INSUFFICIENT_DATA':
      return 'Insufficient Data';
    default:
      return segment ?? 'Unknown';
  }
}
