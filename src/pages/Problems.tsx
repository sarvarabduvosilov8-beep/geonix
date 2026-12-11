import { useMemo, useState } from 'react';
import Scene3D from '../components/Scene3D';
import { Btn, Chip, Glass, PanelTitle, Slider } from '../components/ui';
import { fmt } from '../lib/format';
import { evaluateAnswer } from '../lib/metrics';
import { LEVELS, Level, PROBLEMS, Problem } from '../lib/problems';
import { buildSolid } from '../lib/solids';

export default function Problems() {
  const [level, setLevel] = useState<Level | 'all'>('all');
  const [activeId, setActiveId] = useState(PROBLEMS[0].id);
  const [states, setStates] = useState<Record<string, { params: Record<string, number>; input: string; checked: boolean; showSolution: boolean }>>({});

  const problem = PROBLEMS.find((p) => p.id === activeId) ?? PROBLEMS[0];

  const state =
    states[problem.id] ?? {
      params: { ...problem.params },
      input: '',
      checked: false,
      showSolution: false
    };

  const setState = (patch: Partial<typeof state>) =>
    setStates((prev) => ({ ...prev, [problem.id]: { ...state, ...patch } }));

  const solid = useMemo(() => buildSolid(problem.kind, state.params), [problem.kind, state.params]);
  const answer = useMemo(() => evaluateAnswer(problem.answerExpr, state.params) ?? 0, [problem.answerExpr, state.params]);
  const userValue = useMemo(() => {
    if (!state.input.trim()) return null;
    const cleaned = state.input
      .replace(/π/g, 'pi')
      .replace(/,/g, '.')
      .replace(/[^0-9eE+\-*/(). a-zA-Z]/g, '')
      .trim();
    if (!cleaned) return null;
    return evaluateAnswer(cleaned, {});
  }, [state.input]);

  const correct = userValue !== null && Math.abs(userValue - answer) <= Math.max(0.02, Math.abs(answer) * 0.011);

  const filtered = level === 'all' ? PROBLEMS : PROBLEMS.filter((p) => p.level === level);

  const select = (p: Problem) => {
    setActiveId(p.id);
    setStates((prev) => ({
      ...prev,
      [p.id]: prev[p.id] ?? { params: { ...p.params }, input: '', checked: false, showSolution: false }
    }));
  };

  return (
    <div className="h-full overflow-y-auto px-3 pb-6 pt-3 lg:grid lg:h-full lg:grid-cols-[310px_minmax(0,1fr)_360px] lg:gap-3 lg:overflow-hidden thin-scroll">
      <aside className="mb-3 space-y-3 lg:mb-0 lg:min-h-0 lg:overflow-y-auto lg:pr-0.5 thin-scroll">
        <Glass className="p-3">
          <PanelTitle>Daraja</PanelTitle>
          <div className="flex flex-wrap gap-1.5">
            <Chip active={level === 'all'} onClick={() => setLevel('all')}>
              Barchasi
            </Chip>
            {LEVELS.map((l) => (
              <Chip key={l.id} active={level === l.id} onClick={() => setLevel(l.id)}>
                <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full" style={{ background: l.color }} />
                {l.name}
              </Chip>
            ))}
          </div>
        </Glass>

        <Glass className="p-2">
          <div className="max-h-[42vh] space-y-1 overflow-y-auto thin-scroll lg:max-h-none">
            {filtered.map((p) => {
              const lv = LEVELS.find((l) => l.id === p.level)!;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => select(p)}
                  className={`w-full rounded-xl border px-2.5 py-2 text-left transition-colors ${
                    activeId === p.id
                      ? 'border-cyan-300/40 bg-cyan-300/10'
                      : 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-slate-100">{p.title}</span>
                    <span className="shrink-0 text-[9px] font-semibold" style={{ color: lv.color }}>
                      {lv.name}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </Glass>
      </aside>

      <section className="relative mb-3 h-[40dvh] min-h-[270px] lg:mb-0 lg:h-full">
        <Glass className="h-full overflow-hidden">
          <Scene3D
            items={[{ id: 'p', solid, showEdges: true, opacity: 0.38, color: '#9ff0ff' }]}
            view="free"
            showGrid
            showAxes
          />
          <div className="pointer-events-none absolute bottom-2 left-2 rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-[10px] text-slate-300 backdrop-blur-xl">
            {problem.title} · modelni aylantiring
          </div>
        </Glass>
      </section>

      <aside className="space-y-3 lg:min-h-0 lg:overflow-y-auto lg:pl-0.5 thin-scroll">
        <Glass className="p-3.5">
          <PanelTitle
            right={
              <span
                className="text-[9.5px] font-semibold uppercase"
                style={{ color: LEVELS.find((l) => l.id === problem.level)?.color }}
              >
                {LEVELS.find((l) => l.id === problem.level)?.name}
              </span>
            }
          >
            Masala
          </PanelTitle>
          <p className="text-[12.5px] leading-relaxed text-slate-200">{problem.text}</p>

          <div className="mt-3 border-t border-white/[0.07] pt-2">
            <PanelTitle>O‘lchamlarni o‘zgartiring</PanelTitle>
            {problem.controls.map((c) => (
              <Slider
                key={c.key}
                label={c.label}
                value={state.params[c.key] ?? c.def}
                min={c.min}
                max={c.max}
                step={c.step}
                onChange={(v) => {
                  const next = { ...state.params, [c.key]: v };
                  if (problem.cubeSync && c.key === 'a') {
                    next.b = v;
                    next.c = v;
                  }
                  setState({ params: next, checked: false });
                }}
              />
            ))}
            <Btn
              onClick={() => setState({ params: { ...problem.params }, input: '', checked: false, showSolution: false })}
              className="mt-1 w-full justify-center text-[11.5px]"
            >
              Boshlang‘ich qiymatlar
            </Btn>
          </div>

          <div className="mt-3 border-t border-white/[0.07] pt-3">
            <p className="mb-1.5 text-[12.5px] font-medium text-cyan-100">{problem.question}</p>
            <div className="flex gap-1.5">
              <input
                value={state.input}
                onChange={(e) => setState({ input: e.target.value, checked: false })}
                placeholder="javob…"
                inputMode="decimal"
                className="mono min-w-0 flex-1 rounded-xl border border-white/10 bg-black/35 px-3 py-2 text-[13px] text-white outline-none transition-colors placeholder:text-slate-600 focus:border-cyan-300/50"
              />
              <Btn primary onClick={() => { setState({ checked: true }); if (userValue !== null && Math.abs(userValue - answer) <= Math.max(0.02, Math.abs(answer) * 0.011)) { fetch('/api/student/activity', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'problem_solved', detail: problem.id, score: 1 }) }).catch(() => {}); } }} className="shrink-0">
                Tekshirish
              </Btn>
            </div>
            {state.checked ? (
              <div
                className={`mt-2 rounded-xl border px-3 py-2 text-[12px] ${
                  correct
                    ? 'border-emerald-300/35 bg-emerald-400/10 text-emerald-200'
                    : 'border-rose-300/35 bg-rose-400/10 text-rose-200'
                }`}
              >
                {correct
                  ? `To‘g‘ri! Javob ${fmt(answer, 2)} ${problem.unit}`
                  : userValue === null
                  ? 'Javobni kiriting yoki ifoda yozing (masalan 2*pi*3^2)'
                  : `Hali to‘g‘ri emas. ${problem.unit} birligini tekshiring va formulani qayta ko‘rib chiqing.`}
              </div>
            ) : null}
            <div className="mt-2 flex items-center gap-1.5">
              <Btn onClick={() => setState({ showSolution: !state.showSolution })} className="text-[11.5px]">
                {state.showSolution ? 'Yechimni yashirish' : 'Yechimni ko‘rsatish'}
              </Btn>
              <Btn
                onClick={() => setState({ input: answer.toFixed(2).replace('.', ','), checked: true })}
                className="text-[11.5px]"
              >
                Javobni to‘ldirish
              </Btn>
            </div>
            {state.showSolution ? (
              <ol className="mt-2 space-y-1 rounded-xl border border-white/[0.08] bg-black/30 px-3 py-2">
                {problem.solution(state.params, answer).map((s, i) => (
                  <li key={i} className="mono flex gap-2 text-[11.5px] leading-relaxed text-slate-300">
                    <span className="text-cyan-300">{i + 1}.</span>
                    <span className={i === 0 ? 'text-slate-200' : ''}>{s}</span>
                  </li>
                ))}
              </ol>
            ) : null}
          </div>
        </Glass>
      </aside>
    </div>
  );
}