import { handleAi } from './ai.js';
import { PROBLEM_SEED } from './problemsSeed.js';
import { LESSON_SEED } from './lessonsSeed.js';

const MIGRATIONS = `CREATE TABLE IF NOT EXISTS teachers (
  id TEXT PRIMARY KEY,
  login_id TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS classes (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL,
  name TEXT NOT NULL,
  year TEXT,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL,
  class_id TEXT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  year TEXT,
  join_token TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER,
  FOREIGN KEY (teacher_id) REFERENCES teachers(id) ON DELETE CASCADE,
  FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS student_activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  detail TEXT,
  score REAL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS admin_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_students_teacher ON students(teacher_id);
CREATE INDEX IF NOT EXISTS idx_students_class ON students(class_id);
CREATE INDEX IF NOT EXISTS idx_activity_student ON student_activity(student_id);
CREATE TABLE IF NOT EXISTS problems (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  statement TEXT NOT NULL,
  topic TEXT NOT NULL,
  level TEXT NOT NULL,
  answer REAL NOT NULL,
  solution TEXT NOT NULL,
  solid_kind TEXT,
  solid_params TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_problems_topic ON problems(topic);
CREATE INDEX IF NOT EXISTS idx_problems_level ON problems(level);
CREATE TABLE IF NOT EXISTS lessons (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  topic TEXT NOT NULL,
  level TEXT NOT NULL,
  steps TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS saved_models (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  name TEXT NOT NULL,
  state TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_saved_models_student ON saved_models(student_id);
CREATE INDEX IF NOT EXISTS idx_lessons_topic ON lessons(topic);
CREATE INDEX IF NOT EXISTS idx_lessons_level ON lessons(level);`;

let dbReady = false;
async function initDb(env) {
  if (dbReady) return;
  const stmts = MIGRATIONS.split(';').map((s) => s.trim()).filter(Boolean);
  for (const s of stmts) {
    await env.DB.prepare(s).run();
  }
  const cnt = await env.DB.prepare('SELECT COUNT(*) AS c FROM problems').first();
  if (!cnt || cnt.c === 0) {
    const now = Date.now();
    for (const p of PROBLEM_SEED) {
      await env.DB.prepare('INSERT INTO problems (id, title, statement, topic, level, answer, solution, solid_kind, solid_params, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
        .bind(p.id, p.title, p.statement, p.topic, p.level, p.answer, JSON.stringify(p.solution), p.solid ? p.solid.kind : null, p.solid ? JSON.stringify(p.solid.params) : null, now).run();
    }
  }
  const lcnt = await env.DB.prepare('SELECT COUNT(*) AS c FROM lessons').first();
  if (!lcnt || lcnt.c === 0) {
    const now = Date.now();
    for (const l of LESSON_SEED) {
      await env.DB.prepare('INSERT INTO lessons (id, title, topic, level, steps, created_at) VALUES (?,?,?,?,?,?)')
        .bind(l.id, l.title, l.topic, l.level, JSON.stringify(l.steps), now).run();
    }
  }
  dbReady = true;
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...extraHeaders }
  });
}

function getCookie(request, name) {
  const c = request.headers.get('Cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : null;
}

function b64(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)));
}
function b64url(buf) {
  return b64(buf).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}
function b64dec(s) {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function hmacSign(secret, message) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return b64url(sig);
}

async function makeSessionCookie(env, payload) {
  const exp = payload.exp || Date.now() + 7 * 24 * 3600 * 1000;
  const data = { ...payload, exp };
  const body = b64url(new TextEncoder().encode(JSON.stringify(data)));
  const sig = await hmacSign(env.SESSION_SECRET, body);
  const value = body + '.' + sig;
  const secure = 'Secure; ';
  return `session=${value}; Path=/; HttpOnly; ${secure}SameSite=Lax; Max-Age=${Math.floor((exp - Date.now()) / 1000)}`;
}

async function getSession(request, env) {
  const raw = getCookie(request, 'session');
  if (!raw) return null;
  const parts = raw.split('.');
  if (parts.length !== 2) return null;
  const sig = await hmacSign(env.SESSION_SECRET, parts[0]);
  if (sig !== parts[1]) return null;
  try {
    const bytes = b64dec(parts[0]);
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, keyMaterial, 256);
  return `pbkdf2$100000$${b64(salt)}$${b64(bits)}`;
}

async function verifyPassword(password, stored) {
  const parts = (stored || '').split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iters = parseInt(parts[1], 10);
  const salt = b64dec(parts[2]);
  const expected = parts[3];
  const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: iters, hash: 'SHA-256' }, keyMaterial, 256);
  return b64(bits) === expected;
}

async function checkRateLimit(env, ip) {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  await env.DB.prepare('DELETE FROM login_attempts WHERE created_at < ?').bind(now - windowMs).run();
  const row = await env.DB.prepare('SELECT COUNT(*) AS c FROM login_attempts WHERE ip = ? AND created_at > ?').bind(ip, now - windowMs).first();
  if (row && row.c >= 5) return false;
  await env.DB.prepare('INSERT INTO login_attempts (ip, created_at) VALUES (?, ?)').bind(ip, now).run();
  return true;
}

