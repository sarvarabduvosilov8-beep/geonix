import { useMemo, useState } from 'react';
import Scene3D from '../components/Scene3D';
import { Btn, Glass, PanelTitle, Slider } from '../components/ui';
import { fmt } from '../lib/format';
import { V3 } from '../lib/vec';
import { Plane } from '../lib/section';
import {
  distance, planeFromEquation, planeEquation, pointPlaneDistance, pointPlaneFoot,
  planesAngle, linePlaneIntersection, lineFromPoints, linePlaneAngle, planeThroughPoints
} from '../lib/coords';

export default function Coordinates() {
  const [p1, setP1] = useState<V3>([2, 1, 0]);
  const [p2, setP2] = useState<V3>([0, 3, 1]);
  const [p3, setP3] = useState<V3>([-1, 0, 2]);
  const [pa, setPa] = useState({ a: 1, b: 0, c: 0, d: 0 });
  const [pb, setPb] = useState({ a: 0, b: 1, c: 0, d: 0 });

  const planeA = useMemo(() => planeFromEquation(pa.a, pa.b, pa.c, pa.d), [pa]);
  const planeB = useMemo(() => planeFromEquation(pb.a, pb.b, pb.c, pb.d), [pb]);
  const pThrough = useMemo(() => planeThroughPoints([p1, p2, p3]), [p1, p2, p3]);
  const line = useMemo(() => lineFromPoints(p1, p2), [p1, p2]);
  const foot = useMemo(() => (planeA ? pointPlaneFoot(planeA, p1) : null), [planeA, p1]);
  const inter = useMemo(() => (planeA && line ? linePlaneIntersection(line, planeA) : null), [planeA, line]);

  const setPt = (cur: V3, set: (v: V3) => void, idx: number, val: number) => {
    const next: V3 = [...cur] as V3; next[idx] = val; set(next);
  };

  const points = [
    { p: p1, label: 'P1', color: '#fb7185', size: 0.06 },
    { p: p2, label: 'P2', color: '#22d3ee', size: 0.06 },
    { p: p3, label: 'P3', color: '#a78bfa', size: 0.06 }
  ];
  if (foot) points.push({ p: foot, label: 'foot', color: '#34d399', size: 0.05 });
  if (inter) points.push({ p: inter, label: '∩', color: '#fbbf24', size: 0.06 });

  const segments = [{ a: p1, b: p2, color: '#fbbf24' }];
  const planes = [];
  if (planeA) planes.push({ plane: planeA, color: '#66e3ff', size: 6 });
  if (planeB) planes.push({ plane: planeB, color: '#a78bfa', size: 6 });
  if (pThrough) planes.push({ plane: pThrough, color: '#34d399', size: 6 });

  return (
    <div className="grid gap-4 overflow-y-auto thin-scroll lg:grid-cols-[380px_1fr] lg:overflow-visible">
      <Glass className="max-h-[calc(100dvh-160px)] space-y-4 overflow-auto p-4 touch-pan-y">
        <PanelTitle>Koordinatalar</PanelTitle>
        {(['P1', 'P2', 'P3'] as const).map((name, i) => {
          const pt = i === 0 ? p1 : i === 1 ? p2 : p3;
          const set = i === 0 ? setP1 : i === 1 ? setP2 : setP3;
          return (
            <div key={name} className="space-y-1">
              <div className="label">{name}</div>
              <div className="flex gap-1.5">
                {[0, 1, 2].map((k) => (
                  <input
                    key={k}
                    type="number"
                    step={0.5}
                    value={pt[k]}
                    onChange={(e) => setPt(pt, set, k, Number(e.target.value))}
                    className="w-full rounded-lg border border-white/10 bg-black/30 px-2 py-1 mono text-[12px]"
                  />
                ))}
              </div>
            </div>
          );
        })}
        <div className="text-[12px] text-cyan-200">d(P1,P2) = {fmt(distance(p1, p2), 3)}</div>

        <PanelTitle>Tekislik A: ax+by+cz=d</PanelTitle>
        <div className="grid grid-cols-4 gap-1.5">
          {(['a', 'b', 'c', 'd'] as const).map((k) => (
            <input
              key={k}
              type="number"
              step={0.5}
              value={pa[k]}
              onChange={(e) => setPa({ ...pa, [k]: Number(e.target.value) })}
              className="rounded-lg border border-white/10 bg-black/30 px-2 py-1 mono text-[12px]"
              placeholder={k}
            />
          ))}
        </div>
        {planeA && <div className="mono text-[12px] text-cyan-200">{planeEquation(planeA)}</div>}

        <PanelTitle>Tekislik B</PanelTitle>
        <div className="grid grid-cols-4 gap-1.5">
          {(['a', 'b', 'c', 'd'] as const).map((k) => (
            <input
              key={k}
              type="number"
              step={0.5}
              value={pb[k]}
              onChange={(e) => setPb({ ...pb, [k]: Number(e.target.value) })}
              className="rounded-lg border border-white/10 bg-black/30 px-2 py-1 mono text-[12px]"
              placeholder={k}
            />
          ))}
        </div>
        {planeB && <div className="mono text-[12px] text-cyan-200">{planeEquation(planeB)}</div>}
        {planeA && planeB && (
          <div className="text-[12px] text-slate-300">Burchak: {fmt(planesAngle(planeA, planeB), 2)}°</div>
        )}
        {planeA && <div className="text-[12px] text-slate-300">d(P1,A) = {fmt(pointPlaneDistance(planeA, p1), 3)}</div>}

        <PanelTitle>3 nuqta orqali tekislik</PanelTitle>
        <div className="mono text-[12px] text-cyan-200">
          {pThrough ? planeEquation(pThrough) : 'nuqtalar kollinear'}
        </div>

        <PanelTitle>To‘g‘ri chiziq va tekislik</PanelTitle>
        <div className="text-[12px] text-slate-300">chiziq: P1→P2</div>
        {inter ? (
          <div className="mono text-[12px] text-cyan-200">
            Kesishish: ({inter.map((v) => v.toFixed(2)).join(', ')})
          </div>
        ) : (
          <div className="text-[12px] text-rose-300">parallel yoki yo‘q</div>
        )}
        {planeA && line && (
          <div className="text-[12px] text-slate-300">burchak: {fmt(linePlaneAngle(line, planeA), 2)}°</div>
        )}
        {foot && (
          <div className="mono text-[12px] text-slate-300">
            proyeksiya: ({foot.map((v) => v.toFixed(2)).join(', ')})
          </div>
        )}
      </Glass>
      <Glass className="min-h-[320px] overflow-hidden p-2 lg:h-[calc(100dvh-160px)]">
        <Scene3D
          items={[]}
          points={points}
          segments={segments}
          planes={planes}
          showAxes
          view="free"
        />
      </Glass>
    </div>
  );
}
