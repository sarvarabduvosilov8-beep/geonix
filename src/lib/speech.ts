export type SpeechRate = '0.75' | '1' | '1.25' | '1.5';
export type SpeechPitch = 'low' | 'normal' | 'high';

export interface SpeechSettings {
  rate: SpeechRate;
  pitch: SpeechPitch;
  voiceURI: string;
}

export interface SpeechState {
  activeId: string | null;
  chunkIndex: number;
  chunks: string[];
  status: 'idle' | 'speaking';
  voices: SpeechSynthesisVoice[];
  message: string | null;
}

const STORAGE_KEY = 'geonix.tts.settings.v1';
const DEFAULT_SETTINGS: SpeechSettings = { rate: '1', pitch: 'normal', voiceURI: '' };

let settings: SpeechSettings = loadSettings();
let voices: SpeechSynthesisVoice[] = [];
let activeId: string | null = null;
let chunks: string[] = [];
let chunkIndex = 0;
let status: 'idle' | 'speaking' = 'idle';
let message: string | null = null;
let runId = 0;
const listeners = new Set<(s: SpeechState) => void>();

function loadSettings(): SpeechSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      rate: (['0.75', '1', '1.25', '1.5'].includes(parsed.rate) ? parsed.rate : '1') as SpeechRate,
      pitch: (['low', 'normal', 'high'].includes(parsed.pitch) ? parsed.pitch : 'normal') as SpeechPitch,
      voiceURI: typeof parsed.voiceURI === 'string' ? parsed.voiceURI : '',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {}
}

function emit() {
  const snap: SpeechState = {
    activeId,
    chunkIndex,
    chunks: [...chunks],
    status,
    voices: [...voices],
    message,
  };
  listeners.forEach((fn) => fn(snap));
}

function rateNumber(r: SpeechRate): number {
  return Number(r);
}

function pitchNumber(p: SpeechPitch): number {
  if (p === 'low') return 0.8;
  if (p === 'high') return 1.2;
  return 1;
}

export function subscribe(fn: (s: SpeechState) => void): () => void {
  listeners.add(fn);
  fn({
    activeId,
    chunkIndex,
    chunks: [...chunks],
    status,
    voices: [...voices],
    message,
  });
  return () => listeners.delete(fn);
}

export function getSettings(): SpeechSettings {
  return { ...settings };
}

export function setSettings(next: Partial<SpeechSettings>) {
  settings = { ...settings, ...next };
  saveSettings();
  emit();
}

export function splitSentences(text: string): string[] {
  const src = String(text || '').trim();
  if (!src) return [];
  const parts = src.split(/(?<=[.!?…])\s+|\n+/u);
  const out: string[] = [];
  for (const p of parts) {
    const t = p.trim();
    if (!t) continue;
    if (t.length > 260) {
      const chunks = t.match(/.{1,240}(?:\s|$)/g) || [t];
      for (const c of chunks) {
        const ct = c.trim();
        if (ct) out.push(ct);
      }
    } else {
      out.push(t);
    }
  }
  return out;
}

function pickVoice(list: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!list.length) return null;
  const uz = list.filter((v) => /^uz/i.test(v.lang) || /uzbek/i.test(v.name));
  if (uz.length) {
    const preferred = uz.find((v) => /uz-UZ/i.test(v.lang)) || uz[0];
    return preferred;
  }
  const sorted = [...list].sort((a, b) => a.lang.localeCompare(b.lang));
  return sorted[0];
}

function selectedVoice(): SpeechSynthesisVoice | null {
  if (settings.voiceURI) {
    const found = voices.find((v) => v.voiceURI === settings.voiceURI);
    if (found) return found;
  }
  return pickVoice(voices);
}

function refreshVoices() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  voices = window.speechSynthesis.getVoices();
  if (!voices.length) {
    message = 'Bu qurilmada ovoz topilmadi. Boshqa brauzer yoki qurilmada sinab ko‘ring.';
  } else {
    message = null;
  }
  emit();
}

export function hasVoices(): boolean {
  return voices.length > 0;
}

export function stop() {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
  runId++;
  activeId = null;
  chunks = [];
  chunkIndex = 0;
  status = 'idle';
  emit();
}

export function speak(id: string, text: string) {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    message = 'Bu brauzer ovozli o‘qishni qo‘llab-quvvatlamaydi.';
    emit();
    return;
  }
  refreshVoices();
  if (!voices.length) {
    message = 'Bu qurilmada ovoz topilmadi. Boshqa brauzer yoki qurilmada sinab ko‘ring.';
    emit();
    return;
  }
  const parts = splitSentences(text);
  if (!parts.length) return;

  stop();
  runId++;
  const thisRun = runId;
  activeId = id;
  chunks = parts;
  chunkIndex = 0;
  status = 'speaking';
  message = null;
  emit();

  const voice = selectedVoice();
  let i = 0;

  const speakNext = () => {
    if (runId !== thisRun || activeId !== id) return;
    if (i >= parts.length) {
      activeId = null;
      chunks = [];
      chunkIndex = 0;
      status = 'idle';
      emit();
      return;
    }
    chunkIndex = i;
    emit();
    const u = new SpeechSynthesisUtterance(parts[i]);
    u.lang = voice?.lang || 'uz-UZ';
    if (voice) u.voice = voice;
    u.rate = rateNumber(settings.rate);
    u.pitch = pitchNumber(settings.pitch);
    u.onend = () => {
      if (runId !== thisRun) return;
      i += 1;
      speakNext();
    };
    u.onerror = () => {
      if (runId !== thisRun) return;
      i += 1;
      speakNext();
    };
    window.speechSynthesis.speak(u);
  };

  speakNext();
}

if (typeof window !== 'undefined') {
  if (window.speechSynthesis) {
    refreshVoices();
    window.speechSynthesis.onvoiceschanged = () => refreshVoices();
  }
}
