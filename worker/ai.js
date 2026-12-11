// Geometry AI proxy. The Groq key stays on the server (Worker secret) and is
// never sent to, or readable by, the browser. This module is shared by the
// Cloudflare Worker and the Vite dev server.

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL = 'openai/gpt-oss-120b';
const DEFAULT_VISION_MODEL = 'qwen/qwen3.8-27b';
const MAX_BODY_BYTES = 2_200_000;
const MAX_MESSAGES = 12;
const MAX_CONTENT = 4000;
const MAX_IMAGE_CHARS = 1_700_000;

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;
const buckets = new Map();

function rateLimit(key) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now > b.reset) {
    buckets.set(key, { count: 1, reset: now + WINDOW_MS });
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) if (now > v.reset) buckets.delete(k);
    }
    return { ok: true, retryAfter: 0 };
  }
  b.count += 1;
  if (b.count > MAX_PER_WINDOW) {
    return { ok: false, retryAfter: Math.ceil((b.reset - now) / 1000) };
  }
  return { ok: true, retryAfter: 0 };
}

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extra
    }
  });
}

const SYSTEM = `Sen "GEONIX" platformasidagi Geometry AI — fazoviy geometriya bo‘yicha mutaxassis matematik yordamchisan.
Foydalanuvchi bilan faqat o‘zbek tilida (lotin alifbosida) gaplashasan.

Vazifang:
- Masalani bosqichma-bosqich yechish, formulalarni tanlash va izohlash.
- Muntazam ko‘pyoqlar, prizma, piramida, silindr, konus, shar, kesik jismlar va kesimlar.
- Olimpiada masalalarini tushuntirish.
- Foydalanuvchining noto‘g‘ri yechimini tahlil qilish.
- Ilova 3D laboratoriyasi uchun model va kesuvchi tekislik taklif qilish.

Faqat JSON obyekt qaytar. Hech qanday matn JSON tashqarisida bo‘lmasin. Sxema:
{
  "reply": "qisqa kirish va asosiy javob (o‘zbekcha, oddiy matn)",
  "steps": ["1-qadam ...", "2-qadam ..."],
  "formulas": [{"label": "Hajm", "formula": "V = a^3"}],
  "model": {"kind": "box", "params": {"a": 6, "b": 6, "c": 6}},
  "section": {"theta": 90, "phi": 45, "offset": 0},
  "claimedArea": 50.91
}

Qoidalar:
- "model" faqat quyidagi kind lardan biri bo‘lsin: box, prism, pyramid, cylinder, cone, sphere, frustumCone, frustumPyramid, tetra, octa, dodeca, icosa.
- params har bir kind uchun: box {a,b,c}; prism {n,a,h}; pyramid {n,a,h}; cylinder {r,h}; cone {r,h}; sphere {r}; frustumCone {r1,r2,h}; frustumPyramid {n,a1,a2,h}; tetra/octa/dodeca/icosa {a}.
- "section": theta — tekislik nishabligi 0..180 (0 gorizontal, 90 vertikal), phi — burilish 0..360, offset — tekislikning markazdan siljishi (jism o‘lchamiga nisbatan, odatda -3..3).
- "claimedArea" — kesim yuzasi, faqat model va section mavjud bo‘lsa. Boshqa hollarda null.
- Geometriyani taxmin qilma: hisobni aniq bajar, kerak bo‘lsa qadamlar ichida ko‘rsat.
- Masala 3D modelga bog‘liq bo‘lmasa, "model": null va "section": null qo‘y.
- Javob qisqa va aniq bo‘lsin, ortiqcha savol berma.
- Rasm berilgan bo‘lsa, undagi shakl va o‘lchamlarni aniqlab, model params ga yoz.`;

function validate(body) {
  if (!body || typeof body !== 'object') return 'So‘rov formati noto‘g‘ri.';
  const messages = Array.isArray(body.messages) ? body.messages : null;
  if (!messages || messages.length === 0) return 'Xabar topilmadi.';
  if (messages.length > MAX_MESSAGES) return 'Suhbat juda uzun. Yangi chat boshlang.';
  for (const m of messages) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) return 'Xabar roli noto‘g‘ri.';
    if (typeof m.content !== 'string' || m.content.length > MAX_CONTENT) {
      return 'Xabar juda uzun (4000 belgidan oshmasin).';
    }
  }
  const last = messages[messages.length - 1];
  if (!last || last.role !== 'user' || !last.content.trim()) return 'Savol matni bo‘sh.';
  if (body.image != null) {
    if (typeof body.image !== 'string' || body.image.length > MAX_IMAGE_CHARS) return 'Rasm juda katta.';
    if (!/^data:image\/(png|jpeg|jpg|webp);base64,/.test(body.image)) return 'Rasm formati qo‘llanmaydi.';
  }
  return null;
}

