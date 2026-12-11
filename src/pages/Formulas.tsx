import { useMemo, useState } from 'react';
import Scene3D from '../components/Scene3D';
import SolidPicker from '../components/SolidPicker';
import { Btn, Glass, PanelTitle, Segmented, Slider } from '../components/ui';
import { fmt } from '../lib/format';
import { SOLID_SPECS, SolidKind, buildSolid, defaultParams, specOf } from '../lib/solids';
import { formulaCatalog, FORMULA_GROUPS } from '../lib/formulas';

export default function Formulas() {
  const [kind, setKind] = useState<SolidKind>('box');
  const [params, setParams] = useState<Record<string, number>>(defaultParams('box'));
  const [group, setGroup] = useState<string>('all');
  const spec = specOf(kind);
  const catalog = useMemo(() => formulaCatalog(kind, params), [kind, params]);
  const filtered = group === 'all' ? catalog : catalog.filter((f) => f.group === group);
  const solid = useMemo(() => buildSolid(kind, params), [kind, params]);

  return (
    <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <Glass className="p-4">
        <PanelTitle>Formulalar</PanelTitle>
        <SolidPicker
          kind={kind}
          onSelect={(k) => {
            setKind(k);
            setParams(defaultParams(k));
          }}
        />
        {spec.params.map((p) => (
          <Slider
            key={p.key}
            label={p.label}
            value={params[p.key]}
            min={p.min}
            max={p.max}
            step={p.step}
            integer={p.integer}
            onChange={(v) => setParams({ ...params, [p.key]: v })}
          />
        ))}
        <div className="mt-3 flex flex-wrap gap-1.5">
          <ChipBtn active={group === 'all'} onClick={() => setGroup('all')}>
            Barchasi
          </ChipBtn>
          {FORMULA_GROUPS.map((g) => (
            <ChipBtn key={g.id} active={group === g.id} onClick={() => setGroup(g.id)}>
              {g.name}
            </ChipBtn>
          ))}
        </div>
      </Glass>
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Glass className="max-h-[calc(100vh-160px)] overflow-auto p-4">
          <div className="mb-2 text-[11px] text-slate-500">{filtered.length} ta formula</div>
          <div className="grid gap-2 sm:grid-cols-2">
            {filtered.map((f, i) => (
              <div key={i} className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
                <div className="text-[11px] text-slate-400">{f.label}</div>
                <div className="mono mt-1 text-[13px] text-cyan-200">{f.formula}</div>
                <div className="mt-1 text-[11px] text-slate-300">
                  = {Number.isFinite(f.value) ? f.value.toFixed(4) : '—'} {f.unit}
                </div>
                {f.note ? <div className="mt-1 text-[10px] text-slate-500">{f.note}</div> : null}
              </div>
            ))}
          </div>
        </Glass>
        <Glass className="overflow-hidden p-2">
          <Scene3D items={[{ id: 's', solid }]} view="free" />
        </Glass>
      </div>
    </div>
  );
}

function ChipBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: any }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`btn px-2.5 py-1.5 text-[12px] ${active ? 'btn-active' : ''}`}
    >
      {children}
    </button>
  );
}
