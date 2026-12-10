// "2026-09-05" -> "5 Sep 2026". The month is spelled out so day and month can't
// be confused. Fixed to UTC so a timezone can't move it to the day before.
export function formatDate(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