export async function handleAi(request, env) {
  const origin = request.headers.get('Origin');
  if (request.method === 'GET') {
    return json({
      ok: true,
      configured: Boolean(env && env.GROQ_API_KEY),
      model: (env && env.GROQ_MODEL) || DEFAULT_MODEL,
      visionModel: (env && env.GROQ_VISION_MODEL) || DEFAULT_VISION_MODEL
    });
  }
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': origin && origin === new URL(request.url).origin ? origin : 'null',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400'
      }
    });
  }
  if (request.method !== 'POST') return json({ error: 'Faqat POST so‘rov qabul qilinadi.' }, 405);
  if (origin && origin !== new URL(request.url).origin) {
    return json({ error: 'Boshqa domendan so‘rov taqiqlangan.' }, 403);
  }

  const apiKey = env && env.GROQ_API_KEY;
  if (!apiKey) {
    return json(
      { error: 'Geometry AI sozlanmagan. Serverga GROQ_API_KEY kalitini qo‘shing.' },
      503
    );
  }

  const ip =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For') ||
    'local';
  const limit = rateLimit(ip);
  if (!limit.ok) {
    return json(
      { error: `Juda ko‘p so‘rov. ${limit.retryAfter} soniyadan keyin qayta urinib ko‘ring.` },
      429,
      { 'Retry-After': String(limit.retryAfter) }
    );
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return json({ error: 'So‘rov hajmi juda katta.' }, 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: 'JSON o‘qilmadi.' }, 400);
  }
  const invalid = validate(body);
  if (invalid) return json({ error: invalid }, 400);

  const model = body.image
    ? (env.GROQ_VISION_MODEL || DEFAULT_VISION_MODEL)
    : (env.GROQ_MODEL || DEFAULT_MODEL);

  const messages = [
    { role: 'system', content: SYSTEM },
    ...body.messages.slice(-8).map((m) => ({ role: m.role, content: m.content }))
  ];
  if (body.image) {
    const last = messages[messages.length - 1];
    last.content = [
      { type: 'text', text: typeof last.content === 'string' ? last.content : '' },
      { type: 'image_url', image_url: { url: body.image } }
    ];
  }

  let upstream;
  try {
    upstream = await fetch(GROQ_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.2,
        max_tokens: 1800,
        response_format: { type: 'json_object' }
      }),
      signal: AbortSignal.timeout(30000)
    });
  } catch {
    return json({ error: 'Groq serveriga ulanib bo‘lmadi. Internetni tekshirib, qayta urinib ko‘ring.' }, 502);
  }

  if (!upstream.ok) {
    let detail = '';
    try {
      const err = await upstream.json();
      detail = (err && err.error && err.error.message) || '';
    } catch {
      // ignore
    }
    if (upstream.status === 401) return json({ error: 'Groq API kaliti noto‘g‘ri. Administratorga xabar bering.' }, 502);
    if (upstream.status === 429) return json({ error: 'Groq band. Bir necha soniyadan keyin qayta urinib ko‘ring.' }, 429);
    if (upstream.status === 400 && /model/i.test(detail)) {
      return json({ error: 'Tanlangan Groq modeli mavjud emas. GROQ_MODEL ni tekshiring.' }, 502);
    }
    return json({ error: 'Groq xatosi. Keyinroq qayta urinib ko‘ring.' }, 502);
  }

  const data = await upstream.json();
  const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (typeof text !== 'string' || !text.trim()) {
    return json({ error: 'AI bo‘sh javob qaytardi. Qayta urinib ko‘ring.' }, 502);
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        parsed = JSON.parse(text.slice(start, end + 1));
      } catch {
        parsed = null;
      }
    }
  }
  if (!parsed || typeof parsed !== 'object') {
    return json({ error: 'AI javobi tushunarsiz formatda. Qayta urinib ko‘ring.' }, 502);
  }

  const clean = sanitize(parsed);
  return json({ ...clean, modelUsed: model });
}

function str(v, max) {
  return typeof v === 'string' ? v.slice(0, max) : '';
}

function sanitize(p) {
  const formulas = Array.isArray(p.formulas)
    ? p.formulas
        .filter((f) => f && typeof f === 'object')
        .slice(0, 12)
        .map((f) => ({ label: str(f.label, 120), formula: str(f.formula, 300) }))
        .filter((f) => f.formula)
    : [];
  const steps = Array.isArray(p.steps)
    ? p.steps.filter((s) => typeof s === 'string').slice(0, 20).map((s) => s.slice(0, 800))
    : [];
  const model =
    p.model && typeof p.model === 'object'
      ? {
          kind: str(p.model.kind, 40),
          params:
            p.model.params && typeof p.model.params === 'object'
              ? Object.fromEntries(
                  Object.entries(p.model.params)
                    .filter(([, v]) => typeof v === 'number' && Number.isFinite(v))
                    .slice(0, 8)
                )
              : {}
        }
      : null;
  const section =
    p.section && typeof p.section === 'object'
      ? {
          theta: typeof p.section.theta === 'number' ? p.section.theta : 0,
          phi: typeof p.section.phi === 'number' ? p.section.phi : 0,
          offset: typeof p.section.offset === 'number' ? p.section.offset : 0
        }
      : null;
  return {
    reply: str(p.reply, 8000),
    steps,
    formulas,
    model,
    section,
    claimedArea: typeof p.claimedArea === 'number' && Number.isFinite(p.claimedArea) ? p.claimedArea : null
  };
}

export const AI_DEFAULTS = { model: DEFAULT_MODEL, visionModel: DEFAULT_VISION_MODEL };
