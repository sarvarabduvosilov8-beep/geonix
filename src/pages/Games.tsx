import React, { useState, useEffect, useRef } from 'react';

interface GameScore { score: number; level: number; }

const STORAGE_KEY = 'geonix-games-scores';

function loadScores(): Record<string, number> {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; }
}
function saveScores(s: Record<string, number>) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(s)); } catch {}
}

// === Game 1: Tetris 3D (shape recognition) ===
function TetrisGame({ onScore }: { onScore: (s: number) => void }) {
  const shapes = ['kub', 'shar', 'silindr', 'piramida', 'konus'];
  const [target, setTarget] = useState(shapes[Math.floor(Math.random() * shapes.length)]);
  const [choices, setChoices] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(30);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setTime((x) => {
      if (x <= 1) { setRunning(false); return 0; }
      return x - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [running]);

  const start = () => {
    setScore(0); setTime(30); setRunning(true);
    nextRound();
  };

  const nextRound = () => {
    const t = shapes[Math.floor(Math.random() * shapes.length)];
    setTarget(t);
    const wrong = shapes.filter((s) => s !== t).sort(() => Math.random() - 0.5).slice(0, 3);
    setChoices([t, ...wrong].sort(() => Math.random() - 0.5));
  };

  const pick = (c: string) => {
    if (!running) return;
    if (c === target) {
      const ns = score + 10;
      setScore(ns); onScore(ns);
    }
    nextRound();
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-4 text-[13px]">
        <span className="rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1 text-cyan-200">Ball: {score}</span>
        <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-amber-200">Vaqt: {time}s</span>
      </div>
      <div className="glass p-6 text-center">
        <p className="text-[12px] text-slate-400">Qaysi shakl?</p>
        <p className="mt-2 text-[22px] font-semibold text-white">{target}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {choices.map((c) => (
          <button key={c} type="button" onClick={() => pick(c)} disabled={!running} className="btn px-6 py-3 text-[13px]">
            {c}
          </button>
        ))}
      </div>
      {!running && (
        <button type="button" onClick={start} className="btn-primary px-6 py-2.5">
          {time === 0 ? 'Qayta boshlash' : 'Boshlash'}
        </button>
      )}
    </div>
  );
}

// === Game 2: Volume race ===
function VolumeGame({ onScore }: { onScore: (s: number) => void }) {
  const [a, setA] = useState(2 + Math.floor(Math.random() * 4));
  const [b, setB] = useState(2 + Math.floor(Math.random() * 4));
  const [c, setC] = useState(2 + Math.floor(Math.random() * 4));
  const [input, setInput] = useState('');
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [time, setTime] = useState(45);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setTime((x) => { if (x <= 1) { setRunning(false); return 0; } return x - 1; }), 1000);
    return () => clearInterval(t);
  }, [running]);

  const newQ = () => {
    setA(2 + Math.floor(Math.random() * 4));
    setB(2 + Math.floor(Math.random() * 4));
    setC(2 + Math.floor(Math.random() * 4));
    setInput(''); setFeedback('');
  };

  const start = () => { setScore(0); setTime(45); setRunning(true); newQ(); };

  const submit = () => {
    if (!running) return;
    const ans = a * b * c;
    const user = parseFloat(input);
    if (Math.abs(user - ans) < 0.01) {
      const ns = score + 15; setScore(ns); onScore(ns);
      setFeedback('To\'g\'ri! +15');
    } else {
      setFeedback(`Noto\'g\'ri. Javob: ${ans}`);
    }
    setTimeout(newQ, 900);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-4 text-[13px]">
        <span className="rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1 text-cyan-200">Ball: {score}</span>
        <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-amber-200">Vaqt: {time}s</span>
      </div>
      <div className="glass p-6 text-center">
        <p className="text-[12px] text-slate-400">Kub hajmini toping</p>
        <p className="mt-2 text-[20px] font-semibold text-white">{a} × {b} × {c}</p>
      </div>
      <div className="flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} disabled={!running} placeholder="Javob" className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-[13px] text-white outline-none focus:border-cyan-300/40" />
        <button type="button" onClick={submit} disabled={!running} className="btn">Tekshirish</button>
      </div>
      {feedback && <p className="text-[12px] text-slate-300">{feedback}</p>}
      {!running && (
        <button type="button" onClick={start} className="btn-primary px-6 py-2.5">
          {time === 0 ? 'Qayta boshlash' : 'Boshlash'}
        </button>
      )}
    </div>
  );
}

