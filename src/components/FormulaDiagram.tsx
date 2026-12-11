import { memo } from 'react';
import { SolidKind } from '../lib/solids';

interface Props {
  kind: SolidKind;
  label: string;
  className?: string;
}

function flags(label: string) {
  const s = label.toLowerCase();
  return {
    volume: s.includes('hajm') || /^v\b/.test(s) || s.includes('v ='),
    surface: s.includes('sirt') || s.includes('s =') || s.includes('s_'),
    base: s.includes('asos'),
    lateral: s.includes('yon'),
    section: s.includes('kesim'),
    height: s.includes('balandlik') || /\bh\b/.test(s),
    radius: s.includes('radius') || /\br\b/.test(s) || s.includes('r ='),
    slant: s.includes('yasovchi') || s.includes('l =') || /\bl\b/.test(s),
    apothem: s.includes('apofema') || s.includes('m =') || /\bm\b/.test(s),
    diagonal: s.includes('diagonal') || s.includes('d =') || /\bd\b/.test(s),
    perimeter: s.includes('perimetr') || s.includes('p ='),
    diameter: s.includes('diametr'),
    angle: s.includes('burchak')
  };
}

const STROKE = 'rgba(125,233,255,0.85)';
const DIM = 'rgba(251,191,36,0.95)';
const FILL = 'rgba(56,189,248,0.18)';
const HIFILL = 'rgba(251,113,133,0.28)';

function arrow(x1: number, y1: number, x2: number, y2: number, label: string, lx: number, ly: number) {
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={DIM} strokeWidth={1.2} />
      <circle cx={x1} cy={y1} r={1.6} fill={DIM} />
      <circle cx={x2} cy={y2} r={1.6} fill={DIM} />
      <text x={lx} y={ly} fontSize={8} fill={DIM} textAnchor="middle" dominantBaseline="middle">
        {label}
      </text>
    </g>
  );
}

function Box({ f }: { f: ReturnType<typeof flags> }) {
  const x = 26, y = 14, w = 44, h = 34;
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill={f.volume ? FILL : 'none'} stroke={STROKE} strokeWidth={1.3} />
      {f.base ? <rect x={x} y={y + h - 6} width={w} height={6} fill={HIFILL} /> : null}
      {f.lateral ? <rect x={x + w - 6} y={y} width={6} height={h} fill={HIFILL} /> : null}
      {f.section ? <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke="#fb7185" strokeWidth={1.6} /> : null}
      {f.diagonal ? <line x1={x} y1={y + h} x2={x + w} y2={y} stroke="#fbbf24" strokeWidth={1.6} /> : null}
      {f.height ? arrow(x - 8, y + h, x - 8, y, 'h', x - 14, y + h / 2) : null}
      {f.radius ? arrow(x, y + h + 6, x + w, y + h + 6, 'a', x + w / 2, y + h + 14) : null}
    </>
  );
}

function Cylinder({ f }: { f: ReturnType<typeof flags> }) {
  const x = 28, y = 14, w = 40, h = 36;
  return (
    <>
      <ellipse cx={x + w / 2} cy={y} rx={w / 2} ry={5} fill={f.base ? HIFILL : 'none'} stroke={STROKE} strokeWidth={1.2} />
      <rect x={x} y={y} width={w} height={h} fill={f.volume ? FILL : 'none'} stroke="none" />
      <line x1={x} y1={y} x2={x} y2={y + h} stroke={STROKE} strokeWidth={1.3} />
      <line x1={x + w} y1={y} x2={x + w} y2={y + h} stroke={STROKE} strokeWidth={1.3} />
      <ellipse cx={x + w / 2} cy={y + h} rx={w / 2} ry={5} fill="none" stroke={STROKE} strokeWidth={1.2} />
      {f.lateral ? <rect x={x} y={y} width={w} height={h} fill={HIFILL} opacity={0.35} /> : null}
      {f.section ? <line x1={x} y1={y + h / 2} x2={x + w} y2={y + h / 2} stroke="#fb7185" strokeWidth={1.6} /> : null}
      {f.height ? arrow(x - 8, y + h, x - 8, y, 'h', x - 14, y + h / 2) : null}
      {f.radius ? arrow(x + w / 2, y + h + 4, x + w, y + h + 4, 'r', x + (3 * w) / 4, y + h + 12) : null}
      {f.diagonal ? <line x1={x} y1={y} x2={x + w} y2={y + h} stroke="#fbbf24" strokeWidth={1.6} /> : null}
    </>
  );
}

