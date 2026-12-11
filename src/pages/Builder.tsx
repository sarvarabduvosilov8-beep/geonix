import { useMemo, useState } from 'react';
import Scene3D from '../components/Scene3D';
import { Btn, Glass, PanelTitle, Segmented, Slider } from '../components/ui';
import { SOLID_SPECS, SolidKind, buildSolid, defaultParams, specOf } from '../lib/solids';
import { shapeFromProfile, polygonArea, polygonPerimeter } from '../lib/project2d';

export default function Builder() {
  const [text, setText] = useState('0,0; 4,0; 4,3; 1,4; -1,2');
  const [height, setHeight] = useState(3);
  const [mode, setMode] = useState<'prism' | 'pyramid'>('prism');

  const profile = useMemo(() => {
    const pts: [number, number][] = [];
    for (const part of text.split(/[;\n]/)) {
      const [x, z] = part.split(',').map((v) => Number(v.trim()));
      if (Number.isFinite(x) && Number.isFinite(z)) pts.push([x, z]);
    }
    return pts;
  }, [text]);

  const solid = useMemo(() => shapeFromProfile(profile, height, mode), [profile, height, mode]);

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <Glass className="space-y-4 p-4">
        <PanelTitle>2D → 3D konstruktor</PanelTitle>
        <div className="text-[11px] text-slate-400">
          Poligon nuqtalarini "x,z" formatida, ";" bilan ajrating.
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          className="w-full rounded-xl border border-white/10 bg-black/30 p-2 mono text-[12px]"
        />
        <Segmented
          options={[
            { value: 'prism', label: 'Prizma' },
            { value: 'pyramid', label: 'Piramida' }
          ]}
          value={mode}
          onChange={(v) => setMode(v as 'prism' | 'pyramid')}
        />
        <Slider label="Balandlik" value={height} min={0.5} max={12} step={0.5} onChange={setHeight} unit="birlik" />
        <div className="text-[12px] text-slate-300">
          Nuqtalar: {profile.length} · Yuzasi: {polygonArea(profile).toFixed(3)} · Perimetr:{' '}
          {polygonPerimeter(profile).toFixed(3)}
        </div>
        {!solid && <div className="text-[12px] text-rose-300">Kamida 3 nuqta kerak.</div>}
      </Glass>
      <Glass className="overflow-hidden p-2">
        {solid ? (
          <Scene3D items={[{ id: 'b', solid, color: '#a78bfa' }]} view="free" />
        ) : (
          <div className="flex h-full items-center justify-center text-[12px] text-slate-500">
            Poligon kiriting.
          </div>
        )}
      </Glass>
    </div>
  );
}
