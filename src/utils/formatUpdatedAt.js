export function formatUpdatedAt(value) {
  if (value == null || value === "") return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).formatToParts(date).map(({ type, value: part }) => [type, part]),
  );

  return `${parts.month} ${parts.day}, ${parts.year} ${parts.hour}:${parts.minute}${parts.dayPeriod}`;
}
