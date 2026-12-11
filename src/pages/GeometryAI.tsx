import React, { useState, useRef, useEffect } from 'react';

interface Message { role: 'user' | 'assistant'; content: string; }

export default function GeometryAI() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Salom! Men Geometry AI yordamchisiman. Geometriya bo\'yicha savollaringizni bering — formulalar, masalalar, 3D jismlar haqida.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    const next: Message[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next })
      });
      const data = await res.json();
      setMessages((m) => [...m, { role: 'assistant', content: data.reply || data.error || 'Javob olinmadi' }]);
    } catch (e) {
      setMessages((m) => [...m, { role: 'assistant', content: 'Tarmoq xatosi. Qayta urinib ko\'ring.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/[0.07] px-4 py-3">
        <h2 className="text-[13px] font-semibold text-white">Geometry AI</h2>
        <p className="text-[10.5px] text-slate-400">Geometriya bo\'yicha AI yordamchi</p>
      </div>
      <div className="no-scrollbar flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
              m.role === 'user'
                ? 'bg-cyan-500/20 text-cyan-50 border border-cyan-300/20'
                : 'bg-white/[0.05] text-slate-200 border border-white/[0.07]'
            }`}>
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-white/[0.05] px-3.5 py-2.5 text-[12.5px] text-slate-400 border border-white/[0.07]">
              O\'ylanmoqda…
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>
      <div className="border-t border-white/[0.07] p-3 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="Savol yozing…"
          className="flex-1 rounded-xl border border-white/[0.08] bg-white/[0.04] px-3.5 py-2.5 text-[13px] text-white outline-none focus:border-cyan-300/40"
        />
        <button type="button" onClick={send} disabled={loading || !input.trim()} className="btn-primary px-4">Yuborish</button>
      </div>
    </div>
  );
}