function Cone({ f }: { f: ReturnType<typeof flags> }) {
  const cx = 48, baseY = 50, apexY = 12, rx = 22;
  return (
    <>
      <polygon points={`${cx},${apexY} ${cx - rx},${baseY} ${cx + rx},${baseY}`} fill={f.volume ? FILL : 'none'} stroke={STROKE} strokeWidth={1.3} />
      <ellipse cx={cx} cy={baseY} rx={rx} ry={5} fill={f.base ? HIFILL : 'none'} stroke={STROKE} strokeWidth={1.2} />
      {f.slant ? <line x1={cx} y1={apexY} x2={cx + rx} y2={baseY} stroke="#fbbf24" strokeWidth={1.8} /> : null}
      {f.section ? <line x1={cx - rx / 2} y1={(apexY + baseY) / 2} x2={cx + rx / 2} y2={(apexY + baseY) / 2} stroke="#fb7185" strokeWidth={1.6} /> : null}
      {f.height ? arrow(cx + rx + 8, baseY, cx + rx + 8, apexY, 'h', cx + rx + 14, (apexY + baseY) / 2) : null}
      {f.radius ? arrow(cx, baseY + 8, cx + rx, baseY + 8, 'r', cx + rx / 2, baseY + 16) : null}
      {f.slant ? <text x={cx + rx / 2 + 4} y={(apexY + baseY) / 2} fontSize={8} fill={DIM}>l</text> : null}
    </>
  );
}

function Sphere({ f }: { f: ReturnType<typeof flags> }) {
  const cx = 48, cy = 32, r = 22;
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill={f.volume ? FILL : 'none'} stroke={STROKE} strokeWidth={1.3} />
      <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.35} fill="none" stroke="rgba(125,233,255,0.4)" strokeWidth={1} />
      {f.section ? <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke="#fb7185" strokeWidth={1.6} /> : null}
      {f.radius ? arrow(cx, cy, cx + r, cy, 'r', cx + r / 2, cy - 6) : null}
      {f.diameter ? arrow(cx - r, cy + 8, cx + r, cy + 8, 'd', cx, cy + 16) : null}
    </>
  );
}

function Pyramid({ f }: { f: ReturnType<typeof flags> }) {
  const cx = 48, baseY = 50, apexY = 12, half = 24;
  const apothemX = cx, apothemY = (baseY + apexY) / 2;
  return (
    <>
      <polygon points={`${cx},${apexY} ${cx - half},${baseY} ${cx + half},${baseY}`} fill={f.volume ? FILL : 'none'} stroke={STROKE} strokeWidth={1.3} />
      <line x1={cx - half} y1={baseY} x2={cx + half} y2={baseY} stroke={STROKE} strokeWidth={1.3} />
      {f.base ? <line x1={cx - half} y1={baseY} x2={cx + half} y2={baseY} stroke="#fb7185" strokeWidth={2.2} /> : null}
      {f.slant ? <line x1={cx} y1={apexY} x2={cx + half} y2={baseY} stroke="#fbbf24" strokeWidth={1.8} /> : null}
      {f.apothem ? <line x1={cx} y1={apexY} x2={apothemX} y2={baseY} stroke="#a78bfa" strokeWidth={1.8} strokeDasharray="3 2" /> : null}
      {f.height ? arrow(cx - half - 8, baseY, cx - half - 8, apexY, 'h', cx - half - 14, (apexY + baseY) / 2) : null}
      {f.section ? <line x1={cx - half / 2} y1={(apexY + baseY) / 2 + 4} x2={cx + half / 2} y2={(apexY + baseY) / 2 + 4} stroke="#fb7185" strokeWidth={1.6} /> : null}
    </>
  );
}

function Prism({ f }: { f: ReturnType<typeof flags> }) {
  // hexagon side view-ish: draw a regular hexagon
  const pts = '48,8 78,24 78,48 48,64 18,48 18,24';
  return (
    <g>
      <polygon points={pts} fill={f.volume ? FILL : 'none'} stroke={STROKE} strokeWidth={1.3} />
      {f.base ? <line x1={18} y1={48} x2={48} y2={64} stroke="#fb7185" strokeWidth={2.2} /> : null}
      {f.height ? arrow(8, 48, 8, 24, 'h', 2, 36) : null}
      {f.radius ? arrow(48, 66, 78, 66, 'R', 63, 60) : null}
      {f.diagonal ? <line x1={18} y1={24} x2={78} y2={48} stroke="#fbbf24" strokeWidth={1.6} /> : null}
      {f.section ? <line x1={28} y1={36} x2={68} y2={36} stroke="#fb7185" strokeWidth={1.6} /> : null}
    </g>
  );
}

