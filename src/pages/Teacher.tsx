import { useEffect, useState } from 'react';
import { Glass, PanelTitle, Btn, Stat } from '../components/ui';

type Class = { id: string; name: string; year: string; created_at: number };
type Student = {
  id: string; first_name: string; last_name: string; year: string; class_id: string;
  class_name: string | null; join_token: string; created_at: number; last_seen_at: number | null;
  activity_count: number; lessons: number; problems: number; models: number; ai: number;
  game_count: number; game_score: number; score_total: number; last_activity_at: number | null;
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

export default function Teacher() {
  const [me, setMe] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [classes, setClasses] = useState<Class[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [selectedClass, setSelectedClass] = useState<string | 'all'>('all');
  const [newClass, setNewClass] = useState({ name: '', year: '' });
  const [newStudent, setNewStudent] = useState({ first_name: '', last_name: '', year: '', class_id: '' });
  const [activity, setActivity] = useState<Activity[]>([]);
  const [activityFor, setActivityFor] = useState<string | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [byDay, setByDay] = useState<{ date: string; count: number }[]>([]);

  async function loadMe() {
    setAuthLoading(true);
    try {
      const { res, data } = await api('/api/teacher/me');
      if (res.ok) setMe(data);
    } catch (e) {
      setError(String(e));
    } finally {
      setAuthLoading(false);
    }
  }

  async function loadClasses() {
    const { res, data } = await api('/api/teacher/classes');
    if (res.ok) setClasses(data.classes || []);
  }
  async function loadStudents() {
    const { res, data } = await api('/api/teacher/students');
    if (res.ok) setAllStudents(data.students || []);
  }
  async function loadSummary() {
    const { res, data } = await api('/api/teacher/summary');
    if (res.ok) {
      if (data.byDay) setByDay(data.byDay);
      if (data.classes) setClasses(data.classes);
      if (data.students) setAllStudents(data.students);
    }
  }

  useEffect(() => { loadMe(); }, []);
  useEffect(() => {
    if (me) {
      setDataLoading(true);
      Promise.all([loadClasses(), loadStudents(), loadSummary()]).finally(() => setDataLoading(false));
    }
  }, [me]);

  async function login() {
    setError('');
    const { res, data } = await api('/api/teacher/login', { method: 'POST', body: JSON.stringify({ login_id: loginId, password }) });
    if (!res.ok) { setError(data.error || 'Xato'); return; }
    setMe(data);
  }
  async function logout() {
    await api('/api/teacher/logout', { method: 'POST' });
    setMe(null);
  }

  async function createClass() {
    if (!newClass.name.trim()) return;
    await api('/api/teacher/classes', { method: 'POST', body: JSON.stringify(newClass) });
    setNewClass({ name: '', year: '' });
    loadSummary();
  }
  async function deleteClass(id: string) {
    await api(`/api/teacher/classes/${id}`, { method: 'DELETE' });
    loadSummary();
  }

  async function createStudent() {
    if (!newStudent.first_name.trim() || !newStudent.last_name.trim()) return;
    await api('/api/teacher/students', { method: 'POST', body: JSON.stringify(newStudent) });
    setNewStudent({ first_name: '', last_name: '', year: '', class_id: '' });
    loadStudents();
  }

  function joinLink(token: string) {
    return `${window.location.origin}/s/${token}`;
  }
  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); } catch { /* ignore */ }
  }
  async function copyAll() {
    const text = students.map((s) => `${s.first_name} ${s.last_name}: ${joinLink(s.join_token)}`).join('\n');
    await copy(text);
  }

  async function loadActivity(sid: string) {
    setActivityFor(sid);
    setSelectedStudent(sid);
    const { res, data } = await api(`/api/teacher/students/${sid}/activity`);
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
          <h1 className="mb-3 text-xl font-bold">O'qituvchi kirish</h1>
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); login(); }}>
            <input value={loginId} onChange={(e) => setLoginId(e.target.value)} placeholder="ID (login)" autoComplete="username" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Parol" autoComplete="current-password" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
            {error ? <p className="text-[11px] text-rose-300">{error}</p> : null}
            <Btn primary type="submit">Kirish</Btn>
          </form>
        </Glass>
      </div>
    );
  }

  const students = selectedClass === 'all' ? allStudents : allStudents.filter((s) => s.class_id === selectedClass);
  const maxDay = Math.max(1, ...byDay.map((d) => d.count));
  const totalStudents = allStudents.length;
  const activeWeek = allStudents.filter((s) => s.last_activity_at && s.last_activity_at >= Date.now() - 7 * 86400000).length;
  const avgActivity = totalStudents ? (allStudents.reduce((a, s) => a + (s.activity_count || 0), 0) / totalStudents).toFixed(1) : '0';
  const avgScore = totalStudents ? (allStudents.reduce((a, s) => a + (s.score_total || 0), 0) / totalStudents).toFixed(1) : '0';
  const needsHelp = allStudents.filter((s) => !s.last_activity_at || s.last_activity_at < Date.now() - 7 * 86400000);
  const selectedStudentObj = allStudents.find((s) => s.id === selectedStudent) || null;
  const progressValue = selectedStudentObj ? Math.min(100, selectedStudentObj.score_total || 0) : 0;
  const progressFallback = selectedStudentObj ? Math.min(100, (selectedStudentObj.activity_count || 0) * 5) : 0;
  const progress = selectedStudentObj && (selectedStudentObj.score_total || 0) > 0 ? progressValue : progressFallback;

  return (
    <div className="h-dvh overflow-y-auto p-4 text-slate-100 thin-scroll">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">O'qituvchi: {me.name}</h1>
          <div className="flex items-center gap-2">
            {dataLoading ? <span className="text-[11px] text-slate-400">Yuklanmoqda…</span> : null}
            <Btn onClick={logout}>Chiqish</Btn>
          </div>
        </div>

        {error ? <p className="text-[11px] text-rose-300">{error}</p> : null}

        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 lg:grid-cols-6">
          <Stat label="Sinflar" value={String(classes.length)} />
          <Stat label="O'quvchilar" value={String(totalStudents)} />
          <Stat label="Faol (hafta)" value={String(activeWeek)} />
          <Stat label="Yordam kerak" value={String(needsHelp.length)} />
          <Stat label="O'rtacha faoliyat" value={String(avgActivity)} />
          <Stat label="O'rtacha ball" value={String(avgScore)} />
        </div>

        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <Glass className="p-3 space-y-3">
            <PanelTitle>Yangi sinf</PanelTitle>
            <input value={newClass.name} onChange={(e) => setNewClass({ ...newClass, name: e.target.value })} placeholder="Sinf nomi" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
            <input value={newClass.year} onChange={(e) => setNewClass({ ...newClass, year: e.target.value })} placeholder="Yil/sinf" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
            <Btn primary onClick={createClass}>Qo'shish</Btn>

            <PanelTitle>Sinflar</PanelTitle>
            <div className="space-y-1">
              <button className={`w-full rounded-lg px-2 py-1.5 text-left text-[11.5px] ${selectedClass === 'all' ? 'bg-white/[0.1] text-white' : 'text-slate-400 hover:bg-white/[0.04]'}`} onClick={() => setSelectedClass('all')}>Barchasi</button>
              {classes.map((c) => (
                <div key={c.id} className="flex items-center justify-between">
                  <button className={`flex-1 rounded-lg px-2 py-1.5 text-left text-[11.5px] ${selectedClass === c.id ? 'bg-white/[0.1] text-white' : 'text-slate-400 hover:bg-white/[0.04]'}`} onClick={() => setSelectedClass(c.id)}>{c.name} {c.year ? `(${c.year})` : ''}</button>
                  <button className="text-[10px] text-rose-300" onClick={() => deleteClass(c.id)}>×</button>
                </div>
              ))}
            </div>

            <PanelTitle>Yangi o'quvchi</PanelTitle>
            <div className="grid gap-2">
              <input value={newStudent.first_name} onChange={(e) => setNewStudent({ ...newStudent, first_name: e.target.value })} placeholder="Ismi" className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              <input value={newStudent.last_name} onChange={(e) => setNewStudent({ ...newStudent, last_name: e.target.value })} placeholder="Familiyasi" className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              <input value={newStudent.year} onChange={(e) => setNewStudent({ ...newStudent, year: e.target.value })} placeholder="Yili/sinfi" className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              <select value={newStudent.class_id} onChange={(e) => setNewStudent({ ...newStudent, class_id: e.target.value })} className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white">
                <option value="">Sinf (ixtiyoriy)</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <Btn primary onClick={createStudent}>O'quvchi qo'shish</Btn>
          </Glass>

          <Glass className="p-3 space-y-3">
            <div className="flex items-center justify-between">
              <PanelTitle>O'quvchilar ({students.length})</PanelTitle>
              <Btn onClick={copyAll}>Barcha havolalarni nusxalash</Btn>
            </div>

            <div className="space-y-2">
              {students.map((s) => (
                <div key={s.id} className={`rounded-xl border p-2 ${selectedStudent === s.id ? 'border-cyan-300/40 bg-cyan-300/[0.08]' : 'border-white/[0.07] bg-white/[0.03]'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium">{s.first_name} {s.last_name} {s.year ? `(${s.year})` : ''}</span>
                    <div className="flex gap-1">
                      <Btn onClick={() => copy(joinLink(s.join_token))}>Havolani nusxalash</Btn>
                      <Btn onClick={() => loadActivity(s.id)}>Batafsil</Btn>
                    </div>
                  </div>
                  <div className="mt-1 text-[10px] text-slate-500 break-all">{joinLink(s.join_token)}</div>
                  <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px] text-slate-400 md:grid-cols-4">
                    <span>Dars: {s.lessons}</span>
                    <span>Masala: {s.problems}</span>
                    <span>Model: {s.models}</span>
                    <span>AI: {s.ai}</span>
                    <span>O'yin bali: {s.game_score}</span>
                    <span>Umumiy ball: {s.score_total}</span>
                    <span>Faoliyat: {s.activity_count}</span>
                    <span>Oxirgi: {s.last_seen_at ? new Date(s.last_seen_at).toLocaleDateString() : '—'}</span>
                  </div>
                  {selectedStudent === s.id ? (
                    <div className="mt-3 space-y-2">
                      <div>
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span>Progress (ball)</span>
                          <span className="mono">{progress}</span>
                        </div>
                        <div className="mt-1 h-2 rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full bg-emerald-400" style={{ width: `${progress}%` }} />
                        </div>
                      </div>
                      <div className="max-h-48 overflow-auto space-y-1 thin-scroll">
                        {activity.map((a) => (
                          <div key={a.id} className="text-[10px] text-slate-300">
                            {a.kind} {a.detail ? `— ${a.detail}` : ''} {a.score != null ? `(ball: ${a.score})` : ''} <span className="text-slate-500">{new Date(a.created_at).toLocaleString()}</span>
                          </div>
                        ))}
                        {activity.length === 0 ? <p className="text-[10px] text-slate-500">Faoliyat yo'q</p> : null}
                      </div>
                    </div>
                  ) : null}
                </div>
              ))}
              {students.length === 0 ? <p className="text-[12px] text-slate-400">O'quvchi yo'q</p> : null}
            </div>
          </Glass>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Glass className="p-3">
            <PanelTitle>14 kunlik faoliyat</PanelTitle>
            <div className="flex items-end gap-1 h-32">
              {byDay.map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center justify-end gap-1">
                  <div className="w-full bg-cyan-400/80 rounded-t" style={{ height: `${Math.max(2, (d.count / maxDay) * 100)}%` }} title={`${d.date}: ${d.count}`} />
                  <span className="text-[8px] text-slate-500">{d.date}</span>
                </div>
              ))}
            </div>
          </Glass>

          <Glass className="p-3">
            <PanelTitle>Yordam kerak (7 kunda faoliyat yo'q)</PanelTitle>
            <div className="space-y-1 max-h-48 overflow-y-auto thin-scroll">
              {needsHelp.map((s) => (
                <div key={s.id} className="rounded-lg border border-white/[0.07] bg-white/[0.03] px-2 py-1 text-[11px]">
                  {s.first_name} {s.last_name} {s.class_name ? `(${s.class_name})` : ''} — oxirgi: {s.last_activity_at ? new Date(s.last_activity_at).toLocaleDateString() : 'hech qachon'}
                </div>
              ))}
              {needsHelp.length === 0 ? <p className="text-[11px] text-slate-500">Hamma faol</p> : null}
            </div>
          </Glass>
        </div>
      </div>
    </div>
  );
}
