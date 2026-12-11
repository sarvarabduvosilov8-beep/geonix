import { useMemo } from 'react';
import { SectionLoop, ViewAxis, projectionPoints } from '../lib/section';
import { fmt } from '../lib/format';

export default function SectionDrawing({
  loop,
  axis = 'true',
  showLabels = false,
  className = ''
}: {
  loop: SectionLoop;
  axis?: ViewAxis;
  showLabels?: boolean;
  className?: string;
}) {
  const data = useMemo(() => {
    const raw = projectionPoints(loop, axis);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [x, y] of raw) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    const w = Math.max(maxX - minX, 1e-6);
    const h = Math.max(maxY - minY, 1e-6);
    const pad = Math.max(w, h) * 0.22 + 0.4;
    const size = Math.max(w, h) + pad * 2;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const pts = raw.map(([x, y]) => [x - cx, -y + cy] as [number, number]);
    return { pts, size, w, h };
  }, [loop, axis]);

  const path = data.pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(4)},${p[1].toFixed(4)}`).join(' ') + ' Z';
  const half = data.size / 2;
  const tooMany = data.pts.length > 40;

  return (
    <svg
      viewBox={`${-half} ${-half} ${data.size} ${data.size}`}
      className={`h-full w-full ${className}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id="secFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fb7185" stopOpacity="0.62" />
          <stop offset="1" stopColor="#a78bfa" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <g stroke="rgba(148,187,233,0.10)" strokeWidth={data.size / 400}>
        {Array.from({ length: 9 }).map((_, i) => {
          const t = -half + (i * data.size) / 8;
          return (
            <g key={i}>
              <line x1={t} y1={-half} x2={t} y2={half} />
              <line x1={-half} y1={t} x2={half} y2={t} />
            </g>
          );
        })}
        <line x1={-half} y1={0} x2={half} y2={0} stroke="rgba(148,187,233,0.22)" />
        <line x1={0} y1={-half} x2={0} y2={half} stroke="rgba(148,187,233,0.22)" />
      </g>
      <path d={path} fill="url(#secFill)" stroke="#ffc0cd" strokeWidth={data.size / 220} strokeLinejoin="round" />
      {!tooMany &&
        data.pts.map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r={data.size / 130} fill="#ffe6ec" />
        ))}
      {showLabels &&
        !tooMany &&
        data.pts.map((p, i) => {
          const q = data.pts[(i + 1) % data.pts.length];
          const mx = (p[0] + q[0]) / 2;
          const my = (p[1] + q[1]) / 2;
          const l = loop.sideLengths[i] ?? 0;
          return (
            <text
              key={`t-${i}`}
              x={mx}
              y={my}
              fontSize={data.size / 26}
              fill="#cfe9ff"
              textAnchor="middle"
              dominantBaseline="middle"
              style={{ paintOrder: 'stroke', stroke: 'rgba(5,7,13,0.85)', strokeWidth: data.size / 200 }}
            >
              {fmt(l, 2)}
            </text>
          );
        })}
    </svg>
  );
}
