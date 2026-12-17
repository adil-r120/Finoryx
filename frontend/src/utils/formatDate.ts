export function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) {
    return 'Not available';
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return 'Not available';
  }
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
