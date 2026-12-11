import { evaluate } from 'mathjs';
import { Solid } from './solids';
import { fmt } from './format';
import { len, sub } from './vec';

export interface Measure {
  key: string;
  label: string;
  formula: string;
  value: number;
  unit: string;
  steps: string[];
}

export interface SolidMath {
  measures: Measure[];
  scope: Record<string, number>;
  symbols: { symbol: string; label: string; value: number }[];
}

const PI = Math.PI;

function substitute(formula: string, scope: Record<string, number>): string {
  let out = formula.replace(/π/g, fmt(PI, 4));
  const keys = Object.keys(scope).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    out = out.replace(new RegExp(`\\b${k}\\b`, 'g'), fmt(scope[k]));
  }
  return out;
}

function make(
  key: string,
  label: string,
  formula: string,
  expr: string,
  scope: Record<string, number>,
  unit: string
): Measure {
  let value = NaN;
  try {
    const r = evaluate(expr, scope);
    value = typeof r === 'number' ? r : Number(r);
  } catch {
    value = NaN;
  }
  return {
    key,
    label,
    formula,
    value,
    unit,
    steps: [
      formula,
      substitute(formula, scope),
      `= ${fmt(value, 3)}${unit ? ' ' + unit : ''}`
    ]
  };
}

const SIGN: Record<string, string> = {
  a: 'a',
  b: 'b',
  c: 'c',
  h: 'h',
  n: 'n',
  r: 'r',
  r1: 'r₁',
  r2: 'r₂',
  a1: 'a₁',
  a2: 'a₂'
};

const LABELS: Record<string, string> = {
  a: 'O‘lcham a',
  b: 'Eni',
  c: 'Balandlik',
  h: 'Balandlik',
  n: 'Tomonlar soni',
  r: 'Radius',
  r1: 'Pastki radius',
  r2: 'Yuqori radius',
  a1: 'Pastki qirra',
  a2: 'Yuqori qirra'
};

const U2 = 'kv. birlik';
const U3 = 'kub birlik';
const U1 = 'birlik';

