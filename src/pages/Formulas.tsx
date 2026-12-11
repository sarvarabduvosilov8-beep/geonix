import { useMemo, useState } from 'react';
import { Chip, Glass, PanelTitle, Stat } from '../components/ui';
import { fmt } from '../lib/format';
import { computeSolidMath } from '../lib/metrics';
import { SOLID_SPECS, SolidKind, buildSolid, defaultParams } from '../lib/solids';
import { FORMULA_GROUPS, FormulaGroup, formulaCatalog } from '../lib/formulas';
import SolidPicker from '../components/SolidPicker';
import FormulaDiagram from '../components/FormulaDiagram';

const THEORY: Record<string, string> = {
  box: 'To‘g‘ri burchakli parallelepiped — 6 ta to‘g‘ri to‘rtburchak yoq. Kub — barcha qirralari teng bo‘lgan xususiy hol.',
  prism: 'Prizma — ikkita teng parallel asos va parallelogramm yon yoqlar. Muntazam prizmada asos muntazam ko‘pburchak.',
  pyramid: 'Piramida — asos va bitta uchdan iborat. Muntazam piramidada balandlik asos markazidan tushadi.',
  cylinder: 'Silindr — aylana asoslarni tutashtiruvchi silindrik sirt. O‘q kesimi to‘g‘ri to‘rtburchak.',
  cone: 'Konus — aylana asos va uch. Yasovchi l = √(r² + h²).',
  sphere: 'Shar — markazdan teng uzoqlikdagi nuqtalar to‘plami. Istalgan tekislik kesimi aylana.',
  frustumCone: 'Kesik konus — konusni asosga parallel tekislik bilan kesishdan hosil bo‘ladi.',
  frustumPyramid: 'Kesik piramida — piramidani asosga parallel kesishdan hosil bo‘ladi.',
  tetra: 'Tetraedr — 4 ta teng tomonli uchburchak yoq, 4 uch, 6 qirra.',
  octa: 'Oktaedr — 8 ta teng tomonli uchburchak yoq, 6 uch, 12 qirra.',
  dodeca: 'Dodekaedr — 12 ta muntazam beshburchak yoq, 20 uch, 30 qirra.',
  icosa: 'Ikosaedr — 20 ta teng tomonli uchburchak yoq, 12 uch, 30 qirra.'
};

