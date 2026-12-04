/** A small bar chart of counts per day (oldest first). Bars grow in on load; the whole chart is described for screen readers. */
export function DayBars({ days, label }: { days: { date: string; count: number }[]; label: string }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  const fmt = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return (
    <figure className="daybars" role="img" aria-label={`${label}: ${days.map((d) => `${fmt(d.date)} ${d.count}`).join(", ")}`}>
      <div className="daybars-plot" aria-hidden="true">
        {days.map((d, i) => (
          <span key={d.date} className={`db${i === days.length - 1 ? " today" : ""}`} title={`${fmt(d.date)}: ${d.count}`}>
            <i style={{ height: `${Math.max(d.count ? 8 : 2, (d.count / max) * 100)}%`, animationDelay: `${i * 30}ms` }} />
          </span>
        ))}
      </div>
      <figcaption className="daybars-axis" aria-hidden="true"><span>{fmt(days[0]!.date)}</span><span>Today</span></figcaption>
    </figure>
  );
}

/** The last `n` calendar days in a time zone, counting ISO timestamps into them. */
export function countByDay(isoTimes: string[], timeZone: string, n = 14, now = new Date()): { date: string; count: number }[] {
  const key = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  const today = key(now);
  const base = Date.parse(today + "T12:00:00Z");
  const days = Array.from({ length: n }, (_, i) => ({ date: new Date(base - (n - 1 - i) * 86400000).toISOString().slice(0, 10), count: 0 }));
  const idx = new Map(days.map((d, i) => [d.date, i]));
  for (const t of isoTimes) { const i = idx.get(key(new Date(t))); if (i !== undefined) days[i]!.count++; }
  return days;
}

/** ISO timestamp for `n` days before now (for "since" filters). */
export function daysAgoIso(n: number, now = new Date()): string {
  return new Date(now.getTime() - n * 86400000).toISOString();
}
