import { useEffect, useState } from 'react';
import { Glass, PanelTitle, Btn, Stat } from '../components/ui';

type Class = { id: string; name: string; year: string; created_at: number };
type Student = { id: string; first_name: string; last_name: string; year: string; class_id: string; join_token: string; created_at: number; last_seen_at: number };
type Activity = { id: number; kind: string; detail: string; score: number; created_at: number };

async function api(path: string, opts: RequestInit = {}) {
  const res = await fetch(path, { credentials: 'include', ...opts, headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

export default function Teacher() {
  const [me, setMe] = useState<any>(null);
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [classes, setClasses] = useState<Class[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedClass, setSelectedClass] = useState<string | 'all'>('all');
  const [newClass, setNewClass] = useState({ name: '', year: '' });
  const [newStudent, setNewStudent] = useState({ first_name: '', last_name: '', year: '', class_id: '' });
  const [activity, setActivity] = useState<Activity[]>([]);
  const [activityFor, setActivityFor] = useState<string | null>(null);

  async function loadMe() {
    const { res, data } = await api('/api/teacher/me');
    if (res.ok) setMe(data);
  }
  useEffect(() => { loadMe(); }, []);

  async function loadClasses() {
    const { res, data } = await api('/api/teacher/classes');
    if (res.ok) setClasses(data.classes || []);
  }
  async function loadStudents() {
    const q = selectedClass !== 'all' ? `?class_id=${selectedClass}` : '';
    const { res, data } = await api(`/api/teacher/students${q}`);
    if (res.ok) setStudents(data.students || []);
  }
  useEffect(() => { if (me) { loadClasses(); loadStudents(); } }, [me, selectedClass]);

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
    loadClasses();
  }
  async function deleteClass(id: string) {
    await api(`/api/teacher/classes/${id}`, { method: 'DELETE' });
    loadClasses();
    loadStudents();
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
    const { res, data } = await api(`/api/teacher/students/${sid}/activity`);
    if (res.ok) setActivity(data.activity || []);
  }

  if (!me) {
    return (
      <div className="flex h-dvh items-center justify-center overflow-y-auto px-4">
        <Glass className="w-full max-w-md p-5">
          <PanelTitle>O'qituvchi kirish</PanelTitle>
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

  return (
    <div className="h-dvh overflow-y-auto p-4 text-slate-100 thin-scroll">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">O'qituvchi: {me.name}</h1>
          <Btn onClick={logout}>Chiqish</Btn>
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
          </Glass>
          <Glass className="p-3 space-y-3">
            <PanelTitle>Yangi o'quvchi</PanelTitle>
            <div className="grid gap-2 md:grid-cols-4">
              <input value={newStudent.first_name} onChange={(e) => setNewStudent({ ...newStudent, first_name: e.target.value })} placeholder="Ismi" className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              <input value={newStudent.last_name} onChange={(e) => setNewStudent({ ...newStudent, last_name: e.target.value })} placeholder="Familiyasi" className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              <input value={newStudent.year} onChange={(e) => setNewStudent({ ...newStudent, year: e.target.value })} placeholder="Yili/sinfi" className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white" />
              <select value={newStudent.class_id} onChange={(e) => setNewStudent({ ...newStudent, class_id: e.target.value })} className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[12px] text-white">
                <option value="">Sinf (ixtiyoriy)</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <Btn primary onClick={createStudent}>O'quvchi qo'shish</Btn>
            <div className="flex items-center justify-between">
              <PanelTitle>O'quvchilar ({students.length})</PanelTitle>
              <Btn onClick={copyAll}>Barcha havolalarni nusxalash</Btn>
            </div>
            <div className="space-y-2">
              {students.map((s) => (
                <div key={s.id} className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium">{s.first_name} {s.last_name} {s.year ? `(${s.year})` : ''}</span>
                    <div className="flex gap-1">
                      <Btn onClick={() => copy(joinLink(s.join_token))}>Havolani nusxalash</Btn>
                      <Btn onClick={() => loadActivity(s.id)}>Faoliyat</Btn>
                    </div>
                  </div>
                  <div className="mt-1 text-[10px] text-slate-500 break-all">{joinLink(s.join_token)}</div>
                  <div className="text-[9px] text-slate-500">oxirgi kirish: {s.last_seen_at ? new Date(s.last_seen_at).toLocaleString() : '—'}</div>
                  {activityFor === s.id ? (
                    <div className="mt-2 max-h-40 overflow-auto space-y-1">
                      {activity.map((a) => (
                        <div key={a.id} className="text-[10px] text-slate-300">{a.kind} {a.detail ? `— ${a.detail}` : ''} {a.score != null ? `(ball: ${a.score})` : ''} <span className="text-slate-500">{new Date(a.created_at).toLocaleString()}</span></div>
                      ))}
                      {activity.length === 0 ? <p className="text-[10px] text-slate-500">Faoliyat yo'q</p> : null}
                    </div>
                  ) : null}
                </div>
              ))}
              {students.length === 0 ? <p className="text-[12px] text-slate-400">O'quvchi yo'q</p> : null}
            </div>
          </Glass>
        </div>
      </div>
    </div>
  );
}