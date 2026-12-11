import { useEffect, useMemo, useRef, useState } from 'react';
import Scene3D from '../components/Scene3D';
import { Btn, Glass } from '../components/ui';
import { buildSolid, defaultParams, SOLID_SPECS, type SolidKind } from '../lib/solids';
import { computeSection, planeFromAngles, describeSection } from '../lib/section';

type GameId = 'shape' | 'section' | 'net' | 'volume';

const GAME_META: { id: GameId; title: string; desc: string }[] = [
  { id: 'shape', title: "Shaklni top", desc: "3D shakl ko'rinadi, 4 ta nomdan to'g'risini tanlang." },
  { id: 'section', title: "Kesimni top", desc: "Kesilgan jismning kesim shaklini tanlang." },
  { id: 'net', title: "Yoyilmani top", desc: "2D yoyilma qaysi jismga tegishli?" },
  { id: 'volume', title: "Hajmni chamala", desc: "Hajmni slayder bilan taxmin qiling." },
];

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function readHigh(key: string) {
  const n = Number(localStorage.getItem('geonix.game.' + key + '.high'));
  return Number.isFinite(n) ? n : 0;
}
function writeHigh(key: string, v: number) {
  try { localStorage.setItem('geonix.game.' + key + '.high', String(v)); } catch {}
}
function postScore(game: string, score: number) {
  fetch('/api/student/activity', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'game_score', detail: game, score }),
  }).catch(() => {});
}

const SOLID_NAMES = SOLID_SPECS.map((s) => s.name);
const SECTION_SOLIDS: SolidKind[] = ['box', 'prism', 'pyramid', 'cylinder', 'cone', 'sphere', 'frustumCone'];
const SHAPE_NAMES = SOLID_NAMES;

const SECTION_SHAPE_POOL = ['Kvadrat', "To'g'ri to'rtburchak", 'Uchburchak', 'Aylana / ellips', 'Oltiburchak', 'Trapetsiya', 'Parallelogramm'];

function StartScreen({ title, desc, rules, high, onStart, onBack }: { title: string; desc: string; rules: string[]; high: number; onStart: () => void; onBack: () => void }) {
  return (
    <Glass className="p-5 space-y-4 text-center">
      <h2 className="text-xl font-bold text-cyan-300">{title}</h2>
      <p className="text-sm text-slate-300">{desc}</p>
      <ul className="mx-auto max-w-md space-y-1 text-left text-sm text-slate-400">
        {rules.map((r, i) => <li key={i}>• {r}</li>)}
      </ul>
      <p className="text-xs text-slate-500">Eng yaxshi: <span className="text-cyan-300 font-semibold">{high}</span></p>
      <div className="flex justify-center gap-2">
        <Btn onClick={onBack}>Orqaga</Btn>
        <Btn primary onClick={onStart}>Boshlash</Btn>
      </div>
    </Glass>
  );
}

function EndScreen({ score, best, onReplay, onBack }: { score: number; best: number; onReplay: () => void; onBack: () => void }) {
  return (
    <Glass className="p-5 space-y-3 text-center">
      <h2 className="text-lg font-semibold text-emerald-300">O'yin tugadi</h2>
      <p className="text-sm text-slate-300">Ball: <span className="text-cyan-300 font-semibold text-lg">{score}</span></p>
      <p className="text-xs text-slate-400">Eng yaxshi: <span className="text-cyan-300">{best}</span></p>
      <div className="flex justify-center gap-2">
        <Btn onClick={onBack}>Menyu</Btn>
        <Btn primary onClick={onReplay}>Yana o'ynash</Btn>
      </div>
    </Glass>
  );
}

function Hud({ score, time, level, extra }: { score: number; time: number; level: number; extra?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-sm">
      <span>Ball: <span className="text-cyan-300 font-semibold">{score}</span></span>
      <span>Vaqt: <span className="text-amber-300 font-semibold">{time}s</span></span>
      <span>Daraja: <span className="text-emerald-300 font-semibold">{level}</span></span>
      {extra ? <span className="text-slate-400">{extra}</span> : null}
    </div>
  );
}