function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || request.headers.get('x-forwarded-for') || 'unknown';
}

async function readJson(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function newId() {
  return crypto.randomUUID();
}

function newToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function handleApi(request, env, url) {
  const method = request.method;
  const path = url.pathname;
  const clearCookie = 'session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';

  // Admin setup
  if (path === '/api/admin/setup' && method === 'POST') {
    const body = await readJson(request);
    if (!body || !body.token || !body.password) return json({ error: 'Ma\'lumot to\'liq emas' }, 400);
    if (!env.ADMIN_SETUP_TOKEN || body.token !== env.ADMIN_SETUP_TOKEN) return json({ error: 'Token noto\'g\'ri' }, 403);
    const existing = await env.DB.prepare("SELECT value FROM admin_settings WHERE key = 'admin_password_hash'").first();
    if (existing) return json({ error: 'Admin allaqachon sozlangan' }, 400);
    if (String(body.password).length < 6) return json({ error: 'Parol kamida 6 belgi' }, 400);
    const hash = await hashPassword(body.password);
    await env.DB.prepare("INSERT INTO admin_settings (key, value) VALUES ('admin_password_hash', ?)").bind(hash).run();
    return json({ ok: true });
  }

  // Admin login
  if (path === '/api/admin/login' && method === 'POST') {
    const ip = clientIp(request);
    if (!(await checkRateLimit(env, ip))) return json({ error: 'Juda ko\'p urinish. 15 daqiqadan keyin qayta urinib ko\'ring.' }, 429);
    const body = await readJson(request);
    const adminId = env.ADMIN_ID || 'admin';
    if (!body || body.login_id !== adminId) return json({ error: 'ID yoki parol noto\'g\'ri' }, 401);
    let hash = env.ADMIN_PASSWORD_HASH || null;
    const row = await env.DB.prepare("SELECT value FROM admin_settings WHERE key = 'admin_password_hash'").first();
    if (row) hash = row.value;
    if (!hash) return json({ error: 'Admin sozlanmagan' }, 401);
    if (!(await verifyPassword(body.password, hash))) return json({ error: 'ID yoki parol noto\'g\'ri' }, 401);
    const cookie = await makeSessionCookie(env, { role: 'admin', userId: adminId });
    return json({ ok: true, id: adminId }, 200, { 'Set-Cookie': cookie });
  }

  // Admin logout
  if (path === '/api/admin/logout' && method === 'POST') {
    return json({ ok: true }, 200, { 'Set-Cookie': clearCookie });
  }

  // Admin me
  if (path === '/api/admin/me' && method === 'GET') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'admin') return json({ error: 'Ruxsat yo\'q' }, 401);
    return json({ id: sess.userId });
  }

  // Admin stats
  if (path === '/api/admin/stats' && method === 'GET') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'admin') return json({ error: 'Ruxsat yo\'q' }, 401);
    const teachers = await env.DB.prepare('SELECT COUNT(*) AS c FROM teachers').first();
    const classes = await env.DB.prepare('SELECT COUNT(*) AS c FROM classes').first();
    const students = await env.DB.prepare('SELECT COUNT(*) AS c FROM students').first();
    const activity = await env.DB.prepare('SELECT COUNT(*) AS c FROM student_activity').first();
    const activeToday = await env.DB.prepare('SELECT COUNT(*) AS c FROM students WHERE last_seen_at >= ?').bind(Date.now() - 86400000).first();
    const activeWeek = await env.DB.prepare('SELECT COUNT(*) AS c FROM students WHERE last_seen_at >= ?').bind(Date.now() - 7 * 86400000).first();
    const kindRows = await env.DB.prepare('SELECT kind, COUNT(*) AS c FROM student_activity GROUP BY kind').all();
    const byKind = { lesson_done: 0, problem_solved: 0, game_score: 0, model_saved: 0, ai_asked: 0 };
    for (const r of (kindRows.results || [])) byKind[r.kind] = (byKind[r.kind] || 0) + (r.c || 0);
    const since = Date.now() - 13 * 86400000;
    const dayRows = await env.DB.prepare("SELECT date(created_at/1000,'unixepoch') AS d, COUNT(*) AS c FROM student_activity WHERE created_at >= ? GROUP BY d").bind(since).all();
    const dayMap = new Map((dayRows.results || []).map((r) => [r.d, r.c]));
    const byDay = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      byDay.push({ date: key.slice(5), count: dayMap.get(key) || 0 });
    }
    return json({
      teachers: teachers.c,
      classes: classes.c,
      students: students.c,
      activity: activity.c,
      activeToday: activeToday.c,
      activeWeek: activeWeek.c,
      byKind,
      byDay
    });
  }

  // Admin teachers list
  if (path === '/api/admin/teachers' && method === 'GET') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'admin') return json({ error: 'Ruxsat yo\'q' }, 401);
    const res = await env.DB.prepare(`SELECT t.id, t.login_id, t.name, t.active, t.created_at,
      (SELECT COUNT(*) FROM classes c WHERE c.teacher_id = t.id) AS class_count,
      (SELECT COUNT(*) FROM students s WHERE s.teacher_id = t.id) AS student_count,
      (SELECT COUNT(*) FROM student_activity a JOIN students s ON s.id = a.student_id WHERE s.teacher_id = t.id) AS activity_count,
      (SELECT MAX(a.created_at) FROM student_activity a JOIN students s ON s.id = a.student_id WHERE s.teacher_id = t.id) AS last_activity_at
      FROM teachers t ORDER BY t.created_at DESC`).all();
    return json({ teachers: res.results || [] });
  }

  // Create teacher
  if (path === '/api/admin/teachers' && method === 'POST') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'admin') return json({ error: 'Ruxsat yo\'q' }, 401);
    const body = await readJson(request);
    if (!body || !body.login_id || !body.name || !body.password) return json({ error: 'Ma\'lumot to\'liq emas' }, 400);
    if (String(body.password).length < 6) return json({ error: 'Parol kamida 6 belgi' }, 400);
    const existing = await env.DB.prepare('SELECT id FROM teachers WHERE login_id = ?').bind(body.login_id).first();
    if (existing) return json({ error: 'Bu ID allaqachon mavjud' }, 409);
    const id = newId();
    const hash = await hashPassword(body.password);
    await env.DB.prepare('INSERT INTO teachers (id, login_id, password_hash, name, active, created_at) VALUES (?,?,?,?,1,?)').bind(id, body.login_id, hash, body.name, Date.now()).run();
    return json({ id, login_id: body.login_id, name: body.name });
  }

  // Teacher detail / update / delete
  const teacherMatch = path.match(/^\/api\/admin\/teachers\/([^/]+)$/);
  if (teacherMatch) {
    const tid = decodeURIComponent(teacherMatch[1]);
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'admin') return json({ error: 'Ruxsat yo\'q' }, 401);
    if (method === 'GET') {
      const t = await env.DB.prepare('SELECT id, login_id, name, active, created_at FROM teachers WHERE id = ?').bind(tid).first();
      if (!t) return json({ error: 'Topilmadi' }, 404);
      const classes = await env.DB.prepare('SELECT id, name, year, created_at FROM classes WHERE teacher_id = ?').bind(tid).all();
      const students = await env.DB.prepare(`SELECT s.id, s.first_name, s.last_name, s.year, s.class_id, s.join_token, s.created_at, s.last_seen_at,
        c.name AS class_name,
        (SELECT COUNT(*) FROM student_activity a WHERE a.student_id = s.id) AS activity_count,
        (SELECT COALESCE(SUM(a.score),0) FROM student_activity a WHERE a.student_id = s.id) AS score_total,
        (SELECT MAX(a.created_at) FROM student_activity a WHERE a.student_id = s.id) AS last_activity_at
        FROM students s LEFT JOIN classes c ON c.id = s.class_id WHERE s.teacher_id = ?`).bind(tid).all();
      return json({ teacher: t, classes: classes.results || [], students: students.results || [] });
    }
    if (method === 'PATCH') {
      const body = await readJson(request);
      if (typeof body?.active === 'boolean') {
        await env.DB.prepare('UPDATE teachers SET active = ? WHERE id = ?').bind(body.active ? 1 : 0, tid).run();
      }
      if (body?.name) {
        await env.DB.prepare('UPDATE teachers SET name = ? WHERE id = ?').bind(body.name, tid).run();
      }
      return json({ ok: true });
    }
    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM teachers WHERE id = ?').bind(tid).run();
      return json({ ok: true });
    }
  }

  // Reset teacher password
  const resetMatch = path.match(/^\/api\/admin\/teachers\/([^/]+)\/reset-password$/);
  if (resetMatch && method === 'POST') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'admin') return json({ error: 'Ruxsat yo\'q' }, 401);
    const tid = decodeURIComponent(resetMatch[1]);
    const body = await readJson(request);
    if (!body?.password || String(body.password).length < 6) return json({ error: 'Parol kamida 6 belgi' }, 400);
    const hash = await hashPassword(body.password);
    await env.DB.prepare('UPDATE teachers SET password_hash = ? WHERE id = ?').bind(hash, tid).run();
    return json({ ok: true });
  }

  // Admin students list
  if (path === '/api/admin/students' && method === 'GET') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'admin') return json({ error: 'Ruxsat yo\'q' }, 401);
    const teacherId = url.searchParams.get('teacher_id');
    let q = `SELECT s.id, s.first_name, s.last_name, s.year, s.class_id, s.teacher_id, s.created_at, s.last_seen_at,
      t.name AS teacher_name, c.name AS class_name,
      (SELECT COUNT(*) FROM student_activity a WHERE a.student_id = s.id) AS activity_count,
      (SELECT COALESCE(SUM(a.score),0) FROM student_activity a WHERE a.student_id = s.id) AS score_total,
      (SELECT MAX(a.created_at) FROM student_activity a WHERE a.student_id = s.id) AS last_activity_at
      FROM students s LEFT JOIN teachers t ON t.id = s.teacher_id LEFT JOIN classes c ON c.id = s.class_id`;
    const binds = [];
    if (teacherId) { q += ' WHERE s.teacher_id = ?'; binds.push(teacherId); }
    q += ' ORDER BY s.created_at DESC';
    const stmt = env.DB.prepare(q);
    const res = binds.length ? await stmt.bind(...binds).all() : await stmt.all();
    return json({ students: res.results || [] });
  }

  // Admin student activity
  const adminActMatch = path.match(/^\/api\/admin\/students\/([^/]+)\/activity$/);
  if (adminActMatch && method === 'GET') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'admin') return json({ error: 'Ruxsat yo\'q' }, 401);
    const sid = decodeURIComponent(adminActMatch[1]);
    const res = await env.DB.prepare('SELECT id, kind, detail, score, created_at FROM student_activity WHERE student_id = ? ORDER BY created_at DESC LIMIT 200').bind(sid).all();
    return json({ activity: res.results || [] });
  }

  // Admin top students by score
  if (path === '/api/admin/top-students' && method === 'GET') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'admin') return json({ error: 'Ruxsat yo\'q' }, 401);
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '10', 10) || 10, 50);
    const res = await env.DB.prepare(`SELECT s.id, s.first_name, s.last_name, s.year, s.teacher_id,
      t.name AS teacher_name,
      (SELECT COUNT(*) FROM student_activity a WHERE a.student_id = s.id) AS activity_count,
      (SELECT COALESCE(SUM(a.score),0) FROM student_activity a WHERE a.student_id = s.id) AS score_total,
      (SELECT MAX(a.created_at) FROM student_activity a WHERE a.student_id = s.id) AS last_activity_at
      FROM students s LEFT JOIN teachers t ON t.id = s.teacher_id
      ORDER BY score_total DESC, activity_count DESC LIMIT ?`).bind(limit).all();
    return json({ students: res.results || [] });
  }

  // Teacher login
  if (path === '/api/teacher/login' && method === 'POST') {
    const ip = clientIp(request);
    if (!(await checkRateLimit(env, ip))) return json({ error: 'Juda ko\'p urinish. 15 daqiqadan keyin qayta urinib ko\'ring.' }, 429);
    const body = await readJson(request);
    if (!body || !body.login_id || !body.password) return json({ error: 'Ma\'lumot to\'liq emas' }, 400);
    const t = await env.DB.prepare('SELECT id, password_hash, name, active FROM teachers WHERE login_id = ?').bind(body.login_id).first();
    if (!t) return json({ error: 'ID yoki parol noto\'g\'ri' }, 401);
    if (!t.active) return json({ error: 'Hisob o\'chirilgan' }, 403);
    if (!(await verifyPassword(body.password, t.password_hash))) return json({ error: 'ID yoki parol noto\'g\'ri' }, 401);
    const cookie = await makeSessionCookie(env, { role: 'teacher', userId: t.id });
    return json({ ok: true, id: t.id, name: t.name }, 200, { 'Set-Cookie': cookie });
  }

  // Teacher logout
  if (path === '/api/teacher/logout' && method === 'POST') {
    return json({ ok: true }, 200, { 'Set-Cookie': clearCookie });
  }

  // Teacher me
  if (path === '/api/teacher/me' && method === 'GET') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'teacher') return json({ error: 'Ruxsat yo\'q' }, 401);
    const t = await env.DB.prepare('SELECT id, login_id, name, active FROM teachers WHERE id = ?').bind(sess.userId).first();
    if (!t || !t.active) return json({ error: 'Ruxsat yo\'q' }, 401);
    return json({ id: t.id, login_id: t.login_id, name: t.name });
  }

  // Teacher classes
  if (path === '/api/teacher/classes' && method === 'GET') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'teacher') return json({ error: 'Ruxsat yo\'q' }, 401);
    const res = await env.DB.prepare('SELECT id, name, year, created_at FROM classes WHERE teacher_id = ? ORDER BY created_at DESC').bind(sess.userId).all();
    return json({ classes: res.results || [] });
  }
  if (path === '/api/teacher/classes' && method === 'POST') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'teacher') return json({ error: 'Ruxsat yo\'q' }, 401);
    const body = await readJson(request);
    if (!body || !body.name) return json({ error: 'Sinf nomi kerak' }, 400);
    const id = newId();
    await env.DB.prepare('INSERT INTO classes (id, teacher_id, name, year, created_at) VALUES (?,?,?,?,?)').bind(id, sess.userId, body.name, body.year || null, Date.now()).run();
    return json({ id, name: body.name, year: body.year || null });
  }

  const classDelMatch = path.match(/^\/api\/teacher\/classes\/([^/]+)$/);
  if (classDelMatch && method === 'DELETE') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'teacher') return json({ error: 'Ruxsat yo\'q' }, 401);
    const cid = decodeURIComponent(classDelMatch[1]);
    await env.DB.prepare('DELETE FROM classes WHERE id = ? AND teacher_id = ?').bind(cid, sess.userId).run();
    return json({ ok: true });
  }

  // Teacher students
  if (path === '/api/teacher/students' && method === 'GET') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'teacher') return json({ error: 'Ruxsat yo\'q' }, 401);
    const classId = url.searchParams.get('class_id');
    let q = `SELECT s.id, s.first_name, s.last_name, s.year, s.class_id, s.join_token, s.created_at, s.last_seen_at,
      c.name AS class_name,
      (SELECT COUNT(*) FROM student_activity a WHERE a.student_id = s.id) AS activity_count,
      (SELECT COUNT(*) FROM student_activity a WHERE a.student_id = s.id AND a.kind = 'lesson_done') AS lessons,
      (SELECT COUNT(*) FROM student_activity a WHERE a.student_id = s.id AND a.kind = 'problem_solved') AS problems,
      (SELECT COUNT(*) FROM student_activity a WHERE a.student_id = s.id AND a.kind = 'model_saved') AS models,
      (SELECT COUNT(*) FROM student_activity a WHERE a.student_id = s.id AND a.kind = 'ai_asked') AS ai,
      (SELECT COUNT(*) FROM student_activity a WHERE a.student_id = s.id AND a.kind = 'game_score') AS game_count,
      (SELECT COALESCE(SUM(a.score),0) FROM student_activity a WHERE a.student_id = s.id AND a.kind = 'game_score') AS game_score,
      (SELECT COALESCE(SUM(a.score),0) FROM student_activity a WHERE a.student_id = s.id) AS score_total,
      (SELECT MAX(a.created_at) FROM student_activity a WHERE a.student_id = s.id) AS last_activity_at
      FROM students s LEFT JOIN classes c ON c.id = s.class_id WHERE s.teacher_id = ?`;
    const binds = [sess.userId];
    if (classId) { q += ' AND s.class_id = ?'; binds.push(classId); }
    q += ' ORDER BY s.created_at DESC';
    const res = await env.DB.prepare(q).bind(...binds).all();
    return json({ students: res.results || [] });
  }
  if (path === '/api/teacher/students' && method === 'POST') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'teacher') return json({ error: 'Ruxsat yo\'q' }, 401);
    const body = await readJson(request);
    if (!body || !body.first_name || !body.last_name) return json({ error: 'Ism va familiya kerak' }, 400);
    const id = newId();
    const token = newToken();
    await env.DB.prepare('INSERT INTO students (id, teacher_id, class_id, first_name, last_name, year, join_token, created_at) VALUES (?,?,?,?,?,?,?,?)').bind(id, sess.userId, body.class_id || null, body.first_name, body.last_name, body.year || null, token, Date.now()).run();
    return json({ id, first_name: body.first_name, last_name: body.last_name, year: body.year || null, class_id: body.class_id || null, join_token: token });
  }

  const teacherStudentMatch = path.match(/^\/api\/teacher\/students\/([^/]+)$/);
  if (teacherStudentMatch && method === 'GET') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'teacher') return json({ error: 'Ruxsat yo\'q' }, 401);
    const sid = decodeURIComponent(teacherStudentMatch[1]);
    const s = await env.DB.prepare('SELECT id, first_name, last_name, year, class_id, join_token, created_at, last_seen_at FROM students WHERE id = ? AND teacher_id = ?').bind(sid, sess.userId).first();
    if (!s) return json({ error: 'Topilmadi' }, 404);
    return json({ student: s });
  }

  const teacherActMatch = path.match(/^\/api\/teacher\/students\/([^/]+)\/activity$/);
  if (teacherActMatch && method === 'GET') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'teacher') return json({ error: 'Ruxsat yo\'q' }, 401);
    const sid = decodeURIComponent(teacherActMatch[1]);
    const own = await env.DB.prepare('SELECT id FROM students WHERE id = ? AND teacher_id = ?').bind(sid, sess.userId).first();
    if (!own) return json({ error: 'Ruxsat yo\'q' }, 403);
    const res = await env.DB.prepare('SELECT id, kind, detail, score, created_at FROM student_activity WHERE student_id = ? ORDER BY created_at DESC LIMIT 200').bind(sid).all();
    return json({ activity: res.results || [] });
  }

  // Teacher summary (classes, students aggregates, activity by day)
  if (path === '/api/teacher/summary' && method === 'GET') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'teacher') return json({ error: 'Ruxsat yo\'q' }, 401);
    const classes = await env.DB.prepare('SELECT id, name, year, created_at FROM classes WHERE teacher_id = ? ORDER BY created_at DESC').bind(sess.userId).all();
    const students = await env.DB.prepare(`SELECT s.id, s.first_name, s.last_name, s.year, s.class_id, s.join_token, s.last_seen_at,
      c.name AS class_name,
      (SELECT COUNT(*) FROM student_activity a WHERE a.student_id = s.id) AS activity_count,
      (SELECT COUNT(*) FROM student_activity a WHERE a.student_id = s.id AND a.kind = 'lesson_done') AS lessons,
      (SELECT COUNT(*) FROM student_activity a WHERE a.student_id = s.id AND a.kind = 'problem_solved') AS problems,
      (SELECT COUNT(*) FROM student_activity a WHERE a.student_id = s.id AND a.kind = 'model_saved') AS models,
      (SELECT COUNT(*) FROM student_activity a WHERE a.student_id = s.id AND a.kind = 'ai_asked') AS ai,
      (SELECT COALESCE(SUM(a.score),0) FROM student_activity a WHERE a.student_id = s.id AND a.kind = 'game_score') AS game_score,
      (SELECT COALESCE(SUM(a.score),0) FROM student_activity a WHERE a.student_id = s.id) AS score_total,
      (SELECT MAX(a.created_at) FROM student_activity a WHERE a.student_id = s.id) AS last_activity_at
      FROM students s LEFT JOIN classes c ON c.id = s.class_id WHERE s.teacher_id = ? ORDER BY s.created_at DESC`).bind(sess.userId).all();
    const since = Date.now() - 13 * 86400000;
    const dayRows = await env.DB.prepare("SELECT date(a.created_at/1000,'unixepoch') AS d, COUNT(*) AS c FROM student_activity a JOIN students s ON s.id = a.student_id WHERE s.teacher_id = ? AND a.created_at >= ? GROUP BY d").bind(sess.userId, since).all();
    const dayMap = new Map((dayRows.results || []).map((r) => [r.d, r.c]));
    const byDay = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      byDay.push({ date: key.slice(5), count: dayMap.get(key) || 0 });
    }
    return json({ classes: classes.results || [], students: students.results || [], byDay });
  }

  // Student enter
  if (path === '/api/student/enter' && method === 'POST') {
    const body = await readJson(request);
    const token = body?.token || url.searchParams.get('token');
    if (!token) return json({ error: 'Token kerak' }, 400);
    const s = await env.DB.prepare('SELECT id, first_name, last_name, year, teacher_id FROM students WHERE join_token = ?').bind(token).first();
    if (!s) return json({ error: 'Havola noto\'g\'ri yoki eskirgan' }, 404);
    await env.DB.prepare('UPDATE students SET last_seen_at = ? WHERE id = ?').bind(Date.now(), s.id).run();
    const cookie = await makeSessionCookie(env, { role: 'student', studentId: s.id });
    const teacher = await env.DB.prepare('SELECT name FROM teachers WHERE id = ?').bind(s.teacher_id).first();
    return json({ ok: true, student: { id: s.id, first_name: s.first_name, last_name: s.last_name, year: s.year }, teacher_name: teacher?.name || null }, 200, { 'Set-Cookie': cookie });
  }

  // Student me
  if (path === '/api/student/me' && method === 'GET') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'student') return json({ error: 'Ruxsat yo\'q' }, 401);
    const s = await env.DB.prepare('SELECT id, first_name, last_name, year, teacher_id FROM students WHERE id = ?').bind(sess.studentId).first();
    if (!s) return json({ error: 'Topilmadi' }, 404);
    const teacher = await env.DB.prepare('SELECT name FROM teachers WHERE id = ?').bind(s.teacher_id).first();
    return json({ student: { id: s.id, first_name: s.first_name, last_name: s.last_name, year: s.year }, teacher_name: teacher?.name || null });
  }

  // Student activity record
  if (path === '/api/student/activity' && method === 'POST') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'student') return json({ error: 'Ruxsat yo\'q' }, 401);
    const body = await readJson(request);
    if (!body || !body.kind) return json({ error: 'kind kerak' }, 400);
    await env.DB.prepare('INSERT INTO student_activity (student_id, kind, detail, score, created_at) VALUES (?,?,?,?,?)').bind(sess.studentId, body.kind, body.detail || null, typeof body.score === 'number' ? body.score : null, Date.now()).run();
    await env.DB.prepare('UPDATE students SET last_seen_at = ? WHERE id = ?').bind(Date.now(), sess.studentId).run();
    return json({ ok: true });
  }

  // Student leave
  if (path === '/api/student/leave' && method === 'POST') {
    return json({ ok: true }, 200, { 'Set-Cookie': clearCookie });
  }

  if (path === '/api/problems' && method === 'GET') {
    const topic = url.searchParams.get('topic');
    const level = url.searchParams.get('level');
    const q = url.searchParams.get('q');
    let sql = 'SELECT id, title, topic, level FROM problems';
    const binds = [];
    const where = [];
    if (topic && topic !== 'all') { where.push('topic = ?'); binds.push(topic); }
    if (level && level !== 'all') { where.push('level = ?'); binds.push(level); }
    if (q) { where.push('(title LIKE ? OR statement LIKE ?)'); binds.push('%' + q + '%', '%' + q + '%'); }
    if (where.length) sql += ' WHERE ' + where.join(' AND ');
    sql += ' ORDER BY created_at ASC, id ASC';
    const stmt = env.DB.prepare(sql);
    const res = binds.length ? await stmt.bind(...binds).all() : await stmt.all();
    return json({ problems: res.results || [] });
  }

  const problemMatch = path.match(/^\/api\/problems\/([^/]+)$/);
  if (problemMatch && method === 'GET') {
    const pid = decodeURIComponent(problemMatch[1]);
    const row = await env.DB.prepare('SELECT id, title, statement, topic, level, answer, solution, solid_kind, solid_params FROM problems WHERE id = ?').bind(pid).first();
    if (!row) return json({ error: 'Topilmadi' }, 404);
    let solution = [];
    try { solution = JSON.parse(row.solution); } catch { solution = []; }
    let solid = null;
    if (row.solid_kind) solid = { kind: row.solid_kind, params: row.solid_params ? JSON.parse(row.solid_params) : {} };
    return json({ problem: { id: row.id, title: row.title, statement: row.statement, topic: row.topic, level: row.level, solution, solid } });
  }

  const problemCheckMatch = path.match(/^\/api\/problems\/([^/]+)\/check$/);
  if (problemCheckMatch && method === 'POST') {
    const pid = decodeURIComponent(problemCheckMatch[1]);
    const row = await env.DB.prepare('SELECT answer FROM problems WHERE id = ?').bind(pid).first();
    if (!row) return json({ error: 'Topilmadi' }, 404);
    const body = await readJson(request);
    const user = Number(body?.answer);
    if (!Number.isFinite(user)) return json({ correct: false, correctAnswer: row.answer });
    const correct = Math.abs(user - row.answer) <= Math.max(0.02, Math.abs(row.answer) * 0.01);
    return json({ correct, correctAnswer: row.answer });
  }

  if (path === '/api/admin/seed-problems' && method === 'POST') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'admin') return json({ error: 'Ruxsat yo\'q' }, 401);
    await env.DB.prepare('DELETE FROM problems').run();
    const now = Date.now();
    for (const p of PROBLEM_SEED) {
      await env.DB.prepare('INSERT INTO problems (id, title, statement, topic, level, answer, solution, solid_kind, solid_params, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
        .bind(p.id, p.title, p.statement, p.topic, p.level, p.answer, JSON.stringify(p.solution), p.solid ? p.solid.kind : null, p.solid ? JSON.stringify(p.solid.params) : null, now).run();
    }
    return json({ ok: true, count: PROBLEM_SEED.length });
  }

  if (path === '/api/lessons' && method === 'GET') {
    const topic = url.searchParams.get('topic');
    const level = url.searchParams.get('level');
    const q = url.searchParams.get('q');
    let sql = 'SELECT id, title, topic, level FROM lessons';
    const binds = [];
    const where = [];
    if (topic && topic !== 'all') { where.push('topic = ?'); binds.push(topic); }
    if (level && level !== 'all') { where.push('level = ?'); binds.push(level); }
    if (q) { where.push('(title LIKE ?)'); binds.push('%' + q + '%'); }
    if (where.length) sql += ' WHERE ' + where.join(' AND ');
    sql += ' ORDER BY created_at ASC, id ASC';
    const stmt = env.DB.prepare(sql);
    const res = binds.length ? await stmt.bind(...binds).all() : await stmt.all();
    return json({ lessons: res.results || [] });
  }

  const lessonMatch = path.match(/^\/api\/lessons\/([^/]+)$/);
  if (lessonMatch && method === 'GET') {
    const lid = decodeURIComponent(lessonMatch[1]);
    const row = await env.DB.prepare('SELECT id, title, topic, level, steps FROM lessons WHERE id = ?').bind(lid).first();
    if (!row) return json({ error: 'Topilmadi' }, 404);
    let steps = [];
    try { steps = JSON.parse(row.steps); } catch { steps = []; }
    return json({ lesson: { id: row.id, title: row.title, topic: row.topic, level: row.level, steps } });
  }

  if (path === '/api/admin/seed-lessons' && method === 'POST') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'admin') return json({ error: 'Ruxsat yo\'q' }, 401);
    await env.DB.prepare('DELETE FROM lessons').run();
    const now = Date.now();
    for (const l of LESSON_SEED) {
      await env.DB.prepare('INSERT INTO lessons (id, title, topic, level, steps, created_at) VALUES (?,?,?,?,?,?)')
        .bind(l.id, l.title, l.topic, l.level, JSON.stringify(l.steps), now).run();
    }
    return json({ ok: true, count: LESSON_SEED.length });
  }

  // Student saved models list
  if (path === '/api/student/models' && method === 'GET') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'student') return json({ error: 'Ruxsat yo\'q' }, 401);
    const res = await env.DB.prepare('SELECT id, name, created_at, updated_at FROM saved_models WHERE student_id = ? ORDER BY updated_at DESC').bind(sess.studentId).all();
    return json({ models: res.results || [] });
  }
  if (path === '/api/student/models' && method === 'POST') {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'student') return json({ error: 'Ruxsat yo\'q' }, 401);
    const body = await readJson(request);
    if (!body || !body.name || !body.state) return json({ error: 'Ma\'lumot to\'liq emas' }, 400);
    const id = newId();
    const now = Date.now();
    await env.DB.prepare('INSERT INTO saved_models (id, student_id, name, state, created_at, updated_at) VALUES (?,?,?,?,?,?)').bind(id, sess.studentId, body.name, JSON.stringify(body.state), now, now).run();
    await env.DB.prepare('INSERT INTO student_activity (student_id, kind, detail, score, created_at) VALUES (?,?,?,?,?)').bind(sess.studentId, 'model_saved', body.name, null, now).run();
    return json({ id, name: body.name, created_at: now, updated_at: now });
  }
  const savedModelMatch = path.match(/^\/api\/student\/models\/([^/]+)$/);
  if (savedModelMatch) {
    const sess = await getSession(request, env);
    if (!sess || sess.role !== 'student') return json({ error: 'Ruxsat yo\'q' }, 401);
    const mid = decodeURIComponent(savedModelMatch[1]);
    if (method === 'GET') {
      const row = await env.DB.prepare('SELECT id, name, state, created_at, updated_at FROM saved_models WHERE id = ? AND student_id = ?').bind(mid, sess.studentId).first();
      if (!row) return json({ error: 'Topilmadi' }, 404);
      let state = null;
      try { state = JSON.parse(row.state); } catch { state = null; }
      return json({ model: { id: row.id, name: row.name, state, created_at: row.created_at, updated_at: row.updated_at } });
    }
    if (method === 'PATCH') {
      const body = await readJson(request);
      const row = await env.DB.prepare('SELECT id FROM saved_models WHERE id = ? AND student_id = ?').bind(mid, sess.studentId).first();
      if (!row) return json({ error: 'Topilmadi' }, 404);
      if (body?.name) await env.DB.prepare('UPDATE saved_models SET name = ?, updated_at = ? WHERE id = ?').bind(body.name, Date.now(), mid).run();
      if (body?.state) await env.DB.prepare('UPDATE saved_models SET state = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(body.state), Date.now(), mid).run();
      return json({ ok: true });
    }
    if (method === 'DELETE') {
      await env.DB.prepare('DELETE FROM saved_models WHERE id = ? AND student_id = ?').bind(mid, sess.studentId).run();
      return json({ ok: true });
    }
  }

  return json({ error: 'Topilmadi' }, 404);
}

