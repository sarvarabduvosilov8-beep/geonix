import { useEffect, useState } from 'react';
import { Glass, PanelTitle, Btn } from '../components/ui';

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

export default function Student() {
  const token = window.location.pathname.split('/').filter(Boolean).pop() || '';
  const [student, setStudent] = useState<any>(null);
  const [teacherName, setTeacherName] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { res, data } = await api('/api/student/enter', { method: 'POST', body: JSON.stringify({ token }) });
      setLoading(false);
      if (!res.ok) { setError(data.error || 'Havola noto\'g\'ri'); return; }
      setStudent(data.student);
      setTeacherName(data.teacher_name);
      await api('/api/student/activity', { method: 'POST', body: JSON.stringify({ kind: 'lesson_done', detail: 'kirish' }) });
    })();
  }, [token]);

  async function leave() {
    await api('/api/student/leave', { method: 'POST' });
    window.location.href = '/';
  }

  if (loading) return <div className="flex h-dvh items-center justify-center text-slate-400">Yuklanmoqda…</div>;

  if (error) {
    return (
      <div className="flex h-dvh items-center justify-center overflow-y-auto px-4">
        <Glass className="w-full max-w-md p-5 text-center">
          <h1 className="mb-3 text-xl font-bold">Xato</h1>
          <p className="text-[12px] text-rose-300">{error}</p>
          <div className="mt-3"><Btn onClick={() => (window.location.href = '/')}>Bosh sahifaga</Btn></div>
        </Glass>
      </div>
    );
  }

  return (
    <div className="flex h-dvh items-center justify-center overflow-y-auto px-4">
      <Glass className="w-full max-w-md p-5 text-center space-y-3">
        <h1 className="mb-3 text-xl font-bold text-cyan-200">Assalomu alaykum</h1>
        <h2 className="text-xl font-bold text-cyan-200">{student?.first_name} {student?.last_name}</h2>
        <p className="text-[12px] text-slate-400">Sizning shaxsiy sahifangiz. O'qituvchingiz: {teacherName || '—'}</p>
        <p className="text-[11px] text-slate-500">Quyidagi havolalar orqali GEONIX bo'limlariga o'ting va mashq qiling. Faoliyatingiz o'qituvchingizga yuboriladi.</p>
        <div className="flex flex-wrap justify-center gap-2">
          <a className="btn btn-primary" href="/">GEONIXni ochish</a>
          <Btn onClick={leave}>Chiqish</Btn>
        </div>
      </Glass>
    </div>
  );
}
