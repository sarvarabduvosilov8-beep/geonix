import { useEffect, useMemo, useState } from 'react';
import { Glass, PanelTitle, Btn, Chip } from '../components/ui';
import SpeakButton from '../components/SpeakButton';
import { subscribe, type SpeechState } from '../lib/speech';
import { sendToLab } from '../lib/labBridge';

type Topic = 'all' | 'planimetry' | 'stereometry' | 'volume' | 'surface_area' | 'cross_section' | 'coordinates_vectors' | 'angles' | 'projections';
type Level = 'all' | 'oson' | 'orta' | 'qiyin';

interface ProblemSummary { id: string; title: string; topic: string; level: string; }
interface SolidRef { kind: string; params: Record<string, number>; }
interface ProblemDetail {
  id: string;
  title: string;
  statement: string;
  topic: string;
  level: string;
  solution: string[];
  solid: SolidRef | null;
}

const TOPICS: { id: Topic; label: string }[] = [
  { id: 'all', label: 'Barchasi' },
  { id: 'planimetry', label: 'Planimetriya' },
  { id: 'stereometry', label: 'Stereometriya' },
  { id: 'volume', label: 'Hajm' },
  { id: 'surface_area', label: 'Sirt yuzasi' },
  { id: 'cross_section', label: 'Kesimlar' },
  { id: 'coordinates_vectors', label: 'Koordinatalar' },
  { id: 'angles', label: 'Burchaklar' },
  { id: 'projections', label: 'Proyeksiyalar' },
];

const LEVELS: { id: Level; label: string; color: string }[] = [
  { id: 'all', label: 'Barchasi', color: '#94a3b8' },
  { id: 'oson', label: 'Oson', color: '#4ade80' },
  { id: 'orta', label: "O'rta", color: '#facc15' },
  { id: 'qiyin', label: 'Qiyin', color: '#f472b6' },
];

