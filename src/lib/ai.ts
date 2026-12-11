import { SolidKind, SOLID_SPECS, buildSolid, defaultParams, specOf } from './solids';
import { computeSection, planeFromAngles } from './section';
import { fmt } from './format';

export interface AiFormula {
  label: string;
  formula: string;
}

export interface AiModelSpec {
  kind: SolidKind;
  params: Record<string, number>;
}

export interface AiSectionSpec {
  theta: number;
  phi: number;
  offset: number;
}

export interface AiPayload {
  reply: string;
  steps: string[];
  formulas: AiFormula[];
  model: AiModelSpec | null;
  section: AiSectionSpec | null;
  claimedArea: number | null;
}

export interface AiVerification {
  area: number;
  perimeter: number;
  matches: boolean | null;
  diffPct: number | null;
  shape: string;
  sides: number;
}

const KINDS = SOLID_SPECS.map((s) => s.kind);

function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function clampToSpec(kind: SolidKind, raw: unknown): Record<string, number> {
  const spec = specOf(kind);
  const out = defaultParams(kind);
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    for (const p of spec.params) {
      const v = num(obj[p.key]);
      if (v === null) continue;
      out[p.key] = Math.min(p.max, Math.max(p.min, p.integer ? Math.round(v) : v));
    }
  }
  return out;
}

/** Turn whatever the model returned into a safe, typed payload. */
export function normalizeAiPayload(raw: unknown): AiPayload {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const reply = typeof r.reply === 'string' ? r.reply : typeof r.answer === 'string' ? r.answer : '';
  const steps = Array.isArray(r.steps)
    ? r.steps.filter((s): s is string => typeof s === 'string').map((s) => s.slice(0, 800)).slice(0, 20)
    : [];
  const formulas = Array.isArray(r.formulas)
    ? r.formulas
        .filter((f) => f && typeof f === 'object')
        .map((f) => {
          const o = f as Record<string, unknown>;
          return {
            label: typeof o.label === 'string' ? o.label.slice(0, 120) : 'Formula',
            formula: typeof o.formula === 'string' ? o.formula.slice(0, 300) : ''
          };
        })
        .filter((f) => f.formula)
        .slice(0, 12)
    : [];

  let model: AiModelSpec | null = null;
  if (r.model && typeof r.model === 'object') {
    const m = r.model as Record<string, unknown>;
    const kind = typeof m.kind === 'string' && (KINDS as string[]).includes(m.kind) ? (m.kind as SolidKind) : null;
    if (kind) model = { kind, params: clampToSpec(kind, m.params) };
  }

  let section: AiSectionSpec | null = null;
  if (r.section && typeof r.section === 'object') {
    const s = r.section as Record<string, unknown>;
    const theta = num(s.theta) ?? 0;
    const phi = num(s.phi) ?? 0;
    const offset = num(s.offset) ?? 0;
    section = {
      theta: Math.max(0, Math.min(180, theta)),
      phi: ((phi % 360) + 360) % 360,
      offset
    };
  }

  return {
    reply: reply.slice(0, 8000),
    steps,
    formulas,
    model,
    section,
    claimedArea: num(r.claimedArea)
  };
}

/** Recompute the geometry locally so the model's numbers are never trusted alone. */
export function verifyAiGeometry(p: AiPayload): AiVerification | null {
  if (!p.model) return null;
  const solid = buildSolid(p.model.kind, p.model.params);
  const theta = p.section?.theta ?? 0;
  const phi = p.section?.phi ?? 0;
  const offset = p.section?.offset ?? 0;
  const plane = planeFromAngles(theta, phi, offset);
  const loops = computeSection(solid, plane);
  if (!loops.length) {
    return { area: 0, perimeter: 0, matches: null, diffPct: null, shape: 'kesim yo‘q', sides: 0 };
  }
  const area = loops.reduce((s, l) => s + l.area, 0);
  const perimeter = loops.reduce((s, l) => s + l.perimeter, 0);
  const diffPct =
    p.claimedArea !== null && p.claimedArea > 0 ? (Math.abs(area - p.claimedArea) / area) * 100 : null;
  return {
    area,
    perimeter,
    matches: diffPct === null ? null : diffPct <= 2,
    diffPct,
    shape: `${loops[0].sides} qirrali kesim`,
    sides: loops[0].sides
  };
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AskResult {
  payload: AiPayload;
  verification: AiVerification | null;
}

/** Server-side proxy call. The Groq key never reaches this file or the browser. */
export async function askGeometryAi(turns: ChatTurn[], image?: string | null): Promise<AskResult> {
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: turns.slice(-10).map((t) => ({ role: t.role, content: t.content.slice(0, 4000) })),
      image: image ?? null
    })
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const msg = typeof data.error === 'string' ? data.error : `Server xatosi (${res.status})`;
    throw new Error(msg);
  }
  const payload = normalizeAiPayload(data);
  return { payload, verification: verifyAiGeometry(payload) };
}

export function verificationText(v: AiVerification | null): string {
  if (!v) return '3D natija hisoblanmadi';
  if (v.matches === null) return `Aniq hisob: A = ${fmt(v.area, 3)}`;
  return v.matches
    ? `Tekshirildi: A = ${fmt(v.area, 3)} — AI javobiga mos`
    : `AI javobi aniq hisobga mos emas (farq ${fmt(v.diffPct ?? 0, 1)}%)`;
}
