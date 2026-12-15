// Follow entries exist only in "My Activity" (the backend never sends them in
// the friends feed): who I followed and who followed me.
export function isFollowActivity(type: string): boolean {
  return type === "FOLLOW_SENT" || type === "FOLLOW_RECEIVED";
}

export function formatTimeAgo(dateString: string): string {
  const diffInSeconds = Math.floor(
    (Date.now() - new Date(dateString).getTime()) / 1000,
  );
  if (diffInSeconds < 3600) {
    return `${Math.max(1, Math.floor(diffInSeconds / 60))}m ago`;
  }
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  return `${Math.floor(diffInSeconds / 86400)}d ago`;
}

// "Date read" is stored as noon UTC for the chosen calendar day, so format it
// in UTC to keep the day the reader picked in every time zone.
export function formatReadDate(iso?: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
