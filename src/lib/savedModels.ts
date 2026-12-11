import { SolidKind } from './solids';
import { CameraView } from '../components/Scene3D';
import { ViewAxis } from './section';
import { V3 } from './vec';

export interface LabSavedPlane {
  theta: number;
  phi: number;
  offset: number;
  color: string;
  visible: boolean;
  plot: boolean;
}

export interface LabSavedState {
  kind: SolidKind;
  params: Record<string, number>;
  planes: LabSavedPlane[];
  view: CameraView;
  ortho: boolean;
  showPlanes: boolean;
  showPlanesGlobal: boolean;
  showEdges: boolean;
  showVerts: boolean;
  separate: boolean;
  axis2d: ViewAxis;
  labels2d: boolean;
  selectedPlane: string | null;
  mode: 'angles' | 'points';
  picks: V3[];
  camera?: { position: [number, number, number]; target: [number, number, number]; zoom: number } | null;
}

export interface SavedModel {
  id: string;
  name: string;
  state: LabSavedState;
  source: 'local' | 'remote';
  created_at?: number;
  updated_at?: number;
}

const LOCAL_KEY = 'geonix.savedModels.v1';

export function loadLocalModels(): SavedModel[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.map((m: any) => ({ ...m, source: 'local' as const }));
  } catch {
    return [];
  }
}

export function saveLocalModels(models: SavedModel[]) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(models.map(({ source, ...rest }) => rest)));
  } catch {
    // ignore
  }
}

export async function fetchStudentModels(): Promise<SavedModel[]> {
  try {
    const res = await fetch('/api/student/models', { credentials: 'include' });
    if (!res.ok) return [];
    const data = await res.json();
    const out: SavedModel[] = [];
    for (const m of data.models || []) {
      const r = await fetch(`/api/student/models/${m.id}`, { credentials: 'include' });
      if (!r.ok) continue;
      const d = await r.json();
      out.push({ id: m.id, name: m.name, state: d.model.state, source: 'remote', created_at: m.created_at, updated_at: m.updated_at });
    }
    return out;
  } catch {
    return [];
  }
}

export async function createStudentModel(name: string, state: LabSavedState): Promise<SavedModel | null> {
  try {
    const res = await fetch('/api/student/models', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, state })
    });
    if (!res.ok) return null;
    const d = await res.json();
    return { id: d.id, name: d.name, state, source: 'remote', created_at: d.created_at, updated_at: d.updated_at };
  } catch {
    return null;
  }
}

export async function updateStudentModel(id: string, patch: { name?: string; state?: LabSavedState }) {
  try {
    await fetch(`/api/student/models/${id}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch)
    });
  } catch {
    // ignore
  }
}

export async function deleteStudentModel(id: string) {
  try {
    await fetch(`/api/student/models/${id}`, { method: 'DELETE', credentials: 'include' });
  } catch {
    // ignore
  }
}

export async function isStudentLoggedIn(): Promise<boolean> {
  try {
    const res = await fetch('/api/student/me', { credentials: 'include' });
    return res.ok;
  } catch {
    return false;
  }
}

export function encodeState(state: LabSavedState): string {
  const json = JSON.stringify(state);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64.replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}

export function decodeState(s: string): LabSavedState | null {
  try {
    const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + pad);
    const json = decodeURIComponent(escape(bin));
    const obj = JSON.parse(json);
    if (!obj || !obj.kind || !obj.params) return null;
    return obj as LabSavedState;
  } catch {
    return null;
  }
}