export function computeSolidMath(solid: Solid): SolidMath {
  const p = solid.params;
  const scope: Record<string, number> = { ...p };
  const out: Measure[] = [];
  const kind = solid.kind;
  const n = Math.max(3, Math.round(p.n ?? 4));

  // helpers reused inside expressions
  scope.tanPn = Math.tan(PI / n);
  scope.sinPn = Math.sin(PI / n);

  if (kind === 'box') {
    const { a, b, c } = p;
    scope.Sb = a * b;
    out.push(make('V', 'Hajm', 'V = a · b · c', 'a*b*c', scope, U3));
    out.push(make('S', 'To‘la sirt yuzasi', 'S = 2(a·b + b·c + a·c)', '2*(a*b+b*c+a*c)', scope, U2));
    out.push(make('Sl', 'Yon sirt yuzasi', 'S_yon = 2(a + b) · c', '2*(a+b)*c', scope, U2));
    out.push(make('P', 'Asos perimetri', 'P = 2(a + b)', '2*(a+b)', scope, U1));
    out.push(make('d', 'Fazoviy diagonal', 'd = √(a² + b² + c²)', 'sqrt(a^2+b^2+c^2)', scope, U1));
    out.push(make('df', 'Asos diagonali', 'd_asos = √(a² + b²)', 'sqrt(a^2+b^2)', scope, U1));
    out.push(make('A', 'Diagonal kesim yuzasi', 'S_d = d_asos · c', 'sqrt(a^2+b^2)*c', scope, U2));
  } else if (kind === 'prism') {
    scope.Sb = (n * p.a * p.a) / (4 * Math.tan(PI / n));
    scope.Pb = n * p.a;
    scope.R = p.a / (2 * Math.sin(PI / n));
    scope.m = p.a / (2 * Math.tan(PI / n));
    out.push(make('Sb', 'Asos yuzasi', 'S_asos = n·a² / (4·tan(π/n))', '(n*a^2)/(4*tan(pi/n))', scope, U2));
    out.push(make('V', 'Hajm', 'V = S_asos · h', 'Sb*h', scope, U3));
    out.push(make('Sl', 'Yon sirt yuzasi', 'S_yon = P_asos · h = n·a·h', 'n*a*h', scope, U2));
    out.push(make('S', 'To‘la sirt yuzasi', 'S = 2·S_asos + S_yon', '2*Sb+n*a*h', scope, U2));
    out.push(make('P', 'Asos perimetri', 'P = n · a', 'n*a', scope, U1));
    out.push(make('R', 'Asosga tashqi chizilgan aylana radiusi', 'R = a / (2·sin(π/n))', 'a/(2*sin(pi/n))', scope, U1));
    out.push(make('m', 'Asos apofemasi', 'm = a / (2·tan(π/n))', 'a/(2*tan(pi/n))', scope, U1));
  } else if (kind === 'pyramid') {
    scope.Sb = (n * p.a * p.a) / (4 * Math.tan(PI / n));
    scope.Pb = n * p.a;
    scope.m = p.a / (2 * Math.tan(PI / n));
    scope.l = Math.sqrt(p.h * p.h + scope.m * scope.m);
    scope.R = p.a / (2 * Math.sin(PI / n));
    out.push(make('Sb', 'Asos yuzasi', 'S_asos = n·a² / (4·tan(π/n))', '(n*a^2)/(4*tan(pi/n))', scope, U2));
    out.push(make('m', 'Asos apofemasi', 'm = a / (2·tan(π/n))', 'a/(2*tan(pi/n))', scope, U1));
    out.push(make('l', 'Apotema (yon yog‘ tekisligi balandligi)', 'l = √(h² + m²)', 'sqrt(h^2+m^2)', scope, U1));
    out.push(make('be', 'Yon qirra uzunligi', 'b = √(h² + R²)', 'sqrt(h^2+R^2)', scope, U1));
    out.push(make('V', 'Hajm', 'V = ⅓ · S_asos · h', 'Sb*h/3', scope, U3));
    out.push(make('Sl', 'Yon sirt yuzasi', 'S_yon = ½ · P_asos · l', '0.5*n*a*l', scope, U2));
    out.push(make('S', 'To‘la sirt yuzasi', 'S = S_asos + S_yon', 'Sb+0.5*n*a*l', scope, U2));
  } else if (kind === 'cylinder') {
    scope.Sb = PI * p.r * p.r;
    scope.Pb = 2 * PI * p.r;
    out.push(make('Sb', 'Asos yuzasi', 'S_asos = πr²', 'pi*r^2', scope, U2));
    out.push(make('V', 'Hajm', 'V = πr²h', 'pi*r^2*h', scope, U3));
    out.push(make('Sl', 'Yon sirt yuzasi', 'S_yon = 2πrh', '2*pi*r*h', scope, U2));
    out.push(make('S', 'To‘la sirt yuzasi', 'S = 2πr(r + h)', '2*pi*r*(r+h)', scope, U2));
    out.push(make('P', 'Asos aylanasi', 'C = 2πr', '2*pi*r', scope, U1));
    out.push(make('d', 'Asos diametri', 'd = 2r', '2*r', scope, U1));
    out.push(make('Ak', 'O‘q kesimi yuzasi', 'S_o‘q = 2r · h', '2*r*h', scope, U2));
  } else if (kind === 'cone') {
    scope.l = Math.sqrt(p.r * p.r + p.h * p.h);
    out.push(make('l', 'Yasovchi (apotema)', 'l = √(r² + h²)', 'sqrt(r^2+h^2)', scope, U1));
    out.push(make('Sb', 'Asos yuzasi', 'S_asos = πr²', 'pi*r^2', scope, U2));
    out.push(make('V', 'Hajm', 'V = ⅓πr²h', '(pi*r^2*h)/3', scope, U3));
    out.push(make('Sl', 'Yon sirt yuzasi', 'S_yon = πrl', 'pi*r*sqrt(r^2+h^2)', scope, U2));
    out.push(make('S', 'To‘la sirt yuzasi', 'S = πr(r + l)', 'pi*r*(r+sqrt(r^2+h^2))', scope, U2));
    out.push(make('A', 'O‘q kesimi yuzasi', 'S_o‘q = r · h', 'r*h', scope, U2));
  } else if (kind === 'sphere') {
    out.push(make('V', 'Hajm', 'V = 4/3 · πr³', '(4/3)*pi*r^3', scope, U3));
    out.push(make('S', 'Sirt yuzasi', 'S = 4πr²', '4*pi*r^2', scope, U2));
    out.push(make('d', 'Diametr', 'd = 2r', '2*r', scope, U1));
    out.push(make('C', 'Katta aylana uzunligi', 'C = 2πr', '2*pi*r', scope, U1));
    out.push(make('Ak', 'Katta aylana yuzasi', 'S = πr²', 'pi*r^2', scope, U2));
  } else if (kind === 'frustumCone') {
    const { r1, r2, h } = p;
    scope.l = Math.sqrt(h * h + (r1 - r2) * (r1 - r2));
    out.push(make('l', 'Yasovchi', 'l = √(h² + (r₁ − r₂)²)', 'sqrt(h^2+(r1-r2)^2)', scope, U1));
    out.push(make('V', 'Hajm', 'V = ⅓πh(r₁² + r₁r₂ + r₂²)', '(pi*h*(r1^2+r1*r2+r2^2))/3', scope, U3));
    out.push(make('Sl', 'Yon sirt yuzasi', 'S_yon = π(r₁ + r₂)l', 'pi*(r1+r2)*sqrt(h^2+(r1-r2)^2)', scope, U2));
    out.push(
      make('S', 'To‘la sirt yuzasi', 'S = π(r₁² + r₂²) + S_yon', 'pi*(r1^2+r2^2)+pi*(r1+r2)*sqrt(h^2+(r1-r2)^2)', scope, U2)
    );
    out.push(make('Sb', 'Pastki asos yuzasi', 'S₁ = πr₁²', 'pi*r1^2', scope, U2));
    out.push(make('St', 'Yuqori asos yuzasi', 'S₂ = πr₂²', 'pi*r2^2', scope, U2));
  } else if (kind === 'frustumPyramid') {
    const { a1, a2, h } = p;
    const s1 = (n * a1 * a1) / (4 * Math.tan(PI / n));
    const s2 = (n * a2 * a2) / (4 * Math.tan(PI / n));
    const m1 = a1 / (2 * Math.tan(PI / n));
    const m2 = a2 / (2 * Math.tan(PI / n));
    scope.S1 = s1;
    scope.S2 = s2;
    scope.l = Math.sqrt(h * h + (m1 - m2) * (m1 - m2));
    out.push(make('S1', 'Pastki asos yuzasi', 'S₁ = n·a₁² / (4·tan(π/n))', '(n*a1^2)/(4*tan(pi/n))', scope, U2));
    out.push(make('S2', 'Yuqori asos yuzasi', 'S₂ = n·a₂² / (4·tan(π/n))', '(n*a2^2)/(4*tan(pi/n))', scope, U2));
    out.push(
      make('l', 'Yon yog‘ apofemasi', 'l = √(h² + (m₁ − m₂)²)', 'sqrt(h^2+(m1-m2)^2)', {
        ...scope,
        m1,
        m2
      }, U1)
    );
    out.push(
      make('V', 'Hajm', 'V = (h/3)(S₁ + √(S₁S₂) + S₂)', 'h/3*(S1+sqrt(S1*S2)+S2)', scope, U3)
    );
    out.push(
      make('Sl', 'Yon sirt yuzasi', 'S_yon = ½·n·(a₁ + a₂)·l', '0.5*n*(a1+a2)*sqrt(h^2+(m1-m2)^2)', {
        ...scope,
        m1,
        m2
      }, U2)
    );
    out.push(
      make('S', 'To‘la sirt yuzasi', 'S = S₁ + S₂ + S_yon', 'S1+S2+0.5*n*(a1+a2)*sqrt(h^2+(m1-m2)^2)', {
        ...scope,
        m1,
        m2
      }, U2)
    );
  } else {
    // Regular polyhedra
    const a = p.a;
    const table: Record<string, { V: number; S: number; R: number; r: number; F: number; E: number }> = {
      tetra: { V: a ** 3 / (6 * Math.SQRT2), S: Math.sqrt(3) * a * a, R: (a * Math.sqrt(6)) / 4, r: (a * Math.sqrt(6)) / 12, F: 4, E: 6 },
      octa: { V: (Math.SQRT2 / 3) * a ** 3, S: 2 * Math.sqrt(3) * a * a, R: (a * Math.SQRT2) / 2, r: (a * Math.sqrt(6)) / 6, F: 8, E: 12 },
      dodeca: {
        V: ((15 + 7 * Math.sqrt(5)) / 4) * a ** 3,
        S: 3 * Math.sqrt(25 + 10 * Math.sqrt(5)) * a * a,
        R: ((Math.sqrt(3) * (1 + Math.sqrt(5))) / 4) * a,
        r: (a / 2) * Math.sqrt((25 + 11 * Math.sqrt(5)) / 10),
        F: 12,
        E: 30
      },
      icosa: {
        V: ((5 * (3 + Math.sqrt(5))) / 12) * a ** 3,
        S: 5 * Math.sqrt(3) * a * a,
        R: (a / 4) * Math.sqrt(10 + 2 * Math.sqrt(5)),
        r: (a * Math.sqrt(3) * (3 + Math.sqrt(5))) / 12,
        F: 20,
        E: 30
      }
    };
    const t = table[kind] ?? table.tetra;
    if (kind === 'tetra') {
      out.push(make('V', 'Hajm', 'V = a³ / (6√2)', 'a^3/(6*sqrt(2))', scope, U3));
      out.push(make('S', 'To‘la sirt yuzasi', 'S = √3 · a²', 'sqrt(3)*a^2', scope, U2));
      out.push(make('H', 'Balandlik', 'H = a·√(2/3)', 'a*sqrt(2/3)', scope, U1));
    } else {
      const fx = kind === 'octa' ? ['V = (√2/3)·a³', '(sqrt(2)/3)*a^3'] : kind === 'dodeca' ? ['V = ((15 + 7√5)/4)·a³', '((15+7*sqrt(5))/4)*a^3'] : ['V = (5(3 + √5)/12)·a³', '((5*(3+sqrt(5)))/12)*a^3'];
      const fs = kind === 'octa' ? ['S = 2√3 · a²', '2*sqrt(3)*a^2'] : kind === 'dodeca' ? ['S = 3√(25 + 10√5) · a²', '3*sqrt(25+10*sqrt(5))*a^2'] : ['S = 5√3 · a²', '5*sqrt(3)*a^2'];
      out.push(make('V', 'Hajm', fx[0], fx[1], scope, U3));
      out.push(make('S', 'To‘la sirt yuzasi', fs[0], fs[1], scope, U2));
    }
    const radFormulas: Record<string, [string, string, string, string]> = {
      tetra: ['R = a√6 / 4', 'a*sqrt(6)/4', 'r = a√6 / 12', 'a*sqrt(6)/12'],
      octa: ['R = a√2 / 2', 'a*sqrt(2)/2', 'r = a√6 / 6', 'a*sqrt(6)/6'],
      dodeca: [
        'R = (√3/4)(1 + √5)·a',
        '(sqrt(3)/4)*(1+sqrt(5))*a',
        'r = (a/2)·√((25 + 11√5)/10)',
        '(a/2)*sqrt((25+11*sqrt(5))/10)'
      ],
      icosa: ['R = (a/4)·√(10 + 2√5)', '(a/4)*sqrt(10+2*sqrt(5))', 'r = (a/12)·√3·(3 + √5)', '(a/12)*sqrt(3)*(3+sqrt(5))']
    };
    const rf = radFormulas[kind] ?? radFormulas.tetra;
    out.push(make('R', 'Tashqi chizilgan shar radiusi', rf[0], rf[1], scope, U1));
    out.push(make('ri', 'Ichki chizilgan shar radiusi', rf[2], rf[3], scope, U1));
    out.push({
      key: 'FE',
      label: 'Yoqlar · qirralar · uchlari',
      formula: 'Eyler: V − E + F = 2',
      value: t.E,
      unit: '',
      steps: [`F = ${t.F}`, `E = ${t.E}`, `V = ${solid.vertices.length}`, `${solid.vertices.length} − ${t.E} + ${t.F} = 2`]
    });
  }

  // edge inventory (measured on the real mesh, sharp edges only)
  let edgeSum = 0;
  for (const [i, j] of solid.edges) edgeSum += len(sub(solid.vertices[i], solid.vertices[j]));
  if (edgeSum > 1e-6) out.push({
    key: 'edges',
    label: 'Qirralar uzunliklari yig‘indisi',
    formula: 'Σ |eᵢ|',
    value: edgeSum,
    unit: U1,
    steps: [`Qirralar soni: ${solid.edges.length}`, `Σ |eᵢ| = ${fmt(edgeSum, 3)}`]
  });

  const symbols = Object.keys(p)
    .filter((k) => Number.isFinite(p[k]))
    .map((k) => ({ symbol: SIGN[k] ?? k, label: LABELS[k] ?? k, value: p[k] }));

  return { measures: out, scope, symbols };
}

export function evaluateAnswer(expr: string, scope: Record<string, number>): number | null {
  try {
    const r = evaluate(expr, scope);
    const v = typeof r === 'number' ? r : Number(r);
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}