function FrustumCone({ f }: { f: ReturnType<typeof flags> }) {
  const top = 18, bot = 52, cx = 48, rTop = 12, rBot = 24;
  return (
    <>
      <polygon points={`${cx - rTop},${top} ${cx + rTop},${top} ${cx + rBot},${bot} ${cx - rBot},${bot}`} fill={f.volume ? FILL : 'none'} stroke={STROKE} strokeWidth={1.3} />
      <ellipse cx={cx} cy={top} rx={rTop} ry={4} fill={f.base ? HIFILL : 'none'} stroke={STROKE} strokeWidth={1.2} />
      <ellipse cx={cx} cy={bot} rx={rBot} ry={4} fill="none" stroke={STROKE} strokeWidth={1.2} />
      {f.slant ? <line x1={cx + rTop} y1={top} x2={cx + rBot} y2={bot} stroke="#fbbf24" strokeWidth={1.8} /> : null}
      {f.height ? arrow(cx + rBot + 8, bot, cx + rBot + 8, top, 'h', cx + rBot + 14, (top + bot) / 2) : null}
      {f.radius ? arrow(cx, bot + 6, cx + rBot, bot + 6, 'r₁', cx + rBot / 2, bot + 14) : null}
      {f.section ? <line x1={cx - (rTop + rBot) / 4} y1={(top + bot) / 2} x2={cx + (rTop + rBot) / 4} y2={(top + bot) / 2} stroke="#fb7185" strokeWidth={1.6} /> : null}
    </>
  );
}

function FrustumPyramid({ f }: { f: ReturnType<typeof flags> }) {
  const top = 18, bot = 52, cx = 48, hTop = 12, hBot = 24;
  return (
    <>
      <polygon points={`${cx - hTop},${top} ${cx + hTop},${top} ${cx + hBot},${bot} ${cx - hBot},${bot}`} fill={f.volume ? FILL : 'none'} stroke={STROKE} strokeWidth={1.3} />
      {f.slant ? <line x1={cx + hTop} y1={top} x2={cx + hBot} y2={bot} stroke="#fbbf24" strokeWidth={1.8} /> : null}
      {f.height ? arrow(cx + hBot + 8, bot, cx + hBot + 8, top, 'h', cx + hBot + 14, (top + bot) / 2) : null}
      {f.base ? <line x1={cx - hBot} y1={bot} x2={cx + hBot} y2={bot} stroke="#fb7185" strokeWidth={2.2} /> : null}
      {f.section ? <line x1={cx - (hTop + hBot) / 4} y1={(top + bot) / 2} x2={cx + (hTop + hBot) / 4} y2={(top + bot) / 2} stroke="#fb7185" strokeWidth={1.6} /> : null}
    </>
  );
}

function Polyhedron({ f }: { f: ReturnType<typeof flags> }) {
  // tetrahedron-like
  const pts = '48,10 76,52 20,52 48,10';
  return (
    <g>
      <polygon points={pts} fill={f.volume ? FILL : 'none'} stroke={STROKE} strokeWidth={1.3} />
      <line x1={48} y1={10} x2={48} y2={52} stroke="rgba(125,233,255,0.4)" strokeWidth={1} strokeDasharray="3 2" />
      {f.height ? arrow(12, 52, 12, 10, 'h', 6, 31) : null}
      {f.radius ? arrow(48, 56, 76, 56, 'R', 62, 50) : null}
      {f.diagonal ? <line x1={20} y1={52} x2={76} y2={52} stroke="#fbbf24" strokeWidth={1.6} /> : null}
      {f.section ? <line x1={34} y1={31} x2={62} y2={31} stroke="#fb7185" strokeWidth={1.6} /> : null}
    </g>
  );
}

function shapeFor(kind: SolidKind, f: ReturnType<typeof flags>) {
  switch (kind) {
    case 'box':
      return <Box f={f} />;
    case 'cylinder':
      return <Cylinder f={f} />;
    case 'cone':
      return <Cone f={f} />;
    case 'sphere':
      return <Sphere f={f} />;
    case 'pyramid':
      return <Pyramid f={f} />;
    case 'prism':
      return <Prism f={f} />;
    case 'frustumCone':
      return <FrustumCone f={f} />;
    case 'frustumPyramid':
      return <FrustumPyramid f={f} />;
    case 'tetra':
    case 'octa':
    case 'dodeca':
    case 'icosa':
      return <Polyhedron f={f} />;
    default:
      return <Box f={f} />;
  }
}

function FormulaDiagramBase({ kind, label, className }: Props) {
  const f = flags(label);
  return (
    <svg viewBox="0 0 96 64" className={className ?? 'h-14 w-20 shrink-0'} role="img" aria-label={label}>
      <rect x={0} y={0} width={96} height={64} rx={8} fill="rgba(5,7,13,0.55)" stroke="rgba(255,255,255,0.06)" />
      {shapeFor(kind, f)}
    </svg>
  );
}

export default memo(FormulaDiagramBase);