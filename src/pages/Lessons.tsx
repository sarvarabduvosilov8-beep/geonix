import React, { useState, useEffect } from 'react';

interface LessonStep { title: string; body: string; formula?: string; solid?: { kind: string; params: any } | null; }
interface Lesson { id: string; title: string; topic: string; level: string; steps: LessonStep[]; }

export default function Lessons() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selected, setSelected] = useState<Lesson | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [topic, setTopic] = useState('all');
  const [level, setLevel] = useState('all');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (topic !== 'all') params.set('topic', topic);
    if (level !== 'all') params.set('level', level);
    if (q) params.set('q', q);
    try {
      const res = await fetch(`/api/lessons?${params}`);
      const data = await res.json();
      setLessons(data.lessons || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [topic, level]);

  const open = async (id: string) => {
    const res = await fetch(`/api/lessons/${id}`);
    const data = await res.json();
    if (data.lesson) { setSelected(data.lesson); setStepIdx(0); }
  };

  const step = selected?.steps?.[stepIdx];

  if (selected) {
    return (
      <div className="flex h-full flex-col lg:flex-row">
        <aside className="w-full shrink-0 border-b border-white/[0.07] bg-[#0a0d16]/60 lg:w-[260px] lg:border-b-0 lg:border-r">
          <div className="border-b border-white/[0.07] px-4 py-3 flex items-center gap-2">
            <button type="button" onClick={() => setSelected(null)} className="btn px-2 py-1 text-[11px]">← Orqaga</button>
            <span className="text-[12px] font-medium text-white truncate">{selected.title}</span>
          </div>
          <div className="p-3 space-y-1 no-scrollbar overflow-y-auto max-h-[40vh] lg:max-h-none">
            {selected.steps.map((s, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setStepIdx(i)}
                className={`w-full rounded-lg border px-3 py-2 text-left text-[11.5px] transition-colors ${
                  i === stepIdx ? 'border-cyan-300/40 bg-cyan-300/[0.12] text-cyan-100' : 'border-white/[0.06] bg-white/[0.02] text-slate-300 hover:bg-white/[0.05]'
                }`}
              >
                {i + 1}. {s.title}
              </button>
            ))}
          </div>
        </aside>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          <h3 className="text-[16px] font-semibold text-white">{step?.title}</h3>
          <p className="mt-3 text-[13px] leading-relaxed text-slate-300 whitespace-pre-line">{step?.body}</p>
          {step?.formula && (
            <div className="mt-4 rounded-xl border border-cyan-300/20 bg-cyan-300/[0.06] px-4 py-3 font-mono text-[13px] text-cyan-200">
              {step.formula}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/[0.07] px-4 py-3 flex flex-wrap items-center gap-2">
        <h2 className="text-[13px] font-semibold text-white">Darslar</h2>
        <select value={topic} onChange={(e) => setTopic(e.target.value)} className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 py-1 text-[11px] text-white">
          <option value="all">Barcha mavzular</option>
          <option value="asosiy">Asosiy</option>
          <option value="hajm">Hajm</option>
          <option value="yuz">Yuz</option>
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
      </div>
      <div className="no-scrollbar flex-1 overflow-y-auto p-4">
        {loading ? (
          <p className="text-[12px] text-slate-400">Yuklanmoqda…</p>
        ) : lessons.length === 0 ? (
          <p className="text-[12px] text-slate-400">Darslar topilmadi.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {lessons.map((l) => (
              <button key={l.id} type="button" onClick={() => open(l.id)} className="glass p-4 text-left transition-colors hover:bg-white/[0.06]">
                <div className="text-[12.5px] font-medium text-white">{l.title}</div>
                <div className="mt-1 text-[10.5px] text-slate-400">{l.topic} · {l.level}</div>
                <div className="mt-2 text-[10px] text-cyan-300/80">{l.steps.length} qadam</div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
