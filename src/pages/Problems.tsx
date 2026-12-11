import React, { useState, useEffect } from 'react';

interface Problem { id: string; title: string; topic: string; level: string; }
interface ProblemDetail { id: string; title: string; statement: string; topic: string; level: string; solution: string[]; solid: { kind: string; params: any } | null; }

export default function Problems() {
  const [problems, setProblems] = useState<Problem[]>([]);
  const [selected, setSelected] = useState<ProblemDetail | null>(null);
  const [answer, setAnswer] = useState('');
  const [result, setResult] = useState<{ correct: boolean; correctAnswer: number } | null>(null);
  const [topic, setTopic] = useState('all');
  const [level, setLevel] = useState('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [solved, setSolved] = useState<Set<string>>(new Set());

  const load = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (topic !== 'all') params.set('topic', topic);
    if (level !== 'all') params.set('level', level);
    if (q) params.set('q', q);
    try {
      const res = await fetch(`/api/problems?${params}`);
      const data = await res.json();
      setProblems(data.problems || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [topic, level]);

  const open = async (id: string) => {
    const res = await fetch(`/api/problems/${id}`);
    const data = await res.json();
    if (data.problem) {
      const p = data.problem;
      setSelected({ ...p, solution: p.solution || [] });
      setAnswer(''); setResult(null);
    }
  };

  const check = async () => {
    if (!selected) return;
    const res = await fetch(`/api/problems/${selected.id}/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answer: parseFloat(answer) })
    });
    const data = await res.json();
    setResult({ correct: data.correct, correctAnswer: data.correctAnswer });
    if (data.correct) setSolved((s) => new Set(s).add(selected.id));
  };

  if (selected) {
    return (
      <div className="flex h-full flex-col lg:flex-row">
        <aside className="w-full shrink-0 border-b border-white/[0.07] bg-[#0a0d16]/60 lg:w-[260px] lg:border-b-0 lg:border-r">
          <div className="border-b border-white/[0.07] px-4 py-3 flex items-center gap-2">
            <button type="button" onClick={() => setSelected(null)} className="btn px-2 py-1 text-[11px]">← Orqaga</button>
            <span className="text-[12px] font-medium text-white truncate">{selected.title}</span>
          </div>
          <div className="p-3 text-[11.5px] text-slate-300">
            <div className="text-[10.5px] text-slate-400">Mavzu: {selected.topic}</div>
            <div className="text-[10.5px] text-slate-400">Daraja: {selected.level}</div>
          </div>
        </aside>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <h3 className="text-[16px] font-semibold text-white">{selected.title}</h3>
          <p className="mt-3 text-[13px] leading-relaxed text-slate-300 whitespace-pre-line">{selected.statement}</p>
          <div className="mt-5 flex items-center gap-2">
            <input value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Javob" className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-[13px] text-white outline-none focus:border-cyan-300/40" />
            <button type="button" onClick={check} className="btn-primary px-4">Tekshirish</button>
          </div>
          {result && (
            <div className={`mt-3 rounded-xl border px-4 py-3 text-[12.5px] ${result.correct ? 'border-emerald-300/30 bg-emerald-400/10 text-emerald-200' : 'border-rose-300/30 bg-rose-400/10 text-rose-200'}`}>
              {result.correct ? 'To\'g\'ri! ✓' : `Noto\'g\'ri. To\'g\'ri javob: ${result.correctAnswer}`}
              {!result.correct && selected.solution?.length ? (
                <div className="mt-3 space-y-1 text-slate-300">
                  {selected.solution.map((s, i) => <p key={i}>{s}</p>)}
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/[0.07] px-4 py-3 flex flex-wrap items-center gap-2">
        <h2 className="text-[13px] font-semibold text-white">Masalalar</h2>
        <select value={topic} onChange={(e) => setTopic(e.target.value)} className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 py-1 text-[11px] text-white">
          <option value="all">Barcha mavzular</option>
          <option value="hajm">Hajm</option>
          <option value="yuz">Yuz</option>
          <option value="burchak">Burchak</option>
          <option value="kesim">Kesim</option>
        </select>
        <select value={level} onChange={(e) => setLevel(e.target.value)} className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 py-1 text-[11px] text-white">
          <option value="all">Barcha darajalar</option>
          <option value="boshlangich">Boshlang'ich</option>
          <option value="o\'rta">O\'rta</option>
          <option value="yuqori">Yuqori</option>
        </select>
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} placeholder="Qidiruv…" className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 py-1 text-[11px] text-white" />
        <button type="button" onClick={load} className="btn px-2 py-1 text-[11px]">Qidirish</button>
        <span className="ml-auto text-[10.5px] text-slate-400">Yechilgan: {solved.size}</span>
      </div>
      <div className="no-scrollbar flex-1 overflow-y-auto p-4">
        {loading ? (
          <p className="text-[12px] text-slate-400">Yuklanmoqda…</p>
        ) : problems.length === 0 ? (
          <p className="text-[12px] text-slate-400">Masalalar topilmadi.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {problems.map((p) => (
              <button key={p.id} type="button" onClick={() => open(p.id)} className="glass p-4 text-left transition-colors hover:bg-white/[0.06]">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-[12.5px] font-medium text-white">{p.title}</div>
                  {solved.has(p.id) && <span className="text-emerald-300 text-[12px]">✓</span>}
                </div>
                <div className="mt-1 text-[10.5px] text-slate-400">{p.topic} · {p.level}</div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