const SITE_URL = 'https://geonix.freebuff.site';
const ROBOTS_TXT = `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`;
const SITEMAP_XML = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE_URL}/</loc></url>\n  <url><loc>${SITE_URL}/exotic</loc></url>\n  <url><loc>${SITE_URL}/problems</loc></url>\n  <url><loc>${SITE_URL}/lessons</loc></url>\n  <url><loc>${SITE_URL}/games</loc></url>\n  <url><loc>${SITE_URL}/lab</loc></url>\n  <url><loc>${SITE_URL}/admin</loc></url>\n  <url><loc>${SITE_URL}/teacher</loc></url>\n</urlset>\n`;

function isAppRoute(pathname) {
  const p = pathname.replace(/\/+$/, '') || '/';
  if (p === '/' || p === '/exotic' || p === '/problems' || p === '/lessons' || p === '/games' || p === '/lab' || p === '/admin' || p === '/teacher') return true;
  if (p.startsWith('/s/')) return true;
  return false;
}

const NOT_FOUND_HTML = `<!doctype html><html lang="uz"><head><meta charset="utf-8"><title>404 — GEONIX</title></head><body style="font-family:sans-serif;background:#05070d;color:#e2e8f0;display:flex;align-items:center;justify-content:center;height:100vh;margin:0"><div style="text-align:center"><h1>404</h1><p>Sahifa topilmadi.</p><p><a href="/" style="color:#22d3ee">Bosh sahifaga</a></p></div></body></html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/robots.txt') {
      return new Response(ROBOTS_TXT, { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
    if (url.pathname === '/sitemap.xml') {
      return new Response(SITEMAP_XML, { status: 200, headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
    }
    if (url.pathname === '/api/ai') {
      return handleAi(request, env);
    }
    if (url.pathname.startsWith('/api/')) {
      await initDb(env);
      return handleApi(request, env, url);
    }
    if (isAppRoute(url.pathname)) {
      const indexReq = new Request(new URL('/index.html', request.url), { method: 'GET' });
      const res = await env.ASSETS.fetch(indexReq);
      return new Response(res.body, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
    const res = await env.ASSETS.fetch(request);
    if (res.status === 404) {
      return new Response(NOT_FOUND_HTML, { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
    return res;
  }
};