export default function Formulas() {
  const [kind, setKind] = useState<SolidKind>('box');
  const [group, setGroup] = useState<FormulaGroup | 'all'>('all');
  const [query, setQuery] = useState('');

  const params = useMemo(() => defaultParams(kind), [kind]);
  const solid = useMemo(() => buildSolid(kind, params), [kind, params]);
  const math = useMemo(() => computeSolidMath(solid), [solid]);
  const catalog = useMemo(() => formulaCatalog(kind, params), [kind, params]);
  const spec = SOLID_SPECS.find((s) => s.kind === kind)!;

  const filtered = catalog.filter((f) => {
    if (group !== 'all' && f.group !== group) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return f.label.toLowerCase().includes(q) || f.formula.toLowerCase().includes(q);
  });

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: catalog.length };
    for (const g of FORMULA_GROUPS) map[g.id] = catalog.filter((f) => f.group === g.id).length;
    return map;
  }, [catalog]);

  const volume = math.measures.find((m) => m.key === 'V');
  const area = math.measures.find((m) => m.key === 'S');

  return (
    <div className="h-full overflow-y-auto px-3 pb-6 pt-3 thin-scroll">
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-3 grid gap-3 lg:grid-cols-[300px_minmax(0,1fr)]">
          <div className="space-y-3">
            <Glass className="p-3">
              <PanelTitle right={<span className="text-[10px] text-slate-500">{catalog.length} formula</span>}>
                Jismni tanlang
              </PanelTitle>
              <SolidPicker kind={kind} onSelect={setKind} />
            </Glass>

            <Glass className="p-3">
              <PanelTitle>{spec.name}</PanelTitle>
              <p className="text-[11.5px] leading-relaxed text-slate-400">{THEORY[kind]}</p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <Stat label="Hajm (standart)" value={fmt(volume?.value ?? 0, 2)} unit="kub birlik" accent />
                <Stat label="Sirt yuzasi" value={fmt(area?.value ?? 0, 2)} unit="kv. birlik" />
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                {math.symbols.map((s) => (
                  <span
                    key={s.symbol}
                    className="rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-300"
                  >
                    <span className="mono text-cyan-200">{s.symbol}</span> = {fmt(s.value, 2)}
                  </span>
                ))}
              </div>
            </Glass>

            <Glass className="hidden p-3 xl:block">
              <PanelTitle>Formula guruhlari</PanelTitle>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setGroup('all')}
                  className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-[11.5px] ${
                    group === 'all' ? 'bg-white/[0.1] text-white' : 'text-slate-400 hover:bg-white/[0.04]'
                  }`}
                >
                  <span>Barchasi</span>
                  <span className="mono text-[10px] text-slate-500">{counts.all}</span>
                </button>
                {FORMULA_GROUPS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGroup(g.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-[11.5px] ${
                      group === g.id ? 'bg-white/[0.1] text-white' : 'text-slate-400 hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="text-left">
                      {g.name}
                      <span className="block text-[9px] text-slate-600">{g.hint}</span>
                    </span>
                    <span className="mono text-[10px] text-slate-500">{counts[g.id]}</span>
                  </button>
                ))}
              </div>
            </Glass>
          </div>

          <div className="space-y-3">
            <Glass className="p-3">
              <div className="mb-2 flex flex-wrap items-center gap-1.5 xl:hidden">
                <Chip active={group === 'all'} onClick={() => setGroup('all')}>
                  Barchasi
                </Chip>
                {FORMULA_GROUPS.map((g) => (
                  <Chip key={g.id} active={group === g.id} onClick={() => setGroup(g.id)}>
                    {g.name}
                  </Chip>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Formula yoki nom bo‘yicha qidirish…"
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white outline-none placeholder:text-slate-600 focus:border-cyan-300/50"
                />
                <span className="mono shrink-0 rounded-lg border border-white/[0.07] bg-white/[0.03] px-2 py-1.5 text-[10px] text-slate-400">
                  {filtered.length} / {catalog.length}
                </span>
              </div>
            </Glass>

            <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((f, i) => (
                <div
                  key={`${f.group}-${f.label}-${i}`}
                  className="flex min-h-[96px] flex-col justify-between rounded-2xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5 transition-colors hover:border-cyan-300/25 hover:bg-white/[0.04]"
                >
                  <div className="flex items-start gap-2.5">
                    <FormulaDiagram kind={kind} label={f.label} className="h-16 w-24 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11.5px] font-medium leading-snug text-slate-200">{f.label}</span>
                        <span className="rounded-full border border-white/[0.07] px-1.5 py-0.5 text-[8.5px] uppercase tracking-wider text-slate-500">
                          {FORMULA_GROUPS.find((g) => g.id === f.group)?.name}
                        </span>
                      </div>
                      <div className="mono mt-1 text-[12.5px] leading-relaxed text-cyan-100">{f.formula}</div>
                    </div>
                  </div>
                  <div className="mt-1.5 flex items-end justify-between gap-2">
                    <span className="text-[9.5px] leading-tight text-slate-500">{f.note ?? ''}</span>
                    <span className="mono shrink-0 text-right text-[11px] font-semibold text-emerald-300">
                      {Number.isFinite(f.value) ? fmt(f.value, 3) : '—'}
                      {f.unit ? <span className="ml-1 text-[9px] font-normal text-slate-500">{f.unit}</span> : null}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            {filtered.length === 0 ? (
              <Glass className="p-6 text-center text-[12px] text-slate-400">Bu shart bo‘yicha formula topilmadi.</Glass>
            ) : null}

            <Glass className="p-3">
              <PanelTitle right={<span className="text-[10px] text-slate-500">deterministik</span>}>
                Kesim yuzasi qanday hisoblanadi
              </PanelTitle>
              <div className="grid gap-2 text-[11.5px] leading-relaxed text-slate-400 sm:grid-cols-2">
                <p>
                  Tekislik tenglamasi: <span className="mono text-slate-200">n · x = d</span>. Har bir yoq tekislik bilan
                  kesilib, kesishish nuqtalari topiladi va yopiq konturga ulanadi.
                </p>
                <p>
                  Yuza: <span className="mono text-slate-200">A = ½ |Σ (xᵢyᵢ₊₁ − xᵢ₊₁yᵢ)|</span>, perimetr:{' '}
                  <span className="mono text-slate-200">P = Σ |Kᵢ₊₁ − Kᵢ|</span>. Kontur o‘z tekisligiga proyeksiyalanadi,
                  so‘ng shoelace formulasi qo‘llanadi.
                </p>
              </div>
              <p className="mt-1.5 text-[10px] leading-relaxed text-slate-500">
                Silliq jismlar (silindr, konus, shar) 96/30×60 bo‘lakli ko‘pburchak bilan ifodalanadi — shuning uchun
                kesim qiymatlari asl qiymatga juda yaqin, lekin aynan teng emas.
              </p>
            </Glass>
          </div>
        </div>
      </div>
    </div>
  );
}