function ShapeGame({ onBack }: { onBack: () => void }) {
  const [phase, setPhase] = useState<'idle' | 'playing' | 'over'>('idle');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readHigh('shape'));
  const [streak, setStreak] = useState(0);
  const [level, setLevel] = useState(1);
  const [time, setTime] = useState(60);
  const [kind, setKind] = useState<SolidKind>('box');
  const [options, setOptions] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [locked, setLocked] = useState(false);
  const timerRef = useRef<number | null>(null);

  const newQuestion = () => {
    const k = SOLID_SPECS[Math.floor(Math.random() * SOLID_SPECS.length)].kind;
    setKind(k);
    const correctName = SOLID_SPECS.find((s) => s.kind === k)!.name;
    const others = SOLID_SPECS.filter((s) => s.kind !== k).map((s) => s.name);
    const opts = shuffle([correctName, ...shuffle(others).slice(0, 3)]);
    setOptions(opts);
    setFeedback(null);
    setLocked(false);
  };

  const start = () => {
    setScore(0); setStreak(0); setLevel(1); setTime(60);
    newQuestion();
    setPhase('playing');
  };

  useEffect(() => {
    if (phase !== 'playing') return;
    timerRef.current = window.setInterval(() => {
      setTime((t) => {
        if (t <= 1) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          setPhase('over');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) window.clearInterval(timerRef.current); };
  }, [phase]);

  useEffect(() => {
    if (phase === 'over') {
      const b = Math.max(best, score);
      setBest(b);
      writeHigh('shape', b);
      postScore('shape', score);
    }
  }, [phase]);

  const answer = (opt: string) => {
    if (locked) return;
    setLocked(true);
    const correctName = SOLID_SPECS.find((s) => s.kind === kind)!.name;
    if (opt === correctName) {
      setFeedback('correct');
      setScore((s) => s + 10 + streak * 2);
      const ns = streak + 1;
      setStreak(ns);
      if (ns % 5 === 0) setLevel((l) => l + 1);
    } else {
      setFeedback('wrong');
      setStreak(0);
    }
    window.setTimeout(() => newQuestion(), 650);
  };

  const solid = useMemo(() => buildSolid(kind, defaultParams(kind)), [kind]);

  if (phase === 'idle') {
    return <StartScreen title="Shaklni top" desc="3D shakl ko'rinadi. 4 ta nomdan to'g'risini tanlang." rules={["60 soniya vaqt.", "To'g'ri javob: 10 ball + streak bonus.", "5 ta to'g'ri javobdan keyin daraja oshadi.", "Xato javob streakni nolga tushiradi."]} high={best} onStart={start} onBack={onBack} />;
  }
  if (phase === 'over') {
    return <EndScreen score={score} best={best} onReplay={start} onBack={onBack} />;
  }
  return (
    <div className="space-y-3">
      <Hud score={score} time={time} level={level} extra={`Streak: ${streak}`} />
      <div className="h-[240px] overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
        <Scene3D items={[{ id: 's', solid, color: '#9fe8ff', opacity: 0.4, showEdges: true }]} view="free" showAxes={false} showGrid className="h-full" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            disabled={locked}
            onClick={() => answer(o)}
            className={`rounded-xl border px-3 py-3 text-sm transition ${feedback === 'correct' && o === SOLID_SPECS.find((s) => s.kind === kind)!.name ? 'border-emerald-400/60 bg-emerald-400/10 text-emerald-200' : feedback === 'wrong' ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400/40'}`}
          >
            {o}
          </button>
        ))}
      </div>
      {feedback ? <p className={`text-center text-sm ${feedback === 'correct' ? 'text-emerald-300' : 'text-rose-300'}`}>{feedback === 'correct' ? "To'g'ri!" : "Noto'g'ri!"}</p> : null}
    </div>
  );
}

