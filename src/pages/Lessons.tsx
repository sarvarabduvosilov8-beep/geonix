import { useEffect, useMemo, useState } from 'react';
import Scene3D from '../components/Scene3D';
import { Btn, Glass, PanelTitle } from '../components/ui';
import SpeakButton from '../components/SpeakButton';
import { subscribe, type SpeechState } from '../lib/speech';
import { computeSection } from '../lib/section';
import { planeFromAngles } from '../lib/section';
import { SolidKind, buildSolid } from '../lib/solids';
import type { Plane } from '../lib/section';

interface SliderSpec {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  target?: 'params' | 'plane';
}

interface Demo {
  type: 'solid' | 'section';
  kind: string;
  params: Record<string, number>;
  plane?: { theta: number; phi: number; offset: number };
  sliders: SliderSpec[];
  metric?: string;
}

interface LessonStep {
  text: string;
  demo: Demo;
}

interface LessonSummary {
  id: string;
  title: string;
  topic: string;
  level: string;
}

interface LessonDetail {
  id: string;
  title: string;
  topic: string;
  level: string;
  steps: LessonStep[];
}

const TOPICS: { id: string; label: string }[] = [
  { id: 'all', label: 'Barchasi' },
  { id: 'measurement', label: "O'lchash" },
  { id: 'cross_section', label: 'Kesimlar' },
  { id: 'projection', label: 'Proyeksiya' },
  { id: 'coordinates', label: 'Koordinatalar' },
  { id: 'angles', label: 'Burchaklar' },
  { id: 'solids_of_revolution', label: 'Aylanish jismlari' },
  { id: 'nets', label: 'Yoyilmalar' },
  { id: 'volume_formulas', label: 'Hajm formulalari' },
];

const LEVELS: { id: string; label: string; color: string }[] = [
  { id: 'all', label: 'Barchasi', color: '#94a3b8' },
  { id: 'oson', label: 'Oson', color: '#4ade80' },
  { id: 'orta', label: "O'rta", color: '#facc15' },
  { id: 'qiyin', label: 'Qiyin', color: '#f472b6' },
];

function progressKey(id: string) {
  return 'geonix.lesson.progress.' + id;
}

function readProgress(id: string) {
  const n = Number(localStorage.getItem(progressKey(id)));
  return Number.isFinite(n) ? n : 0;
}

function writeProgress(id: string, n: number) {
  try { localStorage.setItem(progressKey(id), String(n)); } catch {}
}

function topicLabel(id: string) {
  return TOPICS.find((t) => t.id === id)?.label || id;
}

function levelLabel(id: string) {
  return LEVELS.find((l) => l.id === id)?.label || id;
}

function levelColor(id: string) {
  return LEVELS.find((l) => l.id === id)?.color || '#94a3b8';
}

function metricValue(metric: string | undefined, kind: string, params: Record<string, number>) {
  if (!metric || metric === 'none') return null;
  const pi = Math.PI;
  const n = params.n || 4;
  const baseArea = (nn: number, a: number) => nn * a * a / (4 * Math.tan(pi / nn));
  if (metric === 'volume') {
    if (kind === 'box') return params.a * params.b * params.c;
    if (kind === 'cylinder') return pi * params.r * params.r * params.h;
    if (kind === 'cone') return pi * params.r * params.r * params.h / 3;
    if (kind === 'sphere') return (4 / 3) * pi * Math.pow(params.r, 3);
    if (kind === 'pyramid') return baseArea(n, params.a) * params.h / 3;
    if (kind === 'prism') return baseArea(n, params.a) * params.h;
    if (kind === 'frustumCone') return pi * params.h / 3 * (params.r1 * params.r1 + params.r1 * params.r2 + params.r2 * params.r2);
    if (kind === 'frustumPyramid') {
      const b1 = baseArea(n, params.a1);
      const b2 = baseArea(n, params.a2);
      return params.h / 3 * (b1 + b2 + Math.sqrt(b1 * b2));
    }
    return null;
  }
  if (metric === 'area') {
    if (kind === 'box') return 2 * (params.a * params.b + params.a * params.c + params.b * params.c);
    if (kind === 'cylinder') return 2 * pi * params.r * (params.r + params.h);
    if (kind === 'cone') {
      const slant = Math.sqrt(params.r * params.r + params.h * params.h);
      return pi * params.r * (params.r + slant);
    }
    if (kind === 'sphere') return 4 * pi * params.r * params.r;
    if (kind === 'pyramid') {
      const slant = Math.sqrt(params.h * params.h + Math.pow(params.a / (2 * Math.tan(pi / n)), 2));
      return baseArea(n, params.a) + (n * params.a * slant) / 2;
    }
    if (kind === 'prism') {
      return 2 * baseArea(n, params.a) + n * params.a * params.h;
    }
    if (kind === 'frustumCone') {
      const slant = Math.sqrt(params.h * params.h + Math.pow(params.r1 - params.r2, 2));
      return pi * (params.r1 + params.r2) * slant + pi * (params.r1 * params.r1 + params.r2 * params.r2);
    }
    return null;
  }
  if (metric === 'length') {
    if (params.a !== undefined && params.b !== undefined && params.c !== undefined) {
      return Math.sqrt(params.a * params.a + params.b * params.b + params.c * params.c);
    }
    return params.a ?? null;
  }
  return null;
}

