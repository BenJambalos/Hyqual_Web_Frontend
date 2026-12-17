export function formatLastSeen(user, presence, now = Date.now()) {
  if (presence[user.id]?.state === "online") return "Now";

  const presenceTimestamp = presence[user.id]?.lastChanged;
  const lastSeenValue = Number.isFinite(presenceTimestamp)
    ? presenceTimestamp
    : user.lastSeen?.toDate?.() ?? user.lastSeen;
  if (lastSeenValue == null || lastSeenValue === "") return "Never";

  const lastSeen = new Date(lastSeenValue);
  if (Number.isNaN(lastSeen.getTime())) return "Unknown";

  const minutesAgo = Math.max(0, Math.floor((now - lastSeen.getTime()) / 60000));
  if (minutesAgo < 1) return "Just now";
  if (minutesAgo < 60) return `${minutesAgo} min ago`;
  const hoursAgo = Math.floor(minutesAgo / 60);
  if (hoursAgo < 24) return `${hoursAgo} hr ago`;
  const daysAgo = Math.floor(minutesAgo / (24 * 60));
  if (daysAgo === 1) return "Yesterday";
  if (daysAgo < 7) return `${daysAgo} days ago`;
  const weeksAgo = Math.floor(daysAgo / 7);
  if (daysAgo < 30) return `${weeksAgo} week${weeksAgo === 1 ? "" : "s"} ago`;
  const yearsAgo = Math.floor(daysAgo / 365);
  if (yearsAgo >= 1) return `${yearsAgo} year${yearsAgo === 1 ? "" : "s"} ago`;
  const monthsAgo = Math.floor(daysAgo / 30);
  if (monthsAgo >= 1) return `${monthsAgo} month${monthsAgo === 1 ? "" : "s"} ago`;
  return "Today";
}
