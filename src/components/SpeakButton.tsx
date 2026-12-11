import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { hasVoices, speak, stop, subscribe, type SpeechState } from '../lib/speech';

export default function SpeakButton({ id, text, className }: { id: string; text: string; className?: string }) {
  const [state, setState] = useState<SpeechState>(() => ({
    activeId: null,
    chunkIndex: 0,
    chunks: [],
    status: 'idle',
    voices: [],
    message: null,
  }));

  useEffect(() => subscribe((s) => flushSync(() => setState(s))), []);

  const active = state.activeId === id && state.status === 'speaking';

  if (state.voices.length === 0) {
    return (
      <p className="mt-1 text-[11px] text-amber-300">
        {state.message || 'Ovoz topilmadi.'}
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={() => (active ? stop() : speak(id, text))}
      className={
        className ||
        'mt-1 inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11.5px] text-slate-200 hover:bg-white/[0.08]'
      }
    >
      {active ? 'To‘xtatish' : 'Ovozli o‘qish'}
    </button>
  );
}
