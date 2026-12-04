/** A ring chart of parts of a whole, with the total in the middle. Described for screen readers as a list of its parts. */
export function Donut({ parts, total, label, size = 148 }: { parts: { label: string; value: number; color: string }[]; total: React.ReactNode; label: string; size?: number }) {
  const sum = parts.reduce((n, p) => n + p.value, 0);
  const r = 15.9155; // circumference 100
  let off = 25;
  return (
    <figure className="donut" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${p.value}`).join(", ")}`}>
      <svg viewBox="0 0 42 42" aria-hidden="true" focusable="false">
        <circle cx="21" cy="21" r={r} className="donut-track" />
        {sum > 0 && parts.filter((p) => p.value > 0).map((p) => {
          const len = (p.value / sum) * 100;
          const el = <circle key={p.label} cx="21" cy="21" r={r} className="donut-seg" style={{ stroke: p.color, strokeDasharray: `${Math.max(0, len - 0.8)} ${100 - Math.max(0, len - 0.8)}`, strokeDashoffset: off }} />;
          off -= len;
          return el;
        })}
      </svg>
      <figcaption className="donut-mid" aria-hidden="true">{total}</figcaption>
    </figure>
  );
}
