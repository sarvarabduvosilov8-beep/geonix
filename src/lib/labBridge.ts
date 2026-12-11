import { SolidKind } from './solids';

export interface LabPlaneRequest {
  theta: number;
  phi: number;
  offset: number;
  color?: string;
}

export interface LabRequest {
  kind: SolidKind;
  params: Record<string, number>;
  planes: LabPlaneRequest[];
  title?: string;
}

const KEY = 'geonix.lab.request';

/** Hand a model built by the AI page (or any page) to the 3D laboratory. */
export function sendToLab(req: LabRequest, open?: (page: 'lab') => void) {
  try {
    localStorage.setItem(KEY, JSON.stringify(req));
  } catch {
    // storage can be blocked; the event below still carries the request
  }
  window.dispatchEvent(new CustomEvent<LabRequest>('geonix:lab', { detail: req }));
  open?.('lab');
}

export function readLabRequest(): LabRequest | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    localStorage.removeItem(KEY);
    const parsed = JSON.parse(raw) as LabRequest;
    if (!parsed || !parsed.kind || !parsed.params) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function onLabRequest(cb: (req: LabRequest) => void): () => void {
  const handler = (e: Event) => cb((e as CustomEvent<LabRequest>).detail);
  window.addEventListener('geonix:lab', handler);
  return () => window.removeEventListener('geonix:lab', handler);
}
