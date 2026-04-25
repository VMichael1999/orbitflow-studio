export function getRelativeTime(dateString: string): string {
  const diffHours = Math.floor((Date.now() - new Date(dateString).getTime()) / 3_600_000);
  if (diffHours < 1) return 'hace un momento';
  if (diffHours < 24) return `hace ${diffHours}h`;
  return `hace ${Math.floor(diffHours / 24)}d`;
}
