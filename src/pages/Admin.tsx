import { useEffect, useState } from 'react';
import { Glass, PanelTitle, Btn, Stat } from '../components/ui';

type Teacher = { id: string; login_id: string; name: string; active: number; created_at: number; class_count: number; student_count: number };
type Class = { id: string; name: string; year: string; created_at: number };
type Student = { id: string; first_name: string; last_name: string; year: string; class_id: string; created_at: number; last_seen_at: number };
type Activity = { id: number; kind: string; detail: string; score: number; created_at: number };

async function api(path: string, opts: RequestInit = {}) {
  const res = await fetch(path, { credentials: 'include', ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

export default function Admin() {
  const [me, setMe] = useState<string | null>(null);
  const [mode, setMode] = useState<'login' | 'setup'>('login');
  const [loginId, setLoginId] = useState('admin');
  const [password, setPassword] = useState('');
  const [setupToken, setSetupToken] = useState('');
  const [setupPass, setSetupPass] = useState('');
  const [error, setError] = useState('');
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<string | null>(null);
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [activityFor, setActivityFor] = useState<string | null>(null);
  const [newTeacher, setNewTeacher] = useState({ login_id: '', name: '', password: '' });

  async function loadMe() {
    const { res, data } = await api('/api/admin/me');
    if (res.ok) setMe(data.id);
  }

  async function loadAll() {
    const [t, s] = await Promise.all([api('/api/admin/teachers'), api('/api/admin/stats')]);
    if (t.res.ok) setTeachers(t.data.teachers || []);
    if (s.res.ok) setStats(s.data);
  }

  useEffect(() => { loadMe(); }, []);
  useEffect(() => { if (me) loadAll(); }, [me]);

  async function login() {
    setError('');
    const { res, data } = await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ login_id: loginId, password }) });
    if (!res.ok) { setError(data.error || 'Xato'); return; }
    setMe(data.id);
  }

  async function setup() {
    setError('');
    const { res, data } = await api('/api/admin/setup', { method: 'POST', body: JSON.stringify({ token: setupToken, password: setupPass }) });
    if (!res.ok) { setError(data.error || 'Xato'); return; }
    setMode('login');
    setError('Admin sozlandi. Endi kiring.');
  }

  async function logout() {
    await api('/api/admin/logout', { method: 'POST' });
    setMe(null);
    setTeachers([]);
    setStats(null);
  }

  async function createTeacher() {
    setError('');
    const { res, data } = await api('/api/admin/teachers', { method: 'POST', body: JSON.stringify(newTeacher) });
    if (!res.ok) { setError(data.error || 'Xato'); return; }
    setNewTeacher({ login_id: '', name: '', password: '' });
    loadAll();
  }

  async function toggleTeacher(t: Teacher) {
    await api(`/api/admin/teachers/${t.id}`, { method: 'PATCH', body: JSON.stringify({ active: !t.active }) });
    loadAll();
  }

  async function deleteTeacher(t: Teacher) {
    if (!confirm(`${t.name} o'chirilsinmi?`)) return;
    await api(`/api/admin/teachers/${t.id}`, { method: 'DELETE' });
    if (selectedTeacher === t.id) { setSelectedTeacher(null); setClasses([]); setStudents([]); }
    loadAll();
  }

  async function resetPassword(t: Teacher) {
    const p = prompt('Yangi parol:');
    if (!p) return;
    const { res, data } = await api(`/api/admin/teachers/${t.id}/reset-password`, { method: 'POST', body: JSON.stringify({ password: p }) });
    if (!res.ok) alert(data.error || 'Xato');
    else alert('Parol yangilandi');
  }

  async function openTeacher(id: string) {
    setSelectedTeacher(id);
    setActivity([]);
    setActivityFor(null);
    const { res, data } = await api(`/api/admin/teachers/${id}`);
    if (res.ok) {
      setClasses(data.classes || []);
      setStudents(data.students || []);
    }
  }

  async function loadActivity(sid: string) {
    setActivityFor(sid);
    const { res, data } = await api(`/api/admin/students/${sid}/activity`);
    if (res.ok) setActivity(data.activity || []);
  }

  if (!me) {
    return (
      <div className="flex h-dvh items-center justify-center overflow-y-auto px-4">
        <Glass className="w-full max-w-md p-5">
          <PanelTitle>Admin {mode === 'setup' ? 'sozlash' : 'kirish'}</PanelTitle>
          {mode === 'login' ? (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); login(); }}>
              <input value={loginId} onChange={(e) => setLoginId(e.target.value)} placeholder="Admin ID" autoComplete="username" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Parol" autoComplete="current-password" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              {error ? <p className="text-[11px] text-rose-300">{error}</p> : null}
              <Btn primary type="submit">Kirish</Btn>
              <button type="button" className="text-[11px] text-slate-400 underline" onClick={() => setMode('setup')}>Birinchi marta sozlash</button>
            </form>
          ) : (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); setup(); }}>
              <input value={setupToken} onChange={(e) => setSetupToken(e.target.value)} placeholder="Setup token" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              <input type="password" value={setupPass} onChange={(e) => setSetupPass(e.target.value)} placeholder="Yangi admin paroli" autoComplete="new-password" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              {error ? <p className="text-[11px] text-rose-300">{error}</p> : null}
              <Btn primary type="submit">Sozlash</Btn>
              <button type="button" className="text-[11px] text-slate-400 underline" onClick={() => setMode('login')}>Kirishga qaytish</button>
            </form>
          )}
        </Glass>
      </div>
    );
  }

  return (
    <div className="h-dvh overflow-y-auto p-4 text-slate-100 thin-scroll">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Admin panel</h1>
          <Btn onClick={logout}>Chiqish ({me})</Btn>
        </div>
        {stats ? (
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            <Stat label="O'qituvchilar" value={String(stats.teachers)} />
            <Stat label="Sinflar" value={String(stats.classes)} />
            <Stat label="O'quvchilar" value={String(stats.students)} />
            <Stat label="Faoliyat" value={String(stats.activity)} />
          </div>
        ) : null}
        {error ? <p className="text-[11px] text-rose-300">{error}</p> : null}
        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <Glass className="p-3">
            <PanelTitle>Yangi o'qituvchi</PanelTitle>
            <div className="space-y-2">
              <input value={newTeacher.login_id} onChange={(e) => setNewTeacher({ ...newTeacher, login_id: e.target.value })} placeholder="ID (login)" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              <input value={newTeacher.name} onChange={(e) => setNewTeacher({ ...newTeacher, name: e.target.value })} placeholder="Ism familiya" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              <input type="password" value={newTeacher.password} onChange={(e) => setNewTeacher({ ...newTeacher, password: e.target.value })} placeholder="Parol" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              <Btn primary onClick={createTeacher}>Yaratish</Btn>
            </div>
            <PanelTitle>O'qituvchilar</PanelTitle>
            <div className="space-y-1">
              {teachers.map((t) => (
                <div key={t.id} className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-2">
                  <div className="flex items-center justify-between">
                    <button className="text-left text-[12px] font-medium text-cyan-200" onClick={() => openTeacher(t.id)}>{t.name} ({t.login_id})</button>
                    <span className={`text-[10px] ${t.active ? 'text-emerald-300' : 'text-rose-300'}`}>{t.active ? 'faol' : 'o\'chirilgan'}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">sinflar: {t.class_count} · o'quvchilar: {t.student_count}</div>
                  <div className="mt-1 flex gap-1">
                    <Btn onClick={() => toggleTeacher(t)}>{t.active ? 'O\'chirish' : 'Yoqish'}</Btn>
                    <Btn onClick={() => resetPassword(t)}>Parolni yangilash</Btn>
                    <Btn onClick={() => deleteTeacher(t)}>O'chirish</Btn>
                  </div>
                </div>
              ))}
            </div>
          </Glass>
          <Glass className="p-3">
            <PanelTitle>{selectedTeacher ? 'O\'qituvchi ma\'lumotlari' : 'O\'qituvchini tanlang'}</PanelTitle>
            {selectedTeacher ? (
              <div className="space-y-3">
                <div>
                  <h3 className="text-[12px] font-medium text-slate-300 mb-1">Sinflar</h3>
                  <div className="space-y-1">
                    {classes.map((c) => <div key={c.id} className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-2 py-1 text-[11px]">{c.name} {c.year ? `(${c.year})` : ''}</div>)}
                    {classes.length === 0 ? <p className="text-[11px] text-slate-500">Sinf yo'q</p> : null}
                  </div>
                </div>
                <div>
                  <h3 className="text-[12px] font-medium text-slate-300 mb-1">O'quvchilar</h3>
                  <div className="space-y-1">
                    {students.map((s) => (
                      <div key={s.id} className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-2 py-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px]">{s.first_name} {s.last_name} {s.year ? `(${s.year})` : ''}</span>
                          <button className="text-[10px] text-cyan-300 underline" onClick={() => loadActivity(s.id)}>Faoliyat</button>
                        </div>
                        <div className="text-[9px] text-slate-500">oxirgi kirish: {s.last_seen_at ? new Date(s.last_seen_at).toLocaleString() : '—'}</div>
                      </div>
                    ))}
                    {students.length === 0 ? <p className="text-[11px] text-slate-500">O'quvchi yo'q</p> : null}
                  </div>
                </div>
                {activityFor ? (
                  <div>
                    <h3 className="text-[12px] font-medium text-slate-300 mb-1">Faoliyat</h3>
                    <div className="max-h-64 overflow-auto space-y-1">
                      {activity.map((a) => (
                        <div key={a.id} className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-2 py-1 text-[10px]">
                          <span className="text-cyan-200">{a.kind}</span> {a.detail ? `— ${a.detail}` : ''} {a.score != null ? `(ball: ${a.score})` : ''} <span className="text-slate-500">{new Date(a.created_at).toLocaleString()}</span>
                        </div>
                      ))}
                      {activity.length === 0 ? <p className="text-[11px] text-slate-500">Faoliyat yo'q</p> : null}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="text-[12px] text-slate-400">Chapdan o'qituvchini tanlang.</p>
            )}
          </Glass>
        </div>
      </div>
    </div>
  );
}