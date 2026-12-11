import { useMemo, useState } from 'react';
import Scene3D, { CameraView } from '../components/Scene3D';
import SolidPicker from '../components/SolidPicker';
import { Btn, Chip, Glass, PanelTitle, Segmented, Slider, Stat, Toggle } from '../components/ui';
import { fmt } from '../lib/format';
import { SOLID_SPECS, SolidKind, buildSolid, defaultParams, specOf } from '../lib/solids';
import {
  ProjView,
  View2D,
  centroidOfPoints,
  hull2D,
  polygonArea,
  polygonPerimeter,
  projectSolid,
  shapeFromProfile
} from '../lib/project2d';

function OrthoView({
  data,
  active,
  onClick
}: {
  data: View2D;
  active: boolean;
  onClick: () => void;
}) {
  const pad = Math.max(data.width, data.height) * 0.22 + 0.5;
  const w = Math.max(data.width, 0.4) + pad * 2;
  const h = Math.max(data.height, 0.4) + pad * 2;
  const path =
    data.outline
      .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${(x - data.minX + pad).toFixed(4)},${(data.minY + data.height - y + pad).toFixed(4)}`)
      .join(' ') + ' Z';
  const y0 = data.minY + data.height + pad;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative w-full overflow-hidden rounded-xl border bg-[#060b14] text-left transition-colors ${
        active ? 'border-cyan-300/45' : 'border-white/[0.07] hover:border-white/20'
      }`}
    >
      <div className="flex items-center justify-between px-2 pt-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{data.label}</span>
        <span className="mono text-[9px] text-slate-600">
          {fmt(data.width, 2)} × {fmt(data.height, 2)}
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-[130px] w-full sm:h-[150px]" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id={`og-${data.view}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#66e3ff" stopOpacity="0.22" />
            <stop offset="1" stopColor="#a78bfa" stopOpacity="0.12" />
          </linearGradient>
        </defs>
        <g stroke="rgba(148,187,233,0.08)" strokeWidth={w / 260}>
          {Array.from({ length: 7 }).map((_, i) => {
            const t = (i * w) / 6;
            return <line key={i} x1={t} y1={0} x2={t} y2={h} />;
          })}
          {Array.from({ length: 7 }).map((_, i) => {
            const t = (i * h) / 6;
            return <line key={`h${i}`} x1={0} y1={t} x2={w} y2={t} />;
          })}
        </g>
        <path d={path} fill={`url(#og-${data.view})`} stroke="#9fe8ff" strokeWidth={w / 150} strokeLinejoin="round" />
        {data.edges.map(([a, b], i) => (
          <line
            key={i}
            x1={a[0] - data.minX + pad}
            y1={data.minY + data.height - a[1] + pad}
            x2={b[0] - data.minX + pad}
            y2={data.minY + data.height - b[1] + pad}
            stroke="rgba(159,232,255,0.4)"
            strokeWidth={w / 520}
          />
        ))}
        {data.width > 0.2 ? (
          <g stroke="#7dd3fc" strokeWidth={w / 500} opacity="0.85">
            <line x1={pad} y1={y0 + pad * 0.42} x2={pad + data.width} y2={y0 + pad * 0.42} />
            <line x1={pad} y1={y0 + pad * 0.3} x2={pad} y2={y0 + pad * 0.54} />
            <line x1={pad + data.width} y1={y0 + pad * 0.3} x2={pad + data.width} y2={y0 + pad * 0.54} />
            <text
              x={pad + data.width / 2}
              y={y0 + pad * 0.36}
              fill="#bae6fd"
              fontSize={w / 32}
              textAnchor="middle"
              stroke="none"
            >
              {fmt(data.width, 2)}
            </text>
          </g>
        ) : null}
        {data.height > 0.2 ? (
          <g stroke="#a78bfa" strokeWidth={w / 500} opacity="0.85">
            <line x1={pad - pad * 0.42} y1={data.minY + pad} x2={pad - pad * 0.42} y2={data.minY + pad + data.height} />
            <text
              x={pad - pad * 0.55}
              y={data.minY + pad + data.height / 2}
              fill="#ddd6fe"
              fontSize={w / 34}
              textAnchor="middle"
              transform={`rotate(-90 ${pad - pad * 0.55} ${data.minY + pad + data.height / 2})`}
              stroke="none"
            >
              {fmt(data.height, 2)}
            </text>
          </g>
        ) : null}
      </svg>
    </button>
  );
}

