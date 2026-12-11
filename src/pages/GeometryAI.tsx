import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import SpeakButton from '../components/SpeakButton';
import SpeechSettings from '../components/SpeechSettings';
import { splitSentences, subscribe, type SpeechState } from '../lib/speech';
import Scene3D from '../components/Scene3D';
import { Btn, Glass, PanelTitle } from '../components/ui';
import { fmt } from '../lib/format';
import { askGeometryAi, type ChatTurn, type AskResult } from '../lib/ai';
import { sendToLab } from '../lib/labBridge';
import { buildSolid } from '../lib/solids';
import { computeSection } from '../lib/section';
import { planeFromAngles } from '../lib/section';

export default function GeometryAI() {
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; content: string; result?: AskResult }[]>([]);
  const [input, setInput] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speech, setSpeech] = useState<SpeechState>({ activeId: null, chunkIndex: 0, chunks: [], status: 'idle', voices: [], message: null });
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => subscribe((s) => flushSync(() => setSpeech(s))), []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => setImage(String(r.result));
    r.readAsDataURL(f);
  };

  const send = async () => {
    const text = input.trim();
    if (!text && !image) return;
    const turns: ChatTurn[] = [...messages.map((m) => ({ role: m.role, content: m.content })), { role: 'user', content: text || 'Rasmni tahlil qil' }];
    setMessages((m) => [...m, { role: 'user', content: text || '(rasm)' }]);
    setInput('');
    const img = image;
    setImage(null);
    setLoading(true);
    setError(null);
    try {
      const res = await askGeometryAi(turns, img);
      setMessages((m) => [...m, { role: 'assistant', content: res.payload.reply, result: res }]);
    } catch (e: any) {
      setError(e?.message || 'Xatolik');
    } finally {
      setLoading(false);
    }
  };

  const lastResult = [...messages].reverse().find((m) => m.result)?.result;
  const previewItem = lastResult?.payload.model
    ? (() => {
        const solid = buildSolid(lastResult.payload.model!.kind, lastResult.payload.model!.params);
        const plane = lastResult.payload.section
          ? planeFromAngles(lastResult.payload.section.theta, lastResult.payload.section.phi, lastResult.payload.section.offset)
          : null;
        const sections = plane ? computeSection(solid, plane) : [];
        return { solid, plane, sections };
      })()
    : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <Glass className="flex h-[calc(100dvh-160px)] flex-col p-4">
        <PanelTitle right={<Btn onClick={() => setMessages([])}>Yangi chat</Btn>}>Geometry AI</PanelTitle>
        <SpeechSettings />
        <div className="flex-1 space-y-3 overflow-auto pr-1">
          {messages.length === 0 && (
            <div className="text-center text-[12px] text-slate-500">
              Masala yozing yoki rasm yuklang.
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[88%] rounded-2xl px-3 py-2 text-[13px] ${
                  m.role === 'user' ? 'bg-cyan-400/15 text-white' : 'bg-white/[0.05] text-slate-100'
                }`}
              >
                <div className="whitespace-pre-wrap">
                  {speech.activeId === `ai-${i}` && speech.status === 'speaking'
                    ? splitSentences(m.content).map((chunk, ci) => (
                        <span
                          key={ci}
                          className={ci === speech.chunkIndex ? 'rounded bg-cyan-400/25 px-0.5 text-cyan-100' : ''}
                        >
                          {chunk}{' '}
                        </span>
                      ))
                    : m.content}
                </div>
                {m.role === 'assistant' && (
                  <SpeakButton id={`ai-${i}`} text={m.content} />
                )}
                {m.result && (
                  <div className="mt-2 space-y-2 text-[11px]">
                    {m.result.payload.steps.length > 0 && (
                      <details className="rounded-lg border border-white/[0.07] bg-black/25 p-2">
                        <summary className="cursor-pointer text-cyan-200">Bosqichlar</summary>
                        <ol className="ml-4 mt-1 list-decimal space-y-0.5">
                          {m.result.payload.steps.map((s, j) => (
                            <li key={j}>{s}</li>
                          ))}
                        </ol>
                      </details>
                    )}
                    {m.result.payload.formulas.length > 0 && (
                      <div className="rounded-lg border border-white/[0.07] bg-black/25 p-2">
                        <div className="mb-1 text-cyan-200">Formulalar</div>
                        {m.result.payload.formulas.map((f, j) => (
                          <div key={j} className="mono">
                            {f.label}: {f.formula}
                          </div>
                        ))}
                      </div>
                    )}
                    {m.result.verification && (
                      <div className="rounded-lg border border-white/[0.07] bg-black/25 p-2">
                        <div className="text-cyan-200">Tekshiruv</div>
                        <div>Shakl: {m.result.verification.shape}</div>
                        <div>Yuzasi: {fmt(m.result.verification.area, 3)}</div>
                        <div>Perimetr: {fmt(m.result.verification.perimeter, 3)}</div>
                        {m.result.verification.matches !== null && (
                          <div className={m.result.verification.matches ? 'text-emerald-300' : 'text-rose-300'}>
                            {m.result.verification.matches
                              ? 'AI javobiga mos'
                              : `Farq ${fmt(m.result.verification.diffPct ?? 0, 1)}%`}
                          </div>
                        )}
                        {m.result.payload.model && (
                          <Btn
                            className="mt-1"
                            onClick={() =>
                              sendToLab(
                                {
                                  kind: m.result!.payload.model!.kind,
                                  params: m.result!.payload.model!.params,
                                  planes: m.result!.payload.section ? [m.result!.payload.section] : [],
                                  title: 'Geometry AI modeli'
                                },
                                (p) => {
                                  if (p === 'lab') window.dispatchEvent(new CustomEvent('geonix:nav', { detail: 'lab' }));
                                }
                              )
                            }
                          >
                            3D laboratoriyada ochish
                          </Btn>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && <div className="text-[12px] text-slate-400">AI javob yozmoqda...</div>}
          {error && <div className="text-[12px] text-rose-300">{error}</div>}
          <div ref={bottomRef} />
        </div>
        <div className="mt-3 space-y-2 border-t border-white/[0.07] pt-3">
          {image && (
            <div className="flex items-center gap-2">
              <img src={image} alt="preview" className="h-14 rounded-lg" />
              <Btn onClick={() => setImage(null)}>O‘chir</Btn>
            </div>
          )}
          <div className="flex gap-2">
            <input
              className="flex-1 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[13px]"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="Masala yozing..."
            />
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImage} />
            <Btn onClick={() => fileRef.current?.click()}>Rasm</Btn>
            <Btn primary onClick={send} disabled={loading}>
              Yuborish
            </Btn>
          </div>
        </div>
      </Glass>
      <Glass className="overflow-hidden p-2">
        {previewItem ? (
          <Scene3D
            items={[
              {
                id: 'ai',
                solid: previewItem.solid,
                color: '#22d3ee',
                planeList: previewItem.plane
                  ? [{ plane: previewItem.plane, color: '#a78bfa', size: Math.max(4, previewItem.solid.radius + 1) }]
                  : [],
                showPlane: !!previewItem.plane,
                section: previewItem.sections
              }
            ]}
            view="free"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[12px] text-slate-500">
            AI javobi 3D model bilan birga shu yerda ko‘rinadi.
          </div>
        )}
      </Glass>
    </div>
  );
}
