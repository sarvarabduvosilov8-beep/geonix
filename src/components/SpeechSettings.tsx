import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { getSettings, setSettings, subscribe, type SpeechState, type SpeechRate, type SpeechPitch } from '../lib/speech';

export default function SpeechSettings() {
  const [state, setState] = useState<SpeechState>(() => ({
    activeId: null,
    chunkIndex: 0,
    chunks: [],
    status: 'idle',
    voices: [],
    message: null,
  }));
  const [settings, setLocal] = useState(getSettings());

  useEffect(() => subscribe((s) => flushSync(() => setState(s))), []);

  useEffect(() => {
    setLocal(getSettings());
  }, [state.voices.length]);

  return (
    <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-300">
      <label className="flex items-center gap-1">
        Tezlik
        <select
          value={settings.rate}
          onChange={(e) => {
            const rate = e.target.value as SpeechRate;
            setSettings({ rate });
            setLocal((s) => ({ ...s, rate }));
          }}
          className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-[11px]"
        >
          {(['0.75', '1', '1.25', '1.5'] as SpeechRate[]).map((r) => (
            <option key={r} value={r}>{r}x</option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-1">
        Ohang
        <select
          value={settings.pitch}
          onChange={(e) => {
            const pitch = e.target.value as SpeechPitch;
            setSettings({ pitch });
            setLocal((s) => ({ ...s, pitch }));
          }}
          className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-[11px]"
        >
          <option value="low">Past</option>
          <option value="normal">Normal</option>
          <option value="high">Yuqori</option>
        </select>
      </label>
      <label className="flex min-w-0 items-center gap-1">
        Ovoz
        <select
          value={settings.voiceURI}
          onChange={(e) => {
            const voiceURI = e.target.value;
            setSettings({ voiceURI });
            setLocal((s) => ({ ...s, voiceURI }));
          }}
          className="max-w-[220px] rounded-md border border-white/10 bg-black/30 px-2 py-1 text-[11px]"
        >
          <option value="">Avtomatik</option>
          {state.voices.map((v) => (
            <option key={v.voiceURI} value={v.voiceURI}>
              {v.name} ({v.lang})
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
