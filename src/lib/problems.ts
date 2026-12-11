import { SolidKind, ParamSpec } from './solids';

export type Level = 'boshlangich' | 'orta' | 'murakkab' | 'olimpiada';

export interface Problem {
  id: string;
  level: Level;
  title: string;
  text: string;
  kind: SolidKind;
  params: Record<string, number>;
  controls: ParamSpec[];
  question: string;
  answerExpr: string;
  unit: string;
  /** keep a = b = c while the single side slider moves (cube problems) */
  cubeSync?: boolean;
  solution: (p: Record<string, number>, answer: number) => string[];
}

export const LEVELS: { id: Level; name: string; color: string }[] = [
  { id: 'boshlangich', name: 'Boshlang‘ich', color: '#4ade80' },
  { id: 'orta', name: 'O‘rta', color: '#facc15' },
  { id: 'murakkab', name: 'Murakkab', color: '#fb923c' },
  { id: 'olimpiada', name: 'Olimpiada', color: '#f472b6' }
];

export const PROBLEMS: Problem[] = [
  {
    id: 'cube-v',
    level: 'boshlangich',
    title: 'Kubning hajmi',
    text: 'Qirrasi a bo‘lgan kub berilgan. Uning hajmini toping.',
    kind: 'box',
    params: { a: 4, b: 4, c: 4 },
    controls: [{ key: 'a', label: 'Qirra a', min: 1, max: 10, step: 0.5, def: 4 }],
    question: 'Kubning hajmi V = ?',
    answerExpr: 'a^3',
    unit: 'kub birlik',
    cubeSync: true,
    solution: (p, ans) => [
      'Kub — barcha qirralari teng parallelepiped.',
      'V = a · a · a = a³',
      `V = ${p.a}³`,
      `Javob: V = ${ans.toFixed(2)} kub birlik`
    ]
  },
  {
    id: 'box-v',
    level: 'boshlangich',
    title: 'Parallelepiped hajmi',
    text: 'O‘lchamlari a, b, c bo‘lgan to‘g‘ri burchakli parallelepiped berilgan.',
    kind: 'box',
    params: { a: 5, b: 3, c: 4 },
    controls: [
      { key: 'a', label: 'Uzunlik a', min: 1, max: 10, step: 0.5, def: 5 },
      { key: 'b', label: 'Eni b', min: 1, max: 10, step: 0.5, def: 3 },
      { key: 'c', label: 'Balandlik c', min: 1, max: 10, step: 0.5, def: 4 }
    ],
    question: 'Hajm V = ?',
    answerExpr: 'a*b*c',
    unit: 'kub birlik',
    solution: (p, ans) => [
      'To‘g‘ri burchakli parallelepiped hajmi: V = a · b · c',
      `V = ${p.a} · ${p.b} · ${p.c}`,
      `Javob: V = ${ans.toFixed(2)} kub birlik`
    ]
  },
  {
    id: 'cube-s',
    level: 'boshlangich',
    title: 'Kubning to‘la sirti',
    text: 'Qirrasi a bo‘lgan kubning to‘la sirt yuzasini toping.',
    kind: 'box',
    params: { a: 3, b: 3, c: 3 },
    controls: [{ key: 'a', label: 'Qirra a', min: 1, max: 10, step: 0.5, def: 3 }],
    question: 'S = ?',
    answerExpr: '6*a^2',
    unit: 'kv. birlik',
    cubeSync: true,
    solution: (p, ans) => [
      'Kubning 6 ta yoqi bor, har biri a × a kvadrat.',
      'S = 6 · a²',
      `S = 6 · ${p.a}² = 6 · ${(p.a * p.a).toFixed(2)}`,
      `Javob: S = ${ans.toFixed(2)} kv. birlik`
    ]
  },
  {
    id: 'cyl-v',
    level: 'orta',
    title: 'Silindr hajmi',
    text: 'Asos radiusi r va balandligi h bo‘lgan silindr berilgan.',
    kind: 'cylinder',
    params: { r: 3, h: 8 },
    controls: [
      { key: 'r', label: 'Radius r', min: 1, max: 6, step: 0.25, def: 3 },
      { key: 'h', label: 'Balandlik h', min: 1, max: 10, step: 0.5, def: 8 }
    ],
    question: 'Hajm V = ? (π ≈ 3,1416)',
    answerExpr: 'pi*r^2*h',
    unit: 'kub birlik',
    solution: (p, ans) => [
      'Silindr hajmi: V = πr²h',
      `Asos yuzasi: S = π · ${p.r}² = ${(Math.PI * p.r * p.r).toFixed(3)}`,
      `V = ${(Math.PI * p.r * p.r).toFixed(3)} · ${p.h}`,
      `Javob: V ≈ ${ans.toFixed(2)} kub birlik`
    ]
  },
  {
    id: 'cone-lat',
    level: 'orta',
    title: 'Konusning yon sirti',
    text: 'Asos radiusi r, balandligi h bo‘lgan konusning yon sirt yuzasini toping.',
    kind: 'cone',
    params: { r: 3, h: 4 },
    controls: [
      { key: 'r', label: 'Radius r', min: 1, max: 6, step: 0.25, def: 3 },
      { key: 'h', label: 'Balandlik h', min: 1, max: 10, step: 0.5, def: 4 }
    ],
    question: 'S_yon = ?',
    answerExpr: 'pi*r*sqrt(r^2+h^2)',
    unit: 'kv. birlik',
    solution: (p, ans) => {
      const l = Math.sqrt(p.r * p.r + p.h * p.h);
      return [
        'Avval yasovchini topamiz: l = √(r² + h²)',
        `l = √(${p.r}² + ${p.h}²) = ${l.toFixed(3)}`,
        'Yon sirt: S_yon = π · r · l',
        `S_yon = 3,1416 · ${p.r} · ${l.toFixed(3)}`,
        `Javob: S_yon ≈ ${ans.toFixed(2)} kv. birlik`
      ];
    }
  },
  {
    id: 'pyr-lat',
    level: 'orta',
    title: 'Piramidaning yon sirti',
    text: 'Asos qirrasi a, balandligi h bo‘lgan muntazam to‘rtburchakli piramida berilgan.',
    kind: 'pyramid',
    params: { n: 4, a: 4, h: 5 },
    controls: [
      { key: 'a', label: 'Asos qirrasi a', min: 1, max: 8, step: 0.5, def: 4 },
      { key: 'h', label: 'Balandlik h', min: 1, max: 10, step: 0.5, def: 5 }
    ],
    question: 'To‘la sirt S = ?',
    answerExpr: 'a^2 + 2*a*sqrt(h^2+(a/2)^2)',
    unit: 'kv. birlik',
    solution: (p, ans) => {
      const m = p.a / 2;
      const l = Math.sqrt(p.h * p.h + m * m);
      return [
        'Asos apofemasi: m = a/2',
        'Yon yog‘ apofemasi: l = √(h² + m²)',
        `l = √(${p.h}² + ${m}²) = ${l.toFixed(3)}`,
        'Yon sirt: S_yon = ½ · P_asos · l = 2·a·l',
        `S_asos = ${p.a}² = ${(p.a * p.a).toFixed(2)}`,
        `Javob: S ≈ ${ans.toFixed(2)} kv. birlik`
      ];
    }
  },
  {
    id: 'fc-v',
    level: 'murakkab',
    title: 'Kesik konus hajmi',
    text: 'Pastki radiusi r₁, yuqori radiusi r₂, balandligi h bo‘lgan kesik konus berilgan.',
    kind: 'frustumCone',
    params: { r1: 4, r2: 2, h: 6 },
    controls: [
      { key: 'r1', label: 'r₁', min: 2, max: 6, step: 0.25, def: 4 },
      { key: 'r2', label: 'r₂', min: 0.5, max: 5, step: 0.25, def: 2 },
      { key: 'h', label: 'Balandlik h', min: 1, max: 10, step: 0.5, def: 6 }
    ],
    question: 'Hajm V = ?',
    answerExpr: '(pi*h*(r1^2+r1*r2+r2^2))/3',
    unit: 'kub birlik',
    solution: (p, ans) => [
      'Kesik konus hajmi: V = ⅓πh(r₁² + r₁r₂ + r₂²)',
      `r₁² + r₁r₂ + r₂² = ${(p.r1 ** 2 + p.r1 * p.r2 + p.r2 ** 2).toFixed(3)}`,
      `V = ⅓ · 3,1416 · ${p.h} · ${(p.r1 ** 2 + p.r1 * p.r2 + p.r2 ** 2).toFixed(3)}`,
      `Javob: V ≈ ${ans.toFixed(2)} kub birlik`
    ]
  },
  {
    id: 'cube-diag',
    level: 'murakkab',
    title: 'Kubning diagonal kesimi',
    text: 'Qirrasi a bo‘lgan kub asos diagonali orqali o‘tuvchi vertikal tekislik bilan kesilgan.',
    kind: 'box',
    params: { a: 4, b: 4, c: 4 },
    controls: [{ key: 'a', label: 'Qirra a', min: 1, max: 8, step: 0.5, def: 4 }],
    question: 'Kesim yuzasi S_kesim = ?',
    answerExpr: 'a^2*sqrt(2)',
    unit: 'kv. birlik',
    cubeSync: true,
    solution: (p, ans) => [
      'Kesim — to‘g‘ri to‘rtburchak: tomonlari a va a√2.',
      `Asos diagonali: d = a√2 = ${(p.a * Math.SQRT2).toFixed(3)}`,
      'S = a · d = a²√2',
      `Javob: S = ${ans.toFixed(2)} kv. birlik`
    ]
  },
  {
    id: 'tetra-v',
    level: 'olimpiada',
    title: 'Tetraedr hajmi',
    text: 'Barcha qirralari a ga teng muntazam tetraedr berilgan.',
    kind: 'tetra',
    params: { a: 6 },
    controls: [{ key: 'a', label: 'Qirra a', min: 1, max: 9, step: 0.5, def: 6 }],
    question: 'Hajm V = ?',
    answerExpr: 'a^3/(6*sqrt(2))',
    unit: 'kub birlik',
    solution: (p, ans) => [
      'Muntazam tetraedr hajmi: V = a³ / (6√2)',
      `a³ = ${p.a}³ = ${(p.a ** 3).toFixed(2)}`,
      `6√2 = ${(6 * Math.SQRT2).toFixed(4)}`,
      `Javob: V ≈ ${ans.toFixed(2)} kub birlik`
    ]
  },
  {
    id: 'prism-s',
    level: 'olimpiada',
    title: 'Uchburchakli prizma',
    text: 'Asosi muntazam uchburchak (qirrasi a), balandligi h bo‘lgan to‘g‘ri prizma berilgan.',
    kind: 'prism',
    params: { n: 3, a: 4, h: 6 },
    controls: [
      { key: 'a', label: 'Asos qirrasi a', min: 1, max: 8, step: 0.5, def: 4 },
      { key: 'h', label: 'Balandlik h', min: 1, max: 10, step: 0.5, def: 6 }
    ],
    question: 'To‘la sirt S = ?',
    answerExpr: '2*(sqrt(3)/4)*a^2 + 3*a*h',
    unit: 'kv. birlik',
    solution: (p, ans) => {
      const sb = (Math.sqrt(3) / 4) * p.a * p.a;
      return [
        'Asos yuzasi: S_asos = (√3/4)·a²',
        `S_asos = (√3/4)·${p.a}² = ${sb.toFixed(3)}`,
        'Yon sirt: S_yon = P·h = 3a·h',
        `S_yon = 3·${p.a}·${p.h} = ${(3 * p.a * p.h).toFixed(2)}`,
        'S = 2·S_asos + S_yon',
        `Javob: S = ${ans.toFixed(2)} kv. birlik`
      ];
    }
  },
  {
    id: 'inscribed-sphere',
    level: 'olimpiada',
    title: 'Kubga ichki chizilgan shar',
    text: 'Qirrasi a bo‘lgan kubga ichki chizilgan shar berilgan. Shar hajmini toping.',
    kind: 'sphere',
    params: { r: 2 },
    controls: [{ key: 'r', label: 'Kub qirrasi a = 2r', min: 1, max: 8, step: 0.5, def: 2 }],
    question: 'Shar hajmi V = ?',
    answerExpr: '(4/3)*pi*r^3',
    unit: 'kub birlik',
    solution: (p, ans) => [
      'Ichki chizilgan sharning diametri kub qirrasiga teng: r = a/2',
      `r = ${p.r}`,
      'V = 4/3 · π · r³',
      `Javob: V ≈ ${ans.toFixed(2)} kub birlik`
    ]
  },
  {
    id: 'octa-v',
    level: 'murakkab',
    title: 'Oktaedr hajmi',
    text: 'Qirrasi a bo‘lgan muntazam oktaedr berilgan.',
    kind: 'octa',
    params: { a: 4 },
    controls: [{ key: 'a', label: 'Qirra a', min: 1, max: 8, step: 0.5, def: 4 }],
    question: 'Hajm V = ?',
    answerExpr: '(sqrt(2)/3)*a^3',
    unit: 'kub birlik',
    solution: (p, ans) => [
      'Muntazam oktaedr hajmi: V = (√2 / 3)·a³',
      `a³ = ${(p.a ** 3).toFixed(2)}`,
      '√2 / 3 ≈ 0,4714',
      `Javob: V ≈ ${ans.toFixed(2)} kub birlik`
    ]
  }
];
