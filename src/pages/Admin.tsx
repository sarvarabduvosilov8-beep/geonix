import { useEffect, useState } from 'react';
import { Glass, PanelTitle, Btn, Stat } from '../components/ui';

type Teacher = {
  id: string; login_id: string; name: string; active: number; created_at: number;
  class_count: number; student_count: number; activity_count: number; last_activity_at: number | null;
};
type Class = { id: string; name: string; year: string; created_at: number };
type Student = {
  id: string; first_name: string; last_name: string; year: string; class_id: string;
  class_name: string | null; teacher_id: string; teacher_name: string | null;
  created_at: number; last_seen_at: number | null;
  activity_count: number; score_total: number; last_activity_at: number | null;
};
type Activity = { id: number; kind: string; detail: string; score: number | null; created_at: number };

async function api(path: string, opts: RequestInit = {}) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(path, { credentials: 'include', signal: controller.signal, ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });
    const data = await res.json().catch(() => ({}));
    return { res, data };
  } catch (e) {
    return { res: { ok: false, status: 0 } as Response, data: { error: String(e) } };
  } finally {
    clearTimeout(t);
  }
}

const KINDS = ['lesson_done', 'problem_solved', 'game_score', 'model_saved', 'ai_asked'];

export default function Admin() {
  const [me, setMe] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [mode, setMode] = useState<'login' | 'setup'>('login');
  const [loginId, setLoginId] = useState('admin');
  const [password, setPassword] = useState('');
  const [setupToken, setSetupToken] = useState('');
  const [setupPass, setSetupPass] = useState('');
  const [error, setError] = useState('');
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [topStudents, setTopStudents] = useState<Student[]>([]);
  const [selectedTeacher, setSelectedTeacher] = useState<string | null>(null);
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [activityFor, setActivityFor] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [newTeacher, setNewTeacher] = useState({ login_id: '', name: '', password: '' });

  async function loadMe() {
    setAuthLoading(true);
    try {
      const { res, data } = await api('/api/admin/me');
      if (res.ok) setMe(data.id);
    } catch (e) {
      setError(String(e));
    } finally {
      setAuthLoading(false);
    }
  }

  async function loadAll() {
    setDataLoading(true);
    try {
      const [t, s, stu, top] = await Promise.all([
        api('/api/admin/teachers'),
        api('/api/admin/stats'),
        api('/api/admin/students'),
        api('/api/admin/top-students?limit=10')
      ]);
      if (t.res.ok) setTeachers(t.data.teachers || []);
      if (s.res.ok) setStats(s.data);
      if (stu.res.ok) setAllStudents(stu.data.students || []);
      if (top.res.ok) setTopStudents(top.data.students || []);
      if (!t.res.ok || !s.res.ok) setError(t.data?.error || s.data?.error || 'Yuklashda xato');
    } finally {
      setDataLoading(false);
    }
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
    setAllStudents([]);
    setTopStudents([]);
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
    setSelectedStudent(null);
    setActivity([]);
    setActivityFor(null);
    const { res, data } = await api(`/api/admin/teachers/${id}`);
    if (res.ok) {
      setClasses(data.classes || []);
      setStudents(data.students || []);
    } else {
      setError(data.error || 'Ochishda xato');
    }
  }

  async function loadActivity(sid: string) {
    setActivityFor(sid);
    setSelectedStudent(sid);
    const { res, data } = await api(`/api/admin/students/${sid}/activity`);
    if (res.ok) setActivity(data.activity || []);
    else setError(data.error || 'Faoliyat yuklanmadi');
  }

  if (authLoading) {
    return <div className="flex h-dvh items-center justify-center text-slate-400">Yuklanmoqda…</div>;
  }

  if (!me) {
    return (
      <div className="flex h-dvh items-center justify-center overflow-y-auto px-4">
        <Glass className="w-full max-w-md p-5">
          <h1 className="mb-3 text-xl font-bold">Admin {mode === 'setup' ? 'sozlash' : 'kirish'}</h1>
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

  const selectedTeacherObj = teachers.find((t) => t.id === selectedTeacher) || null;
  const maxKind = Math.max(1, ...(stats?.byKind ? Object.values(stats.byKind) : [0]) as number[]);
  const maxDay = Math.max(1, ...(stats?.byDay || []).map((d: any) => d.count));

  return (
    <div className="h-dvh overflow-y-auto p-4 text-slate-100 thin-scroll">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">Admin panel</h1>
          <div className="flex items-center gap-2">
            {dataLoading ? <span className="text-[11px] text-slate-400">Yuklanmoqda…</span> : null}
            <Btn onClick={logout}>Chiqish ({me})</Btn>
          </div>
        </div>

        {error ? <p className="text-[11px] text-rose-300">{error}</p> : null}

        {stats ? (
          <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-6">
            <Stat label="O'qituvchilar" value={String(stats.teachers)} />
            <Stat label="Sinflar" value={String(stats.classes)} />
            <Stat label="O'quvchilar" value={String(stats.students)} />
            <Stat label="Bugun faol" value={String(stats.activeToday)} />
            <Stat label="Hafta faol" value={String(stats.activeWeek)} />
            <Stat label="Faoliyat" value={String(stats.activity)} />
          </div>
        ) : null}

        {stats?.byKind ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <Glass className="p-3">
              <PanelTitle>Faoliyat turi bo'yicha</PanelTitle>
              <div className="space-y-2">
                {KINDS.map((k) => {
                  const v = stats.byKind[k] || 0;
                  return (
                    <div key={k}>
                      <div className="flex items-center justify-between text-[11px]">
                        <span>{k}</span>
                        <span className="mono">{v}</span>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full bg-cyan-400" style={{ width: `${(v / maxKind) * 100}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Glass>
            <Glass className="p-3">
              <PanelTitle>14 kunlik faoliyat</PanelTitle>
              <div className="flex items-end gap-1 h-32">
                {(stats.byDay || []).map((d: any, i: number) => (
                  <div key={i} className="flex-1 flex flex-col items-center justify-end gap-1">
                    <div className="w-full bg-cyan-400/80 rounded-t" style={{ height: `${Math.max(2, (d.count / maxDay) * 100)}%` }} title={`${d.date}: ${d.count}`} />
                    <span className="text-[8px] text-slate-500 rotate-[-45deg] origin-top-left">{d.date}</span>
                  </div>
                ))}
              </div>
            </Glass>
          </div>
        ) : null}

        {topStudents.length > 0 ? (
          <Glass className="p-3">
            <PanelTitle>Top o'quvchilar (ball bo'yicha)</PanelTitle>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="text-left text-slate-400">
                    <th className="py-1">Ism</th>
                    <th className="py-1">O'qituvchi</th>
                    <th className="py-1">Faoliyat</th>
                    <th className="py-1">Ball</th>
                    <th className="py-1">Oxirgi</th>
                  </tr>
                </thead>
                <tbody>
                  {topStudents.map((s) => (
                    <tr key={s.id} className="border-t border-white/5">
                      <td className="py-1">{s.first_name} {s.last_name}</td>
                      <td className="py-1">{s.teacher_name || '—'}</td>
                      <td className="py-1 mono">{s.activity_count}</td>
                      <td className="py-1 mono">{s.score_total}</td>
                      <td className="py-1">{s.last_activity_at ? new Date(s.last_activity_at).toLocaleDateString() : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Glass>
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
          <Glass className="p-3 space-y-3">
            <PanelTitle>Yangi o'qituvchi</PanelTitle>
            <div className="space-y-2">
              <input value={newTeacher.login_id} onChange={(e) => setNewTeacher({ ...newTeacher, login_id: e.target.value })} placeholder="ID (login)" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              <input value={newTeacher.name} onChange={(e) => setNewTeacher({ ...newTeacher, name: e.target.value })} placeholder="Ism familiya" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              <input type="password" value={newTeacher.password} onChange={(e) => setNewTeacher({ ...newTeacher, password: e.target.value })} placeholder="Parol" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              <Btn primary onClick={createTeacher}>Yaratish</Btn>
            </div>
            <PanelTitle>O'qituvchilar</PanelTitle>
            <div className="space-y-1 max-h-96 overflow-y-auto thin-scroll">
              {teachers.map((t) => (
                <div key={t.id} className={`rounded-xl border p-2 ${selectedTeacher === t.id ? 'border-cyan-300/40 bg-cyan-300/[0.08]' : 'border-white/[0.07] bg-white/[0.03]'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <button className="text-left text-[12px] font-medium text-cyan-200" onClick={() => openTeacher(t.id)}>{t.name} ({t.login_id})</button>
                    <span className={`text-[10px] ${t.active ? 'text-emerald-300' : 'text-rose-300'}`}>{t.active ? 'faol' : "o'chirilgan"}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">sinflar: {t.class_count} · o'quvchilar: {t.student_count} · faoliyat: {t.activity_count}</div>
                  <div className="text-[9px] text-slate-500">oxirgi faoliyat: {t.last_activity_at ? new Date(t.last_activity_at).toLocaleString() : '—'}</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Btn onClick={() => toggleTeacher(t)}>{t.active ? "O'chirish" : 'Yoqish'}</Btn>
                    <Btn onClick={() => resetPassword(t)}>Parolni yangilash</Btn>
                    <Btn onClick={() => deleteTeacher(t)}>O'chirish</Btn>
                  </div>
                </div>
              ))}
              {teachers.length === 0 ? <p className="text-[11px] text-slate-500">O'qituvchi yo'q</p> : null}
            </div>
          </Glass>

          <Glass className="p-3">
            <PanelTitle>{selectedTeacher ? "O'qituvchi ma'lumotlari" : "O'qituvchini tanlang"}</PanelTitle>
            {selectedTeacher && selectedTeacherObj ? (
              <div className="space-y-3">
                <div className="text-[12px]">
                  <span className="font-medium text-cyan-200">{selectedTeacherObj.name}</span>
                  <span className="text-slate-400"> ({selectedTeacherObj.login_id})</span>
                </div>

                <div>
                  <h3 className="text-[12px] font-medium text-slate-300 mb-1">Sinflar ({classes.length})</h3>
                  <div className="space-y-1">
                    {classes.map((c) => <div key={c.id} className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-2 py-1 text-[11px]">{c.name} {c.year ? `(${c.year})` : ''}</div>)}
                    {classes.length === 0 ? <p className="text-[11px] text-slate-500">Sinf yo'q</p> : null}
                  </div>
                </div>

                <div>
                  <h3 className="text-[12px] font-medium text-slate-300 mb-1">O'quvchilar ({students.length})</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-[11px]">
                      <thead>
                        <tr className="text-left text-slate-400">
                          <th className="py-1">Ism</th>
                          <th className="py-1">Sinf</th>
                          <th className="py-1">Faoliyat</th>
                          <th className="py-1">Ball</th>
                          <th className="py-1">Oxirgi</th>
                          <th className="py-1"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {students.map((s) => (
                          <tr key={s.id} className="border-t border-white/5">
                            <td className="py-1">{s.first_name} {s.last_name}</td>
                            <td className="py-1">{s.class_name || '—'}</td>
                            <td className="py-1 mono">{s.activity_count}</td>
                            <td className="py-1 mono">{s.score_total}</td>
                            <td className="py-1">{s.last_seen_at ? new Date(s.last_seen_at).toLocaleDateString() : '—'}</td>
                            <td className="py-1">
                              <button className="text-[10px] text-cyan-300 underline" onClick={() => loadActivity(s.id)}>Faoliyat</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {students.length === 0 ? <p className="text-[11px] text-slate-500 mt-1">O'quvchi yo'q</p> : null}
                  </div>
                </div>

                {activityFor ? (
                  <div>
                    <h3 className="text-[12px] font-medium text-slate-300 mb-1">Faoliyat — {students.find((s) => s.id === selectedStudent)?.first_name}</h3>
                    <div className="max-h-64 overflow-auto space-y-1 thin-scroll">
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

        <Glass className="p-3">
          <PanelTitle>Barcha o'quvchilar ({allStudents.length})</PanelTitle>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px]">
              <thead>
                <tr className="text-left text-slate-400">
                  <th className="py-1">Ism</th>
                  <th className="py-1">Sinf</th>
                  <th className="py-1">O'qituvchi</th>
                  <th className="py-1">Faoliyat</th>
                  <th className="py-1">Ball</th>
                  <th className="py-1">Oxirgi kirish</th>
                </tr>
              </thead>
              <tbody>
                {allStudents.map((s) => (
                  <tr key={s.id} className="border-t border-white/5">
                    <td className="py-1">{s.first_name} {s.last_name} {s.year ? `(${s.year})` : ''}</td>
                    <td className="py-1">{s.class_name || '—'}</td>
                    <td className="py-1">{s.teacher_name || '—'}</td>
                    <td className="py-1 mono">{s.activity_count}</td>
                    <td className="py-1 mono">{s.score_total}</td>
                    <td className="py-1">{s.last_seen_at ? new Date(s.last_seen_at).toLocaleString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {allStudents.length === 0 ? <p className="text-[11px] text-slate-500 mt-2">O'quvchi yo'q</p> : null}
          </div>
        </Glass>
      </div>
    </div>
  );
}
