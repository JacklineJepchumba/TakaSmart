/**
 * Verified kg per week: one series, so one hue and no legend (the heading names it).
 * Thin bars with rounded tops on the baseline, a recessive grid, and a hover tooltip per bar
 * (native <title> plus a visible label on hover). A table view sits under it for screen readers.
 */
export function WeeklyBars({ weeks }: { weeks: { start: Date; grams: number }[] }) {
  const W = 960;
  const H = 260;
  const pad = { top: 16, right: 8, bottom: 28, left: 40 };
  const max = Math.max(1, ...weeks.map((w) => w.grams));
  const niceMax = Math.ceil(max / 1000 / 5) * 5 || 5; // kg, rounded up to 5
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const slot = innerW / weeks.length;
  const barW = Math.min(44, slot * 0.55);
  const ticks = [0, niceMax / 2, niceMax];
  const label = (d: Date) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Nairobi" }).format(d);

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Verified kilograms per week">
        {ticks.map((t) => {
          const y = pad.top + innerH - (t / niceMax) * innerH;
          return (
            <g key={t}>
              <line x1={pad.left} x2={W - pad.right} y1={y} y2={y} stroke="var(--color-line)" strokeWidth={1} />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize={11} fill="var(--color-muted)">
                {t}
              </text>
            </g>
          );
        })}
        {weeks.map((w, i) => {
          const kg = w.grams / 1000;
          const h = Math.max(0, (kg / niceMax) * innerH);
          const x = pad.left + i * slot + (slot - barW) / 2;
          const y = pad.top + innerH - h;
          const r = Math.min(4, h / 2);
          return (
            <g key={i} className="group">
              {/* Hit area larger than the mark */}
              <rect x={pad.left + i * slot} y={pad.top} width={slot} height={innerH} fill="transparent">
                <title>{`Week of ${label(w.start)}: ${kg.toFixed(1)} kg`}</title>
              </rect>
              {h > 0 && (
                <path
                  d={`M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + barW - r} Q${x + barW},${y} ${x + barW},${y + r} V${y + h} Z`}
                  fill="var(--color-brand-500)"
                  className="pointer-events-none transition-opacity group-hover:opacity-80"
                />
              )}
              <text
                x={x + barW / 2}
                y={y - 6}
                textAnchor="middle"
                fontSize={11}
                fontWeight={600}
                fill="var(--color-ink)"
                className={`pointer-events-none ${i === weeks.length - 1 ? "" : "opacity-0 group-hover:opacity-100"}`}
              >
                {kg.toFixed(1)}
              </text>
              <text x={x + barW / 2} y={H - 8} textAnchor="middle" fontSize={11} fill="var(--color-muted)">
                {label(w.start)}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="sr-only">
        <table>
          <thead><tr><th>Week starting</th><th>Verified kg</th></tr></thead>
          <tbody>{weeks.map((w, i) => <tr key={i}><td>{label(w.start)}</td><td>{(w.grams / 1000).toFixed(1)}</td></tr>)}</tbody>
        </table>
      </figcaption>
    </figure>
  );
}