export default function Problems() {
  const [topic, setTopic] = useState<Topic>('all');
  const [level, setLevel] = useState<Level>('all');
  const [search, setSearch] = useState('');
  const [list, setList] = useState<ProblemSummary[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ProblemDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [answerInput, setAnswerInput] = useState('');
  const [checked, setChecked] = useState(false);
  const [correct, setCorrect] = useState<boolean | null>(null);
  const [correctAnswer, setCorrectAnswer] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(0);
  const [speech, setSpeech] = useState<SpeechState>({ activeId: null, chunkIndex: 0, chunks: [], status: 'idle', voices: [], message: null });

  useEffect(() => subscribe(setSpeech), []);

  useEffect(() => {
    let cancelled = false;
    setLoadingList(true);
    const params = new URLSearchParams();
    if (topic !== 'all') params.set('topic', topic);
    if (level !== 'all') params.set('level', level);
    if (search.trim()) params.set('q', search.trim());
    fetch('/api/problems?' + params.toString())
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        const items = (d.problems || []) as ProblemSummary[];
        setList(items);
        if (items.length && !selectedId) setSelectedId(items[0].id);
      })
      .catch(() => { if (!cancelled) setList([]); })
      .finally(() => { if (!cancelled) setLoadingList(false); });
    return () => { cancelled = true; };
  }, [topic, level, search]);

  useEffect(() => {
    if (!selectedId) { setDetail(null); return; }
    let cancelled = false;
    setLoadingDetail(true);
    setAnswerInput('');
    setChecked(false);
    setCorrect(null);
    setCorrectAnswer(null);
    setRevealed(0);
    fetch('/api/problems/' + encodeURIComponent(selectedId))
      .then((r) => r.json())
      .then((d) => { if (!cancelled && d.problem) setDetail(d.problem as ProblemDetail); })
      .catch(() => { if (!cancelled) setDetail(null); })
      .finally(() => { if (!cancelled) setLoadingDetail(false); });
    return () => { cancelled = true; };
  }, [selectedId]);

  const levelColor = useMemo(() => LEVELS.find((l) => l.id === (detail?.level as Level))?.color || '#94a3b8', [detail]);

  const checkAnswer = async () => {
    if (!detail) return;
    const user = Number(answerInput.replace(',', '.'));
    try {
      const res = await fetch('/api/problems/' + encodeURIComponent(detail.id) + '/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer: user }),
      });
      const d = await res.json();
      setCorrect(Boolean(d.correct));
      setCorrectAnswer(typeof d.correctAnswer === 'number' ? d.correctAnswer : null);
      setChecked(true);
      fetch('/api/student/activity', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: d.correct ? 'problem_solved' : 'problem_attempt', detail: detail.id, score: d.correct ? 1 : 0 }),
      }).catch(() => {});
    } catch {
      setCorrect(false);
      setChecked(true);
    }
  };

  const openInLab = () => {
    if (!detail?.solid) return;
    const kind = detail.solid.kind as any;
    sendToLab({ kind, params: detail.solid.params || {}, planes: [], title: detail.title });
  };

  return (
    <div className="h-full overflow-y-auto bg-slate-950 text-slate-100 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] thin-scroll">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Masalalar</h1>
          <p className="text-sm text-slate-400">Geometriya masalalari banki: {list.length} ta</p>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        <select value={topic} onChange={(e) => setTopic(e.target.value as Topic)} className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm">
          {TOPICS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
        <select value={level} onChange={(e) => setLevel(e.target.value as Level)} className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm">
          {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
        </select>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Qidirish..." className="min-w-[160px] flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4">
        <div className="bg-slate-900/60 rounded-xl border border-slate-800 p-3 lg:max-h-[75vh] lg:overflow-auto">
          {loadingList ? <div className="text-sm text-slate-400">Yuklanmoqda…</div> : null}
          {!loadingList && list.length === 0 ? <div className="text-sm text-slate-400">Masala topilmadi.</div> : null}
          <div className="space-y-1">
            {list.map((p) => (
              <button key={p.id} onClick={() => setSelectedId(p.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition ${selectedId === p.id ? 'bg-cyan-600/30 text-cyan-200 border border-cyan-500/40' : 'hover:bg-slate-800 border border-transparent'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span>{p.title}</span>
                  <span className="text-[10px] text-slate-400">{p.level}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-slate-900/60 rounded-xl border border-slate-800 p-4 space-y-3 lg:max-h-[75vh] lg:overflow-auto">
          {loadingDetail ? <div className="text-sm text-slate-400">Yuklanmoqda…</div> : null}
          {!loadingDetail && !detail ? <div className="text-sm text-slate-400">Masala tanlang.</div> : null}
          {detail ? (
            <>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-cyan-300">{detail.title}</h2>
                <span className="text-xs font-semibold" style={{ color: levelColor }}>{detail.level}</span>
              </div>
              <p className="text-sm text-slate-300">Mavzu: {TOPICS.find((t) => t.id === (detail.topic as Topic))?.label || detail.topic}</p>
              <p className="text-sm text-slate-200 leading-relaxed">{detail.statement}</p>

              {detail.solid ? (
                <Btn onClick={openInLab} className="text-[11.5px]">3D labda ochish</Btn>
              ) : null}

              <div className="border-t border-slate-800 pt-3 space-y-2">
                <div className="flex gap-2">
                  <input value={answerInput} onChange={(e) => setAnswerInput(e.target.value)} placeholder="Javob..." inputMode="decimal"
                    className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm" />
                  <Btn primary onClick={checkAnswer}>Tekshirish</Btn>
                </div>
                {checked ? (
                  <div className={`rounded-lg border px-3 py-2 text-sm ${correct ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200' : 'border-rose-500/40 bg-rose-500/10 text-rose-200'}`}>
                    {correct ? 'To‘g‘ri!' : 'Noto‘g‘ri.'}
                    {correctAnswer !== null ? ` To‘g‘ri javob: ${correctAnswer}` : ''}
                  </div>
                ) : null}
                <Btn onClick={() => setRevealed((v) => Math.min(v + 1, detail.solution.length))}>
                  {revealed === 0 ? 'Yechimni ko‘rsatish' : 'Keyingi qadam'}
                </Btn>
                {revealed > 0 ? (
                  <ol className="space-y-1 rounded-lg border border-slate-800 bg-slate-950/50 p-3">
                    {detail.solution.slice(0, revealed).map((s, i) => (
                      <li key={i} className={`text-sm text-slate-300 ${speech.activeId === `problem-${detail.id}-${i}` && speech.status === 'speaking' ? 'rounded bg-cyan-400/15 px-1' : ''}`}>
                        <span className="text-cyan-300 mr-1">{i + 1}.</span>{s}
                        <SpeakButton id={`problem-${detail.id}-${i}`} text={s} className="ml-2 inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-200" />
                      </li>
                    ))}
                  </ol>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