function DemoView({ demo }: { demo: Demo }) {
  const [params, setParams] = useState<Record<string, number>>(demo.params || {});
  const [plane, setPlane] = useState(demo.plane || { theta: 90, phi: 0, offset: 0 });

  useEffect(() => {
    setParams(demo.params || {});
    setPlane(demo.plane || { theta: 90, phi: 0, offset: 0 });
  }, [demo]);

  const solid = useMemo(() => buildSolid(demo.kind as SolidKind, params), [demo.kind, params]);

  const pl: Plane = useMemo(() => planeFromAngles(plane.theta, plane.phi, plane.offset), [plane]);
  const loops = useMemo(() => (demo.type === 'section' ? computeSection(solid, pl) : []), [demo.type, solid, pl]);

  const items = useMemo(() => {
    if (demo.type === 'section') {
      return [{ id: 'solid', solid, color: '#9fe8ff', opacity: 0.16, showEdges: true, plane: pl, showPlane: true, section: loops }];
    }
    return [{ id: 'solid', solid, color: '#9fe8ff', opacity: 0.35, showEdges: true }];
  }, [demo.type, solid, pl, loops]);

  const mv = metricValue(demo.metric, demo.kind, params);
  const sectionArea = loops.reduce((s, l) => s + l.area, 0);

  return (
    <div className="space-y-3">
      <div className="h-[260px] w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
        <Scene3D items={items} view="free" showAxes showGrid className="h-full" />
      </div>
      <div className="space-y-2">
        {demo.sliders.map((s) => {
          const value = s.target === 'plane' ? (plane as any)[s.key] : params[s.key];
          return (
            <div key={s.key} className="space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>{s.label}</span>
                <span className="text-cyan-300">{Number(value).toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={value}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (s.target === 'plane') setPlane((p) => ({ ...p, [s.key]: v }));
                  else setParams((prev) => ({ ...prev, [s.key]: v }));
                }}
                className="w-full"
              />
            </div>
          );
        })}
      </div>
      <div className="rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2 text-sm text-slate-200">
        {mv !== null ? <span>Qiymat: <span className="text-cyan-300 font-semibold">{mv.toFixed(3)}</span></span> : null}
        {demo.type === 'section' ? <span className={mv !== null ? ' ml-3' : ''}>Kesim yuzasi: <span className="text-cyan-300 font-semibold">{sectionArea.toFixed(3)}</span></span> : null}
        {mv === null && demo.type !== 'section' ? <span className="text-slate-400">Sliderni suring.</span> : null}
      </div>
    </div>
  );
}