export default function Projection() {
  const [kind, setKind] = useState<SolidKind>('box');
  const [params, setParams] = useState<Record<string, number>>(defaultParams('box'));
  const [ortho, setOrtho] = useState(true);
  const [cam, setCam] = useState<CameraView>('free');
  const [activeView, setActiveView] = useState<ProjView | null>(null);
  const [showGrid, setShowGrid] = useState(true);
  const [tab, setTab] = useState<'proj' | 'sketch'>('proj');

  const [profile, setProfile] = useState<[number, number][]>([]);
  const [height, setHeight] = useState(4);
  const [sketchMode, setSketchMode] = useState<'prism' | 'pyramid'>('prism');

  const solid = useMemo(() => buildSolid(kind, params), [kind, params]);
  const spec = specOf(kind);
  const views = useMemo(
    () => (['front', 'side', 'top'] as ProjView[]).map((v) => projectSolid(solid, v)),
    [solid]
  );

  const sketchSolid = useMemo(
    () => (profile.length >= 3 ? shapeFromProfile(profile, height, sketchMode) : null),
    [profile, height, sketchMode]
  );
  const hull = useMemo(() => hull2D(profile), [profile]);
  const baseArea = useMemo(() => (hull.length >= 3 ? polygonArea(hull) : 0), [hull]);
  const basePerim = useMemo(() => (hull.length >= 3 ? polygonPerimeter(hull) : 0), [hull]);
  const sketchVolume = sketchMode === 'prism' ? baseArea * height : (baseArea * height) / 3;

  const goView = (v: ProjView) => {
    setActiveView(v);
    setCam(v);
    setTab('proj');
  };

  const sketchClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 10 - 5;
    const y = ((e.clientY - r.top) / r.height) * 10 - 5;
    const px = Math.round(x * 2) / 2;
    const py = Math.round(y * 2) / 2;
    setProfile((prev) => [...prev, [px, py]]);
  };

  const left = (
    <div className="space-y-3">
      <Glass className="p-3">
        <PanelTitle>Rejim</PanelTitle>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'proj', label: 'Proyeksiya' },
            { value: 'sketch', label: '2D → 3D' }
          ]}
        />
      </Glass>

      {tab === 'proj' ? (
        <>
          <Glass className="p-3">
            <PanelTitle>Jism</PanelTitle>
            <SolidPicker kind={kind} onSelect={(k) => { setKind(k); setParams(defaultParams(k)); }} />
          </Glass>
          <Glass className="p-3">
            <PanelTitle right={<span className="text-[10px] text-slate-500">{solid.name}</span>}>O‘lchamlar</PanelTitle>
            {spec.params.map((ps) => (
              <Slider
                key={ps.key}
                label={ps.label}
                value={params[ps.key] ?? ps.def}
                min={ps.min}
                max={ps.max}
                step={ps.step}
                integer={ps.integer}
                onChange={(v) => setParams((prev) => ({ ...prev, [ps.key]: v }))}
              />
            ))}
          </Glass>
        </>
      ) : (
        <>
          <Glass className="p-3">
            <PanelTitle right={<span className="text-[10px] text-slate-500">{profile.length} nuqta</span>}>
              2D asos chizmasi
            </PanelTitle>
            <p className="mb-2 text-[11px] leading-relaxed text-slate-400">
              Pastdagi maydonga bosing — asos ko‘pburchagi nuqtalari qo‘shiladi. Tizim qavariq konturni hisoblab, 3D
              jism yasaydi. Nuqtalar (x; z) tekisligida yotadi.
            </p>
            <svg
              viewBox="-5 -5 10 10"
              className="h-[180px] w-full cursor-crosshair rounded-xl border border-white/[0.08] bg-[#060b14]"
              onClick={sketchClick}
            >
              <defs>
                <pattern id="sg" width="1" height="1" patternUnits="userSpaceOnUse">
                  <path d="M1 0H0V1" fill="none" stroke="rgba(148,187,233,0.12)" strokeWidth="0.03" />
                </pattern>
              </defs>
              <rect x="-5" y="-5" width="10" height="10" fill="url(#sg)" />
              <line x1="-5" y1="0" x2="5" y2="0" stroke="rgba(148,187,233,0.25)" strokeWidth="0.04" />
              <line x1="0" y1="-5" x2="0" y2="5" stroke="rgba(148,187,233,0.25)" strokeWidth="0.04" />
              {hull.length >= 2 ? (
                <polygon
                  points={hull.map(([x, y]) => `${x},${y}`).join(' ')}
                  fill="rgba(102,227,255,0.14)"
                  stroke="#7dd3fc"
                  strokeWidth="0.08"
                  strokeLinejoin="round"
                />
              ) : null}
              {profile.map(([x, y], i) => (
                <g key={i}>
                  <circle cx={x} cy={y} r="0.16" fill="#ffe58a" />
                  <text x={x + 0.2} y={y - 0.18} fontSize="0.34" fill="#fde68a">
                    {String.fromCharCode(65 + i)}
                  </text>
                </g>
              ))}
            </svg>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <Stat label="Asos yuzasi" value={fmt(baseArea, 2)} unit="kv.b." accent />
              <Stat label="Asos perimetri" value={fmt(basePerim, 2)} unit="birlik" />
            </div>
          </Glass>
          <Glass className="p-3">
            <PanelTitle>3D jism</PanelTitle>
            <Segmented
              value={sketchMode}
              onChange={setSketchMode}
              options={[
                { value: 'prism', label: 'Prizma' },
                { value: 'pyramid', label: 'Piramida' }
              ]}
            />
            <Slider label="Balandlik h" value={height} min={1} max={10} step={0.5} onChange={setHeight} unit="birlik" />
            <div className="mt-1 grid grid-cols-2 gap-1.5">
              <Stat label="Hajm" value={fmt(sketchVolume, 2)} unit="kub birlik" accent />
              <Stat label="Yon sirt" value={fmt(basePerim * height, 2)} unit="kv. birlik" />
            </div>
            <div className="mt-2 flex gap-1.5">
              <Btn onClick={() => setProfile((p) => p.slice(0, -1))} className="flex-1 justify-center text-[11.5px]">
                Orqaga
              </Btn>
              <Btn onClick={() => setProfile([])} className="flex-1 justify-center text-[11.5px]">
                Tozalash
              </Btn>
            </div>
          </Glass>
        </>
      )}
    </div>
  );

  return (
    <div className="h-full overflow-y-auto px-3 pb-[calc(4.5rem+env(safe-area-inset-bottom))] pt-3 thin-scroll lg:grid lg:h-full lg:grid-cols-[272px_minmax(0,1fr)_430px] lg:gap-3 lg:overflow-hidden lg:pb-3 xl:grid-cols-[286px_minmax(0,1fr)_500px]">
      <aside className="mb-3 space-y-3 lg:mb-0 lg:min-h-0 lg:overflow-y-auto lg:pr-0.5 thin-scroll">{left}</aside>

      <section className="relative mb-3 h-[40dvh] min-h-[270px] lg:mb-0 lg:h-full">
        <Glass className="h-full overflow-hidden">
          <Scene3D
            items={
              tab === 'sketch' && sketchSolid
                ? [{ id: 'sketch', solid: sketchSolid, color: '#a78bfa', opacity: 0.4, showEdges: true, showVertices: true }]
                : [{ id: 'main', solid, color: '#8fe4ff', opacity: 0.38, showEdges: true, showVertices: true }]
            }
            view={cam}
            ortho={ortho}
            showAxes
            showGrid={showGrid}
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5">
            <div className="pointer-events-auto flex flex-wrap gap-1 rounded-xl border border-white/10 bg-black/40 p-1 backdrop-blur-xl">
              {(
                [
                  ['free', '3D'],
                  ['front', 'Old'],
                  ['side', 'Yon'],
                  ['top', 'Yuqori']
                ] as [CameraView, string][]
              ).map(([v, l]) => (
                <Chip
                  key={v}
                  active={cam === v}
                  onClick={() => {
                    setCam(v);
                    setActiveView(v === 'free' ? null : (v as ProjView));
                  }}
                  className="px-2 py-1 text-[11px]"
                >
                  {l}
                </Chip>
              ))}
              <Chip active={ortho} onClick={() => setOrtho((v) => !v)} className="px-2 py-1 text-[11px]">
                {ortho ? 'Ortogonal' : 'Perspektiv'}
              </Chip>
            </div>
          </div>
          <div className="pointer-events-none absolute bottom-2 left-2 rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-[10px] text-slate-300 backdrop-blur-xl">
            {tab === 'sketch'
              ? `${profile.length} nuqta · h = ${fmt(height, 1)}`
              : activeView
              ? `${activeView === 'front' ? 'Old' : activeView === 'side' ? 'Yon' : 'Yuqori'} ko‘rinishga bog‘langan`
              : 'Chizmani bosing — kamera o‘sha ko‘rinishga o‘tadi'}
          </div>
        </Glass>
      </section>

      <aside className="space-y-3 lg:min-h-0 lg:overflow-y-auto lg:pl-0.5 thin-scroll">
        <Glass className="p-3">
          <PanelTitle
            right={<span className="text-[10px] text-slate-500">real vaqt</span>}
          >
            Uch proyeksiya
          </PanelTitle>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {views.map((v) => (
              <OrthoView key={v.view} data={v} active={activeView === v.view} onClick={() => goView(v.view)} />
            ))}
            <div className="hidden flex-col justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5 xl:flex">
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Bog‘lanish</div>
                <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">
                  Chizmani bossangiz, 3D model shu tomondan ortogonal ko‘rinishda ochiladi. O‘lchamlar haqiqiy
                  hisobdan olinadi.
                </p>
              </div>
              <div className="mt-2 space-y-1">
                <Toggle label="To‘r (grid)" checked={showGrid} onChange={setShowGrid} />
                <Toggle label="Ortogonal ko‘rinish" checked={ortho} onChange={setOrtho} />
              </div>
            </div>
          </div>
        </Glass>

        {tab === 'proj' ? (
          <Glass className="p-3">
            <PanelTitle>O‘lchamlar</PanelTitle>
            <div className="grid grid-cols-2 gap-1.5">
              <Stat label="Old ko‘rinish eni" value={fmt(views[0].width, 2)} unit="birlik" />
              <Stat label="Old ko‘rinish balandligi" value={fmt(views[0].height, 2)} unit="birlik" />
              <Stat label="Yon ko‘rinish eni" value={fmt(views[1].width, 2)} unit="birlik" />
              <Stat label="Yuqori ko‘rinish eni" value={fmt(views[2].width, 2)} unit="birlik" />
              <Stat label="Yuqori ko‘rinish chuqurligi" value={fmt(views[2].height, 2)} unit="birlik" />
              <Stat
                label="Fazoviy diagonal"
                value={fmt(Math.hypot(views[0].width, views[0].height, views[1].width), 2)}
                unit="birlik"
                accent
              />
            </div>
            <p className="mt-2 text-[10.5px] leading-relaxed text-slate-500">
              Old ko‘rinish — XY tekisligi, yon — ZY, yuqori — XZ. Silliq jismlar ko‘pburchakli approksimatsiya bilan
              chiziladi, shuning uchun qiymatlar asl qiymatga juda yaqin.
            </p>
          </Glass>
        ) : (
          <Glass className="p-3">
            <PanelTitle>Chizma → model</PanelTitle>
            {profile.length < 3 ? (
              <p className="text-[11.5px] leading-relaxed text-slate-400">
                Asos uchun kamida 3 ta nuqta qo‘ying. Nuqtalar qavariq konturga keltiriladi, so‘ng $h$ balandlikda
                prizma yoki piramida yasaladi.
              </p>
            ) : (
              <div className="space-y-1.5">
                <div className="rounded-lg border border-white/[0.07] bg-black/25 px-2.5 py-2">
                  <div className="label normal-case tracking-normal text-slate-400">Asos yuzasi (shoelace)</div>
                  <div className="mono text-[11.5px] text-emerald-300">A = {fmt(baseArea, 4)} kv. birlik</div>
                </div>
                <div className="rounded-lg border border-white/[0.07] bg-black/25 px-2.5 py-2">
                  <div className="label normal-case tracking-normal text-slate-400">Hajm</div>
                  <div className="mono text-[11.5px] text-slate-300">
                    {sketchMode === 'prism' ? 'V = A · h' : 'V = ⅓ · A · h'} = {fmt(sketchVolume, 4)} kub birlik
                  </div>
                </div>
                <div className="rounded-lg border border-white/[0.07] bg-black/25 px-2.5 py-2">
                  <div className="label normal-case tracking-normal text-slate-400">Kontur nuqtalari</div>
                  <div className="mono text-[10.5px] leading-relaxed text-slate-400">
                    {hull.map((p, i) => (
                      <span key={i} className="mr-1.5 inline-block">
                        {String.fromCharCode(65 + i)}({fmt(p[0], 1)}; {fmt(p[1], 1)})
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-[10.5px] leading-relaxed text-slate-500">
                  Markaz: ({fmt(centroidOfPoints(hull)[0], 2)}; {fmt(centroidOfPoints(hull)[1], 2)}) · 3D sahna avtomatik
                  yangilanadi.
                </p>
              </div>
            )}
          </Glass>
        )}
      </aside>
    </div>
  );
}
