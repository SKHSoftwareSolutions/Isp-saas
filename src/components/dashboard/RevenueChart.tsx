import { formatPKR } from "@/lib/format";

export type RevenuePoint = { label: string; totalPaisa: number };

const W = 560;
const H = 200;
const PAD = { l: 8, r: 8, t: 16, b: 28 };

export function RevenueChart({ data }: { data: RevenuePoint[] }) {
  const values = data.map((d) => d.totalPaisa);
  const min = Math.min(0, ...values);
  const rawMax = Math.max(1, ...values);
  const max = rawMax === min ? min + 1 : rawMax;

  const x = (i: number) => PAD.l + (i * (W - PAD.l - PAD.r)) / Math.max(data.length - 1, 1);
  const y = (v: number) => PAD.t + (1 - (v - min) / (max - min)) * (H - PAD.t - PAD.b);

  const pts = data.map((d, i) => [x(i), y(d.totalPaisa)] as const);
  const line = pts.map((p, i) => (i === 0 ? `M ${p[0]} ${p[1]}` : `L ${p[0]} ${p[1]}`)).join(" ");
  const area = `${line} L ${x(data.length - 1)} ${H - PAD.b} L ${x(0)} ${H - PAD.b} Z`;
  const latest = data[data.length - 1];
  const latestPoint = pts[pts.length - 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Revenue trend, last 6 months">
      <defs>
        <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0E5E56" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#0E5E56" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((f) => (
        <line
          key={f}
          x1={PAD.l}
          x2={W - PAD.r}
          y1={PAD.t + f * (H - PAD.t - PAD.b)}
          y2={PAD.t + f * (H - PAD.t - PAD.b)}
          stroke="#E2E9E7"
          strokeDasharray="3 4"
        />
      ))}
      <path d={area} fill="url(#rev)" />
      <path d={line} fill="none" stroke="#0E5E56" strokeWidth="2.5" strokeLinecap="round" />
      {pts.map((p, i) => (
        <g key={i}>
          <circle cx={p[0]} cy={p[1]} r={i === pts.length - 1 ? 5 : 3.5} fill="#fff" stroke="#0E5E56" strokeWidth="2" />
          <text x={p[0]} y={H - 8} textAnchor="middle" fontSize="11" fill="#5B6E6A" className="font-body">
            {data[i].label}
          </text>
        </g>
      ))}
      {latest && latestPoint && (
        <text
          x={latestPoint[0] - 6}
          y={latestPoint[1] - 12}
          textAnchor="end"
          fontSize="12"
          fontWeight="700"
          fill="#0E5E56"
          className="font-body tabular-nums"
        >
          {formatPKR(latest.totalPaisa)}
        </text>
      )}
    </svg>
  );
}