export default function Lessons() {
  const [topic, setTopic] = useState('all');
  const [level, setLevel] = useState('all');
  const [search, setSearch] = useState('');
  const [list, setList] = useState<LessonSummary[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<LessonDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const [speech, setSpeech] = useState<SpeechState>({ activeId: null, chunkIndex: 0, chunks: [], status: 'idle', voices: [], message: null });

  useEffect(() => {
    let cancelled = false;
    setLoadingList(true);
    const params = new URLSearchParams();
    if (topic !== 'all') params.set('topic', topic);
    if (level !== 'all') params.set('level', level);
    if (search.trim()) params.set('q', search.trim());
    fetch('/api/lessons?' + params.toString())
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        setList((d.lessons || []) as LessonSummary[]);
      })
      .catch(() => { if (!cancelled) setList([]); })
      .finally(() => { if (!cancelled) setLoadingList(false); });
    return () => { cancelled = true; };
  }, [topic, level, search]);

  useEffect(() => {
    if (!selectedId) { setDetail(null); return; }
    let cancelled = false;
    setLoadingDetail(true);
    setStepIndex(0);
    setFinished(false);
    fetch('/api/lessons/' + encodeURIComponent(selectedId))
      .then((r) => r.json())
      .then((d) => { if (!cancelled && d.lesson) setDetail(d.lesson as LessonDetail); })
      .catch(() => { if (!cancelled) setDetail(null); })
      .finally(() => { if (!cancelled) setLoadingDetail(false); });
    return () => { cancelled = true; };
  }, [selectedId]);

  useEffect(() => {
    if (!detail) return;
    writeProgress(detail.id, Math.max(readProgress(detail.id), stepIndex + 1));
  }, [detail, stepIndex]);

  useEffect(() => subscribe(setSpeech), []);

  useEffect(() => {
    if (!finished || !detail) return;
    writeProgress(detail.id, detail.steps.length);
    fetch('/api/student/activity', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'lesson_done', detail: detail.id, score: 1 }),
    }).catch(() => {});
  }, [finished, detail]);

  const openLesson = (id: string) => {
    setSelectedId(id);
  };

  const backToList = () => {
    setSelectedId(null);
    setDetail(null);
    setFinished(false);
    setStepIndex(0);
  };

  const resetLesson = () => {
    setStepIndex(0);
    setFinished(false);
  };

  if (selectedId) {
    const steps = detail?.steps || [];
    const total = steps.length || 1;
    const step = steps[stepIndex];

    return (
      <div className="h-full overflow-y-auto bg-slate-950 text-slate-100 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] thin-scroll">
        <div className="mb-3 flex items-center justify-between gap-2">
          <button onClick={backToList} className="text-sm text-cyan-300 hover:text-cyan-200">← Darslar</button>
          <span className="text-xs text-slate-400">{detail ? `${stepIndex + 1} / ${total} qadam` : ''}</span>
        </div>

        {loadingDetail ? <div className="text-sm text-slate-400">Yuklanmoqda…</div> : null}
        {!loadingDetail && detail ? (
          <>
            <h1 className="text-xl font-bold text-cyan-300">{detail.title}</h1>
            <p className="mb-3 text-xs text-slate-400">Mavzu: {topicLabel(detail.topic)} · Daraja: {levelLabel(detail.level)}</p>

            <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div className="h-full rounded-full bg-cyan-400 transition-all" style={{ width: `${(finished ? 1 : (stepIndex + 1) / total) * 100}%` }} />
            </div>

            {finished ? (
              <Glass className="p-4 text-center space-y-3">
                <h2 className="text-lg font-semibold text-emerald-300">Dars tugadi</h2>
                <p className="text-sm text-slate-300">Barcha {total} qadam bajarildi.</p>
                <div className="flex justify-center gap-2">
                  <Btn onClick={resetLesson}>Qayta boshlash</Btn>
                  <Btn onClick={backToList}>Darslar ro'yxati</Btn>
                </div>
              </Glass>
            ) : step ? (
              <div className="space-y-3">
                <Glass className={`p-4 ${speech.activeId === `lesson-${detail?.id}-${stepIndex}` && speech.status === 'speaking' ? 'ring-1 ring-cyan-400/40' : ''}`}>
                  <p className="text-sm leading-relaxed text-slate-200">{step.text}</p>
                  <SpeakButton id={`lesson-${detail?.id}-${stepIndex}`} text={step.text} />
                </Glass>
                <DemoView demo={step.demo} />
                <div className="flex items-center justify-between gap-2">
                  <Btn onClick={() => setStepIndex((v) => Math.max(0, v - 1))} disabled={stepIndex === 0}>Orqaga</Btn>
                  <Btn primary onClick={() => {
                    if (stepIndex >= total - 1) setFinished(true);
                    else setStepIndex((v) => v + 1);
                  }}>
                    {stepIndex >= total - 1 ? 'Tugatish' : 'Keyingi qadam'}
                  </Btn>
                </div>
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-slate-950 text-slate-100 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] thin-scroll">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Darslar</h1>
          <p className="text-sm text-slate-400">Interaktiv geometriya darslari: {list.length} ta</p>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        <select value={topic} onChange={(e) => setTopic(e.target.value)} className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm">
          {TOPICS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
        <select value={level} onChange={(e) => setLevel(e.target.value)} className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm">
          {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
        </select>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Qidirish..." className="min-w-[160px] flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm" />
      </div>

      {loadingList ? <div className="text-sm text-slate-400">Yuklanmoqda…</div> : null}
      {!loadingList && list.length === 0 ? <div className="text-sm text-slate-400">Dars topilmadi.</div> : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((l) => {
          const prog = readProgress(l.id);
          const total = 8;
          const pct = Math.min(100, (prog / total) * 100);
          return (
            <button key={l.id} onClick={() => openLesson(l.id)}
              className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-left transition hover:border-cyan-500/40">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-cyan-300">{l.title}</span>
                <span className="text-[10px] font-semibold" style={{ color: levelColor(l.level) }}>{levelLabel(l.level)}</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">Mavzu: {topicLabel(l.topic)}</p>
              <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div className="h-full rounded-full bg-cyan-400" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1 text-[10px] text-slate-500">{prog} / {total} qadam</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
