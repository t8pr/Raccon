import { formatNumber } from "./AnalyticsParts";

const COLORS = [
  "var(--accent-hover)",
  "var(--primary)",
  "var(--line-strong)",
  "var(--gold)",
];

function axisTicks(max) {
  if (max <= 6) return Array.from({ length: max + 1 }, (_, i) => i);
  const step = Math.ceil(max / 4);
  return [0, step, step * 2, step * 3, step * 4];
}

export function BarChart({ data, label, xLabel, yLabel }) {
  const width = 480;
  const height = 280;
  const left = 64; // مكان اسم المحور الصادي وأرقامه
  const right = 12;
  const top = 24; // مكان الرقم فوق أعلى عمود
  const bottom = 56; // مكان الأسماء تحت الأعمدة واسم المحور السيني
  const chartW = width - left - right;
  const chartH = height - top - bottom;
  const baseY = top + chartH; // خط المحور السيني

  const ticks = axisTicks(Math.max(1, ...data.map((d) => d.value)));
  const maxTick = ticks[ticks.length - 1];
  const slot = chartW / data.length; // عرض المكان المخصص لكل عمود
  const barW = Math.min(40, slot * 0.6);
  const y = (value) => baseY - (value / maxTick) * chartH;

  return (
    <figure className="bar-chart">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={left}
              x2={width - right}
              y1={y(tick)}
              y2={y(tick)}
              className="grid-line"
            />
            <text
              x={left - 8}
              y={y(tick)}
              textAnchor="end"
              dominantBaseline="middle"
            >
              {tick}
            </text>
          </g>
        ))}

        {data.map((d, i) => {
          const x = left + slot * i + (slot - barW) / 2;
          const center = x + barW / 2;
          return (
            <g key={d.label}>
              <title>{`${d.label}: ${formatNumber(d.value)}`}</title>
              <rect
                x={x}
                y={y(d.value)}
                width={barW}
                height={baseY - y(d.value)}
                rx={Math.min(6, barW / 2)}
              />
              <text
                x={center}
                y={y(d.value) - 6}
                textAnchor="middle"
                className="bar-value"
              >
                {formatNumber(d.value)}
              </text>
              <text x={center} y={baseY + 18} textAnchor="middle">
                {d.label}
              </text>
            </g>
          );
        })}

        <line x1={left} x2={left} y1={top} y2={baseY} className="axis-line" />
        <line
          x1={left}
          x2={width - right}
          y1={baseY}
          y2={baseY}
          className="axis-line"
        />

        {xLabel && (
          <text
            x={left + chartW / 2}
            y={height - 6}
            textAnchor="middle"
            className="axis-title"
          >
            {xLabel}
          </text>
        )}
        {yLabel && (
          <text
            x={-(top + chartH / 2)}
            y={16}
            transform="rotate(-90)"
            textAnchor="middle"
            className="axis-title"
          >
            {yLabel}
          </text>
        )}
      </svg>
    </figure>
  );
}

export function DonutChart({ segments, centerValue, centerLabel, label }) {
  const size = 140;
  const stroke = 18;
  const r = (size - stroke) / 2;
  const circle = 2 * Math.PI * r; // محيط الدائرة
  const total = segments.reduce((sum, s) => sum + s.value, 0);

  let start = 0;
  const arcs = segments.map((s, i) => {
    const length = total ? (s.value / total) * circle : 0;
    const arc = { ...s, color: COLORS[i % COLORS.length], length, start };
    start += length;
    return arc;
  });

  const ring = {
    cx: size / 2,
    cy: size / 2,
    r,
    fill: "none",
    strokeWidth: stroke,
  };

  return (
    <div className="donut">
      <div className="donut-ring">
        <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
          <circle {...ring} className="donut-track" />
          {arcs.map((a) => (
            <circle
              key={a.label}
              {...ring}
              stroke={a.color}
              strokeDasharray={`${a.length} ${circle - a.length}`}
              strokeDashoffset={-a.start}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          ))}
        </svg>
        <div className="donut-center" aria-hidden="true">
          <strong>{centerValue}</strong>
          <span className="muted">{centerLabel}</span>
        </div>
      </div>

      <ul className="donut-legend">
        {arcs.map((a) => (
          <li key={a.label}>
            <span
              className="legend-dot"
              style={{ background: a.color }}
              aria-hidden="true"
            />
            <span>{a.label}</span>
            <strong>{formatNumber(a.value)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