// === Game 3: Angle guesser ===
function AngleGame({ onScore }: { onScore: (s: number) => void }) {
  const [target, setTarget] = useState(30 + Math.floor(Math.random() * 120));
  const [guess, setGuess] = useState(90);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [rounds, setRounds] = useState(0);
  const [done, setDone] = useState(false);

  const newRound = () => {
    setTarget(30 + Math.floor(Math.random() * 120));
    setGuess(90); setFeedback('');
  };

  const submit = () => {
    const diff = Math.abs(guess - target);
    let pts = 0;
    if (diff <= 3) pts = 20;
    else if (diff <= 8) pts = 12;
    else if (diff <= 15) pts = 6;
    const ns = score + pts; setScore(ns); onScore(ns);
    setFeedback(`Javob: ${target}°, siz: ${guess}° — farq ${diff}°, +${pts}`);
    const r = rounds + 1; setRounds(r);
    if (r >= 8) setDone(true);
    else setTimeout(newRound, 1200);
  };

  const reset = () => { setScore(0); setRounds(0); setDone(false); newRound(); };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-4 text-[13px]">
        <span className="rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1 text-cyan-200">Ball: {score}</span>
        <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-amber-200">Raund: {rounds}/8</span>
      </div>
      <div className="glass p-6 text-center w-full max-w-sm">
        <p className="text-[12px] text-slate-400">Burchakni taxmin qiling</p>
        <svg viewBox="0 0 200 120" className="mx-auto mt-3" width="200" height="120">
          <line x1="20" y1="100" x2="180" y2="100" stroke="#475569" strokeWidth="2" />
          <line x1="20" y1="100" x2={20 + 160 * Math.cos((guess * Math.PI) / 180)} y2={100 - 160 * Math.sin((guess * Math.PI) / 180)} stroke="#22d3ee" strokeWidth="3" />
          <text x="100" y="20" textAnchor="middle" fill="#e2e8f0" fontSize="14">{guess}°</text>
        </svg>
        <input type="range" min="1" max="179" value={guess} onChange={(e) => setGuess(parseInt(e.target.value))} className="mt-3 w-full" />
      </div>
      {feedback && <p className="text-[12px] text-slate-300">{feedback}</p>}
      {!done ? (
        <button type="button" onClick={submit} className="btn-primary px-6 py-2.5">Tekshirish</button>
      ) : (
        <div className="text-center">
          <p className="text-[14px] text-white">O\'yin tugadi! Ball: {score}</p>
          <button type="button" onClick={reset} className="btn mt-2">Qayta</button>
        </div>
      )}
    </div>
  );
}

const GAMES = [
  { id: 'tetris', label: 'Shakl topish', desc: 'Tez shakl tanish' },
  { id: 'volume', label: 'Hajm poygasi', desc: 'Kub hajmini hisobla' },
  { id: 'angle', label: 'Burchak taxmini', desc: 'Burchakni taxmin qil' }
];

export default function Games() {
  const [active, setActive] = useState('tetris');
  const [best, setBest] = useState<Record<string, number>>(loadScores());

  const handleScore = (s: number) => {
    setBest((prev) => {
      const cur = prev[active] || 0;
      if (s > cur) {
        const next = { ...prev, [active]: s };
        saveScores(next);
        return next;
      }
      return prev;
    });
  };

  return (
    <div className="flex h-full flex-col lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col border-b border-white/[0.07] bg-[#0a0d16]/60 lg:w-[240px] lg:border-b-0 lg:border-r">
        <div className="border-b border-white/[0.07] px-4 py-3">
          <h2 className="text-[13px] font-semibold text-white">O\'yinlar</h2>
          <p className="text-[10.5px] text-slate-400">Bilimingni sinab ko\'r</p>
        </div>
        <div className="p-3 space-y-1">
          {GAMES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setActive(g.id)}
              className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
                active === g.id ? 'border-cyan-300/40 bg-cyan-300/[0.12] text-cyan-100' : 'border-white/[0.06] bg-white/[0.02] text-slate-300 hover:bg-white/[0.05]'
              }`}
            >
              <div className="text-[12px] font-medium">{g.label}</div>
              <div className="text-[10px] opacity-70">{g.desc}</div>
              {best[g.id] ? <div className="text-[9.5px] text-amber-300 mt-0.5">Eng yaxshi: {best[g.id]}</div> : null}
            </button>
          ))}
        </div>
      </aside>
      <div className="relative min-h-0 flex-1 overflow-y-auto p-6">
        {active === 'tetris' && <TetrisGame onScore={handleScore} />}
        {active === 'volume' && <VolumeGame onScore={handleScore} />}
        {active === 'angle' && <AngleGame onScore={handleScore} />}
      </div>
    </div>
  );
}