function SectionGame({ onBack }: { onBack: () => void }) {
  const [phase, setPhase] = useState<'idle' | 'playing' | 'over'>('idle');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readHigh('section'));
  const [streak, setStreak] = useState(0);
  const [level, setLevel] = useState(1);
  const [time, setTime] = useState(60);
  const [kind, setKind] = useState<SolidKind>('box');
  const [params, setParams] = useState<Record<string, number>>({});
  const [plane, setPlane] = useState<{ theta: number; phi: number; offset: number }>({ theta: 90, phi: 0, offset: 0 });
  const [correctName, setCorrectName] = useState('');
  const [options, setOptions] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [locked, setLocked] = useState(false);
  const timerRef = useRef<number | null>(null);

  const newQuestion = () => {
    let attempts = 0;
    while (attempts < 30) {
      attempts++;
      const k = SECTION_SOLIDS[Math.floor(Math.random() * SECTION_SOLIDS.length)];
      const p = defaultParams(k);
      const solid = buildSolid(k, p);
      const theta = [0, 30, 45, 60, 90][Math.floor(Math.random() * 5)];
      const phi = [0, 30, 45, 60][Math.floor(Math.random() * 4)];
      const pl = planeFromAngles(theta, phi, 0);
      const loops = computeSection(solid, pl);
      if (loops.length === 0) continue;
      const curve = k === 'cylinder' || k === 'cone' || k === 'sphere' || k === 'frustumCone';
      const cn = describeSection(loops[0], curve).name;
      const distractors = shuffle(SECTION_SHAPE_POOL.filter((n) => n !== cn)).slice(0, 3);
      const opts = shuffle([cn, ...distractors]);
      setKind(k);
      setParams(p);
      setPlane({ theta, phi, offset: 0 });
      setCorrectName(cn);
      setOptions(opts);
      setFeedback(null);
      setLocked(false);
      return;
    }
  };

  const start = () => {
    setScore(0); setStreak(0); setLevel(1); setTime(60);
    newQuestion();
    setPhase('playing');
  };

  useEffect(() => {
    if (phase !== 'playing') return;
    timerRef.current = window.setInterval(() => {
      setTime((t) => {
        if (t <= 1) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          setPhase('over');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) window.clearInterval(timerRef.current); };
  }, [phase]);

  useEffect(() => {
    if (phase === 'over') {
      const b = Math.max(best, score);
      setBest(b);
      writeHigh('section', b);
      postScore('section', score);
    }
  }, [phase]);

  const answer = (opt: string) => {
    if (locked) return;
    setLocked(true);
    if (opt === correctName) {
      setFeedback('correct');
      setScore((s) => s + 10 + streak * 2);
      const ns = streak + 1;
      setStreak(ns);
      if (ns % 5 === 0) setLevel((l) => l + 1);
    } else {
      setFeedback('wrong');
      setStreak(0);
    }
    window.setTimeout(() => newQuestion(), 700);
  };

  const solid = useMemo(() => buildSolid(kind, params), [kind, params]);
  const pl = useMemo(() => planeFromAngles(plane.theta, plane.phi, plane.offset), [plane]);
  const loops = useMemo(() => computeSection(solid, pl), [solid, pl]);
  const items = useMemo(() => ([{ id: 's', solid, color: '#9fe8ff', opacity: 0.2, showEdges: true, plane: pl, showPlane: true, section: loops }]), [solid, pl, loops]);

  if (phase === 'idle') {
    return <StartScreen title="Kesimni top" desc="Jism kesilgan. Kesim shakli qaysi?" rules={["60 soniya vaqt.", "To'g'ri javob: 10 ball + streak bonus.", "Kesim shakli avtomatik aniqlanadi.", "5 ta to'g'ri javobdan keyin daraja oshadi."]} high={best} onStart={() => { setScore(0); setStreak(0); setLevel(1); setTime(60); newQuestion(); setPhase('playing'); }} onBack={onBack} />;
  }
  if (phase === 'over') {
    return <EndScreen score={score} best={best} onReplay={() => { setScore(0); setStreak(0); setLevel(1); setTime(60); newQuestion(); setPhase('playing'); }} onBack={onBack} />;
  }
  return (
    <div className="space-y-3">
      <Hud score={score} time={time} level={level} extra={`Streak: ${streak}`} />
      <div className="h-[240px] overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
        <Scene3D items={items} view="free" showAxes={false} showGrid className="h-full" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {options.map((o) => (
          <button key={o} type="button" disabled={locked} onClick={() => answer(o)}
            className={`rounded-xl border px-3 py-3 text-sm transition ${locked ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400/40'}`}>
            {o}
          </button>
        ))}
      </div>
      {feedback ? <p className={`text-center text-sm ${feedback === 'correct' ? 'text-emerald-300' : 'text-rose-300'}`}>{feedback === 'correct' ? "To'g'ri!" : "Noto'g'ri! To'g'ri: " + correctName}</p> : null}
    </div>
  );
}

const NETS: { id: string; name: string; label: string }[] = [
  { id: 'cube', name: 'Kub va parallelepiped', label: 'Kub yoyilmasi' },
  { id: 'pyramid', name: 'Muntazam piramida', label: 'Piramida yoyilmasi' },
  { id: 'prism', name: 'Muntazam prizma', label: 'Prizma yoyilmasi' },
  { id: 'cone', name: 'Konus', label: 'Konus yoyilmasi' },
];

function NetSvg({ id }: { id: string }) {
  const S = 28;
  if (id === 'cube') {
    const cells = [[1,0],[0,1],[1,1],[2,1],[3,1],[1,2]];
    return (
      <svg viewBox="0 0 5 4" className="w-full h-full">
        {cells.map(([x,y],i) => <rect key={i} x={x} y={y} width={1} height={1} fill="#1e3a5f" stroke="#7fe9ff" strokeWidth={0.05} />)}
      </svg>
    );
  }
  if (id === 'pyramid') {
    return (
      <svg viewBox="0 0 5 4" className="w-full h-full">
        <rect x={2} y={1.5} width={1} height={1} fill="#1e3a5f" stroke="#7fe9ff" strokeWidth={0.05} />
        <polygon points="2,1.5 2.5,0.5 3,1.5" fill="#2a4a7f" stroke="#7fe9ff" strokeWidth={0.05} />
        <polygon points="3,1.5 4,2 3,2.5" fill="#2a4a7f" stroke="#7fe9ff" strokeWidth={0.05} />
        <polygon points="2,2.5 2.5,3.5 3,2.5" fill="#2a4a7f" stroke="#7fe9ff" strokeWidth={0.05} />
        <polygon points="2,1.5 1,2 2,2.5" fill="#2a4a7f" stroke="#7fe9ff" strokeWidth={0.05} />
      </svg>
    );
  }
  if (id === 'prism') {
    return (
      <svg viewBox="0 0 6 3" className="w-full h-full">
        <rect x={1} y={1} width={1} height={1} fill="#1e3a5f" stroke="#7fe9ff" strokeWidth={0.05} />
        <rect x={2} y={1} width={1} height={1} fill="#1e3a5f" stroke="#7fe9ff" strokeWidth={0.05} />
        <rect x={3} y={1} width={1} height={1} fill="#1e3a5f" stroke="#7fe9ff" strokeWidth={0.05} />
        <polygon points="1,1 1.5,0 2,1" fill="#2a4a7f" stroke="#7fe9ff" strokeWidth={0.05} />
        <polygon points="3,1 3.5,0 4,1" fill="#2a4a7f" stroke="#7fe9ff" strokeWidth={0.05} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 5 4" className="w-full h-full">
      <path d="M 2.5,0.5 A 1.5,1.5 0 0,1 4,2 L 2.5,2 Z" fill="#2a4a7f" stroke="#7fe9ff" strokeWidth={0.05} />
      <path d="M 2.5,0.5 A 1.5,1.5 0 0,0 1,2 L 2.5,2 Z" fill="#2a4a7f" stroke="#7fe9ff" strokeWidth={0.05} />
      <circle cx={2.5} cy={3} r={0.8} fill="#1e3a5f" stroke="#7fe9ff" strokeWidth={0.05} />
    </svg>
  );
}

function NetGame({ onBack }: { onBack: () => void }) {
  const [phase, setPhase] = useState<'idle' | 'playing' | 'over'>('idle');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readHigh('net'));
  const [streak, setStreak] = useState(0);
  const [level, setLevel] = useState(1);
  const [time, setTime] = useState(60);
  const [netId, setNetId] = useState('cube');
  const [options, setOptions] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [locked, setLocked] = useState(false);
  const timerRef = useRef<number | null>(null);

  const newQuestion = () => {
    const net = NETS[Math.floor(Math.random() * NETS.length)];
    setNetId(net.id);
    const correctName = net.name;
    const others = NETS.filter((n) => n.id !== net.id).map((n) => n.name);
    const extraPool = SHAPE_NAMES.filter((n) => !NETS.map((x) => x.name).includes(n));
    const opts = shuffle([correctName, ...shuffle([...others, ...extraPool]).slice(0, 3)]);
    setOptions(opts);
    setFeedback(null);
    setLocked(false);
  };

  const start = () => {
    setScore(0); setStreak(0); setLevel(1); setTime(60);
    newQuestion();
    setPhase('playing');
  };

  useEffect(() => {
    if (phase !== 'playing') return;
    timerRef.current = window.setInterval(() => {
      setTime((t) => {
        if (t <= 1) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          setPhase('over');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) window.clearInterval(timerRef.current); };
  }, [phase]);

  useEffect(() => {
    if (phase === 'over') {
      const b = Math.max(best, score);
      setBest(b);
      writeHigh('net', b);
      postScore('net', score);
    }
  }, [phase]);

  const answer = (opt: string) => {
    if (locked) return;
    setLocked(true);
    const correctName = NETS.find((n) => n.id === netId)!.name;
    if (opt === correctName) {
      setFeedback('correct');
      setScore((s) => s + 10 + streak * 2);
      const ns = streak + 1;
      setStreak(ns);
      if (ns % 5 === 0) setLevel((l) => l + 1);
    } else {
      setFeedback('wrong');
      setStreak(0);
    }
    window.setTimeout(() => newQuestion(), 700);
  };

  if (phase === 'idle') {
    return <StartScreen title="Yoyilmani top" desc="2D yoyilma qaysi jismga tegishli?" rules={["60 soniya vaqt.", "To'g'ri javob: 10 ball + streak bonus.", "Yoyilmalar real shakllar.", "5 ta to'g'ri javobdan keyin daraja oshadi."]} high={best} onStart={start} onBack={onBack} />;
  }
  if (phase === 'over') {
    return <EndScreen score={score} best={best} onReplay={start} onBack={onBack} />;
  }
  const correctName = NETS.find((n) => n.id === netId)!.name;
  return (
    <div className="space-y-3">
      <Hud score={score} time={time} level={level} extra={`Streak: ${streak}`} />
      <div className="h-[220px] overflow-hidden rounded-xl border border-slate-800 bg-slate-950 p-2">
        <NetSvg id={netId} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        {options.map((o) => (
          <button key={o} type="button" disabled={locked} onClick={() => answer(o)}
            className={`rounded-xl border px-3 py-3 text-sm transition ${locked ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-cyan-400/40'}`}>
            {o}
          </button>
        ))}
      </div>
      {feedback ? <p className={`text-center text-sm ${feedback === 'correct' ? 'text-emerald-300' : 'text-rose-300'}`}>{feedback === 'correct' ? "To'g'ri!" : "Noto'g'ri! To'g'ri: " + correctName}</p> : null}
    </div>
  );
}

const VOLUME_SOLIDS: SolidKind[] = ['box', 'cylinder', 'cone', 'sphere', 'pyramid', 'prism'];

function volumeOf(kind: SolidKind, params: Record<string, number>) {
  const pi = Math.PI;
  if (kind === 'box') return params.a * params.b * params.c;
  if (kind === 'cylinder') return pi * params.r * params.r * params.h;
  if (kind === 'cone') return pi * params.r * params.r * params.h / 3;
  if (kind === 'sphere') return (4 / 3) * pi * Math.pow(params.r, 3);
  if (kind === 'pyramid') {
    const n = params.n || 4;
    const base = n * params.a * params.a / (4 * Math.tan(pi / n));
    return base * params.h / 3;
  }
  if (kind === 'prism') {
    const n = params.n || 6;
    const base = n * params.a * params.a / (4 * Math.tan(pi / n));
    return base * params.h;
  }
  return 0;
}

function dimsText(kind: SolidKind, params: Record<string, number>) {
  if (kind === 'box') return `a=${params.a}, b=${params.b}, c=${params.c}`;
  if (kind === 'cylinder' || kind === 'cone') return `r=${params.r}, h=${params.h}`;
  if (kind === 'sphere') return `r=${params.r}`;
  if (kind === 'pyramid' || kind === 'prism') return `n=${params.n}, a=${params.a}, h=${params.h}`;
  return '';
}

function VolumeGame({ onBack }: { onBack: () => void }) {
  const [phase, setPhase] = useState<'idle' | 'playing' | 'over'>('idle');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readHigh('volume'));
  const [level, setLevel] = useState(1);
  const [time, setTime] = useState(60);
  const [kind, setKind] = useState<SolidKind>('box');
  const [params, setParams] = useState<Record<string, number>>({});
  const [trueVol, setTrueVol] = useState(0);
  const [guess, setGuess] = useState(0);
  const [checked, setChecked] = useState(false);
  const [lastPoints, setLastPoints] = useState(0);
  const [round, setRound] = useState(0);
  const timerRef = useRef<number | null>(null);

  const newQuestion = () => {
    const k = VOLUME_SOLIDS[Math.floor(Math.random() * VOLUME_SOLIDS.length)];
    const p = defaultParams(k);
    const rp: Record<string, number> = { ...p };
    for (const key of Object.keys(rp)) {
      if (key === 'n') rp[key] = Math.max(3, Math.round(rp[key] + (Math.random() * 4 - 2)));
      else rp[key] = Math.max(0.5, +(rp[key] + (Math.random() * 4 - 2)).toFixed(1));
    }
    const tv = volumeOf(k, rp);
    setKind(k);
    setParams(rp);
    setTrueVol(tv);
    setGuess(Math.round(tv));
    setChecked(false);
    setLastPoints(0);
    setRound((r) => r + 1);
  };

  const start = () => {
    setScore(0); setLevel(1); setTime(60); setRound(0);
    newQuestion();
    setPhase('playing');
  };

  useEffect(() => {
    if (phase !== 'playing') return;
    timerRef.current = window.setInterval(() => {
      setTime((t) => {
        if (t <= 1) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          setPhase('over');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) window.clearInterval(timerRef.current); };
  }, [phase]);

  useEffect(() => {
    if (phase === 'over') {
      const b = Math.max(best, score);
      setBest(b);
      writeHigh('volume', b);
      postScore('volume', score);
    }
  }, [phase]);

  const check = () => {
    if (checked) return;
    const err = trueVol > 0 ? Math.abs(guess - trueVol) / trueVol : 1;
    let pts = 0;
    if (err < 0.05) pts = 100;
    else if (err < 0.15) pts = 50;
    else if (err < 0.3) pts = 20;
    setLastPoints(pts);
    setScore((s) => s + pts);
    setChecked(true);
    if (pts >= 50) setLevel((l) => l + 0);
  };

  const next = () => {
    newQuestion();
  };

  const solid = useMemo(() => buildSolid(kind, params), [kind, params]);
  const maxGuess = Math.max(10, Math.ceil(trueVol * 2) || 10);

  if (phase === 'idle') {
    return <StartScreen title="Hajmni chamala" desc="Jism va o'lchamlari ko'rinadi. Hajmni taxmin qiling." rules={["60 soniya vaqt.", "Xato <5%: 100 ball, <15%: 50, <30%: 20.", "To'g'ri javob ko'rsatiladi.", "Sliderni suring va Tekshirish bosing."]} high={best} onStart={start} onBack={onBack} />;
  }
  if (phase === 'over') {
    return <EndScreen score={score} best={best} onReplay={start} onBack={onBack} />;
  }
  return (
    <div className="space-y-3">
      <Hud score={score} time={time} level={level} extra={`Raund: ${round}`} />
      <div className="h-[200px] overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
        <Scene3D items={[{ id: 'v', solid, color: '#9fe8ff', opacity: 0.4, showEdges: true }]} view="free" showAxes={false} showGrid className="h-full" />
      </div>
      <Glass className="p-3">
        <p className="text-sm text-slate-200">Jism: <span className="text-cyan-300">{SOLID_SPECS.find((s) => s.kind === kind)?.name}</span></p>
        <p className="text-xs text-slate-400">O'lchamlar: {dimsText(kind, params)}</p>
        {!checked ? (
          <>
            <div className="mt-2">
              <label className="text-xs text-slate-300">Taxmin: {guess}</label>
              <input type="range" min={0} max={maxGuess} step={1} value={guess} onChange={(e) => setGuess(Number(e.target.value))} className="w-full" />
            </div>
            <Btn primary onClick={check} className="mt-2">Tekshirish</Btn>
          </>
        ) : (
          <div className="mt-2 space-y-1">
            <p className="text-sm text-slate-200">To'g'ri hajm: <span className="text-cyan-300 font-semibold">{trueVol.toFixed(3)}</span></p>
            <p className="text-sm text-slate-200">Sizning taxmin: <span className="text-amber-300">{guess}</span></p>
            <p className={`text-sm font-semibold ${lastPoints > 0 ? 'text-emerald-300' : 'text-rose-300'}`}>+{lastPoints} ball</p>
            <Btn primary onClick={next}>Keyingi</Btn>
          </div>
        )}
      </Glass>
    </div>
  );
}

export default function Games({ initial }: { initial?: any }) {
  void initial;
  const [active, setActive] = useState<GameId | null>(null);
  if (active === 'shape') return <ShapeGame onBack={() => setActive(null)} />;
  if (active === 'section') return <SectionGame onBack={() => setActive(null)} />;
  if (active === 'net') return <NetGame onBack={() => setActive(null)} />;
  if (active === 'volume') return <VolumeGame onBack={() => setActive(null)} />;

  return (
    <div className="h-full overflow-y-auto bg-slate-950 text-slate-100 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] thin-scroll">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">O'yinlar</h1>
          <p className="text-sm text-slate-400">Geometriya o'yinlari</p>
        </div>

      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {GAME_META.map((g) => (
          <button key={g.id} onClick={() => setActive(g.id)}
            className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-left transition hover:border-cyan-500/40">
            <h3 className="font-semibold text-cyan-300">{g.title}</h3>
            <p className="mt-1 text-xs text-slate-400">{g.desc}</p>
            <p className="mt-2 text-[10px] text-slate-500">Eng yaxshi: {readHigh(g.id)}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
