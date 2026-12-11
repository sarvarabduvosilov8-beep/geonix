import { V3, sub, cross, dot, len, normalize, scale } from './vec';

export type SolidKind =
  | 'box'
  | 'prism'
  | 'pyramid'
  | 'cylinder'
  | 'cone'
  | 'sphere'
  | 'frustumCone'
  | 'frustumPyramid'
  | 'tetra'
  | 'octa'
  | 'dodeca'
  | 'icosa';

export interface Solid {
  kind: SolidKind;
  name: string;
  vertices: V3[];
  faces: number[][];
  edges: [number, number][];
  smooth: boolean;
  params: Record<string, number>;
  radius: number;
}

export interface ParamSpec {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  def: number;
  integer?: boolean;
}

export interface SolidSpec {
  kind: SolidKind;
  name: string;
  short: string;
  group: 'poly' | 'round' | 'platonic';
  params: ParamSpec[];
}

const TAU = Math.PI * 2;

function uniqueEdges(faces: number[][]): [number, number][] {
  const m = new Map<string, [number, number]>();
  for (const f of faces) {
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const key = `${lo}-${hi}`;
      if (!m.has(key)) m.set(key, [lo, hi]);
    }
  }
  return [...m.values()];
}

/** Only the sharp edges: neighbouring faces that differ by more than 10°. */
function creaseEdges(verts: V3[], faces: number[][], thresholdDeg = 10): [number, number][] {
  const normals = faces.map((f) => {
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < f.length; i++) {
      const a = verts[f[i]];
      const b = verts[f[(i + 1) % f.length]];
      nx += (a[1] - b[1]) * (a[2] + b[2]);
      ny += (a[2] - b[2]) * (a[0] + b[0]);
      nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    return normalize([nx, ny, nz]);
  });
  const map = new Map<string, { a: number; b: number; faces: number[] }>();
  faces.forEach((f, fi) => {
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const k = `${lo}-${hi}`;
      const e = map.get(k) ?? { a: lo, b: hi, faces: [] };
      e.faces.push(fi);
      map.set(k, e);
    }
  });
  const cosT = Math.cos((thresholdDeg * Math.PI) / 180);
  const out: [number, number][] = [];
  for (const e of map.values()) {
    if (e.faces.length < 2) {
      out.push([e.a, e.b]);
      continue;
    }
    if (Math.abs(dot(normals[e.faces[0]], normals[e.faces[1]])) < cosT) out.push([e.a, e.b]);
  }
  return out;
}

function makeSolid(
  kind: SolidKind,
  name: string,
  vertices: V3[],
  faces: number[][],
  params: Record<string, number>,
  smooth = false
): Solid {
  let radius = 0;
  for (const v of vertices) radius = Math.max(radius, len(v));
  return {
    kind,
    name,
    vertices,
    faces,
    edges: smooth ? creaseEdges(vertices, faces) : uniqueEdges(faces),
    smooth,
    params,
    radius
  };
}

/** Regular n-gon ring in the XZ plane at height y (increasing angle). */
function ring(n: number, R: number, y: number): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * TAU;
    out.push([R * Math.cos(t), y, R * Math.sin(t)]);
  }
  return out;
}

/** Circumradius of a regular n-gon with edge length a. */
export const circumRadius = (n: number, a: number): number => a / (2 * Math.sin(Math.PI / n));

/**
 * Convex hull faces from a vertex cloud.
 * Every candidate plane through 3 vertices is kept when all other vertices lie
 * on one side of it. Coplanar vertices are grouped and ordered around the
 * face normal, so triangulated faces merge into a single polygon.
 */
export function hullFaces(verts: V3[]): number[][] {
  const n = verts.length;
  const eps = 1e-6;
  const planes = new Map<string, { nrm: V3; d: number; pts: Set<number> }>();
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        let nrm = cross(sub(verts[j], verts[i]), sub(verts[k], verts[i]));
        const l = len(nrm);
        if (l < eps) continue;
        nrm = scale(nrm, 1 / l);
        let d = dot(nrm, verts[i]);
        let above = 0;
        let below = 0;
        for (let m = 0; m < n; m++) {
          const s = dot(nrm, verts[m]) - d;
          if (s > eps) above++;
          else if (s < -eps) below++;
        }
        if (above > 0 && below > 0) continue;
        if (above > 0) {
          nrm = scale(nrm, -1);
          d = -d;
        }
        // Normalise -0.0000 -> 0.0000 so coplanar triples share one key.
        const r4 = (v: number) => (Math.abs(v) < 5e-4 ? '0.0000' : v.toFixed(4));
        const key = `${nrm.map(r4).join(',')}|${r4(d)}`;
        let pl = planes.get(key);
        if (!pl) {
          pl = { nrm, d, pts: new Set<number>() };
          planes.set(key, pl);
        }
        for (let m = 0; m < n; m++) if (Math.abs(dot(nrm, verts[m]) - d) < 1e-4) pl.pts.add(m);
      }
    }
  }
  const faces: number[][] = [];
  for (const pl of planes.values()) {
    const idx = [...pl.pts];
    const loop = orderLoop(idx, verts, pl.nrm);
    if (loop.length >= 3) faces.push(loop);
  }
  return faces;
}

function orderLoop(idx: number[], verts: V3[], nrm: V3): number[] {
  const c: V3 = [0, 0, 0];
  for (const i of idx) {
    c[0] += verts[i][0] / idx.length;
    c[1] += verts[i][1] / idx.length;
    c[2] += verts[i][2] / idx.length;
  }
  const U = normalize(sub(verts[idx[0]], c));
  const W = cross(nrm, U);
  return [...idx].sort((a, b) => {
    const da = sub(verts[a], c);
    const db = sub(verts[b], c);
    return Math.atan2(dot(da, W), dot(da, U)) - Math.atan2(dot(db, W), dot(db, U));
  });
}

const PHI = (1 + Math.sqrt(5)) / 2;

function platonicVertices(kind: 'tetra' | 'octa' | 'dodeca' | 'icosa'): V3[] {
  const inv = 1 / PHI;
  switch (kind) {
    case 'tetra':
      return [
        [1, 1, 1],
        [1, -1, -1],
        [-1, 1, -1],
        [-1, -1, 1]
      ];
    case 'octa':
      return [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1]
      ];
    case 'icosa': {
      const out: V3[] = [];
      for (const s1 of [-1, 1])
        for (const s2 of [-1, 1]) {
          out.push([0, s1, s2 * PHI], [s1, s2 * PHI, 0], [s1 * PHI, 0, s2]);
        }
      return out;
    }
    case 'dodeca': {
      const out: V3[] = [];
      for (const s1 of [-1, 1])
        for (const s2 of [-1, 1])
          for (const s3 of [-1, 1]) out.push([s1, s2, s3]);
      for (const s1 of [-1, 1])
        for (const s2 of [-1, 1]) {
          out.push([0, s1 * inv, s2 * PHI], [s1 * inv, s2 * PHI, 0], [s1 * PHI, 0, s2 * inv]);
        }
      return out;
    }
  }
}

function buildPlatonic(kind: 'tetra' | 'octa' | 'dodeca' | 'icosa', a: number, name: string): Solid {
  const raw = platonicVertices(kind);
  let minEdge = Infinity;
  for (let i = 0; i < raw.length; i++)
    for (let j = i + 1; j < raw.length; j++) {
      const d = len(sub(raw[i], raw[j]));
      if (d < minEdge) minEdge = d;
    }
  const k = a / minEdge;
  const verts = raw.map((v) => scale(v, k) as V3);
  const faces = hullFaces(verts);
  return makeSolid(kind, name, verts, faces, { a });
}

function buildPrism(n: number, a: number, h: number, name: string, kind: SolidKind, smooth = false): Solid {
  n = Math.max(3, Math.round(n));
  const R = smooth ? a : circumRadius(n, a);
  const bottom = ring(n, R, -h / 2);
  const top = ring(n, R, h / 2);
  const verts = [...bottom, ...top];
  const faces: number[][] = [];
  faces.push(Array.from({ length: n }, (_, i) => i));
  faces.push(Array.from({ length: n }, (_, i) => 2 * n - 1 - i));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push([i, n + i, n + j, j]);
  }
  return makeSolid(kind, name, verts, faces, smooth ? { r: a, h } : { n, a, h }, smooth);
}

function buildPyramid(n: number, a: number, h: number, name: string, kind: SolidKind, smooth = false): Solid {
  n = Math.max(3, Math.round(n));
  const R = smooth ? a : circumRadius(n, a);
  const base = ring(n, R, -h / 2);
  const verts: V3[] = [...base, [0, h / 2, 0]];
  const faces: number[][] = [Array.from({ length: n }, (_, i) => i)];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push([j, i, n]);
  }
  return makeSolid(kind, name, verts, faces, smooth ? { r: a, h } : { n, a, h }, smooth);
}

function buildFrustum(
  n: number,
  r1: number,
  r2: number,
  h: number,
  name: string,
  kind: SolidKind,
  smooth: boolean
): Solid {
  n = Math.max(3, Math.round(n));
  const R1 = smooth ? r1 : circumRadius(n, r1);
  const R2 = smooth ? r2 : circumRadius(n, r2);
  const bottom = ring(n, R1, -h / 2);
  const top = ring(n, R2, h / 2);
  const verts = [...bottom, ...top];
  const faces: number[][] = [];
  faces.push(Array.from({ length: n }, (_, i) => i));
  faces.push(Array.from({ length: n }, (_, i) => 2 * n - 1 - i));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push([i, n + i, n + j, j]);
  }
  return makeSolid(kind, name, verts, faces, smooth ? { r1, r2, h } : { n, a1: r1, a2: r2, h }, smooth);
}

function buildSphere(r: number): Solid {
  const rings = 30;
  const segs = 60;
  const verts: V3[] = [[0, r, 0]];
  const idx = (i: number, j: number) => 1 + (i - 1) * segs + (j % segs);
  for (let i = 1; i < rings; i++) {
    const theta = (Math.PI * i) / rings;
    const y = r * Math.cos(theta);
    const rad = r * Math.sin(theta);
    for (let j = 0; j < segs; j++) {
      const phi = (TAU * j) / segs;
      verts.push([rad * Math.cos(phi), y, rad * Math.sin(phi)]);
    }
  }
  verts.push([0, -r, 0]);
  const south = verts.length - 1;
  const faces: number[][] = [];
  for (let j = 0; j < segs; j++) faces.push([0, idx(1, j), idx(1, j + 1)]);
  for (let i = 1; i < rings - 1; i++) {
    for (let j = 0; j < segs; j++) {
      const a = idx(i, j);
      const b = idx(i, j + 1);
      const c = idx(i + 1, j + 1);
      const d = idx(i + 1, j);
      faces.push([a, d, c]);
      faces.push([a, c, b]);
    }
  }
  for (let j = 0; j < segs; j++) faces.push([idx(rings - 1, j), south, idx(rings - 1, j + 1)]);
  return makeSolid('sphere', 'Shar', verts, faces, { r }, true);
}

export const SOLID_SPECS: SolidSpec[] = [
  {
    kind: 'box',
    name: 'Kub va parallelepiped',
    short: 'Parallelepiped',
    group: 'poly',
    params: [
      { key: 'a', label: 'Uzunlik a', min: 1, max: 12, step: 0.1, def: 4 },
      { key: 'b', label: 'Eni b', min: 1, max: 12, step: 0.1, def: 3 },
      { key: 'c', label: 'Balandlik c', min: 1, max: 12, step: 0.1, def: 5 }
    ]
  },
  {
    kind: 'prism',
    name: 'Muntazam prizma',
    short: 'Prizma',
    group: 'poly',
    params: [
      { key: 'n', label: 'Asos tomonlari n', min: 3, max: 12, step: 1, def: 6, integer: true },
      { key: 'a', label: 'Asos qirrasi a', min: 1, max: 10, step: 0.1, def: 3 },
      { key: 'h', label: 'Balandlik h', min: 1, max: 12, step: 0.1, def: 5 }
    ]
  },
  {
    kind: 'pyramid',
    name: 'Muntazam piramida',
    short: 'Piramida',
    group: 'poly',
    params: [
      { key: 'n', label: 'Asos tomonlari n', min: 3, max: 12, step: 1, def: 4, integer: true },
      { key: 'a', label: 'Asos qirrasi a', min: 1, max: 10, step: 0.1, def: 4 },
      { key: 'h', label: 'Balandlik h', min: 1, max: 12, step: 0.1, def: 5 }
    ]
  },
  {
    kind: 'cylinder',
    name: 'Silindr',
    short: 'Silindr',
    group: 'round',
    params: [
      { key: 'r', label: 'Asos radiusi r', min: 0.5, max: 6, step: 0.1, def: 2.5 },
      { key: 'h', label: 'Balandlik h', min: 1, max: 12, step: 0.1, def: 6 }
    ]
  },
  {
    kind: 'cone',
    name: 'Konus',
    short: 'Konus',
    group: 'round',
    params: [
      { key: 'r', label: 'Asos radiusi r', min: 0.5, max: 6, step: 0.1, def: 3 },
      { key: 'h', label: 'Balandlik h', min: 1, max: 12, step: 0.1, def: 6 }
    ]
  },
  {
    kind: 'sphere',
    name: 'Shar',
    short: 'Shar',
    group: 'round',
    params: [{ key: 'r', label: 'Radius r', min: 1, max: 6, step: 0.1, def: 3 }]
  },
  {
    kind: 'frustumCone',
    name: 'Kesik konus',
    short: 'Kesik konus',
    group: 'round',
    params: [
      { key: 'r1', label: 'Pastki radius r₁', min: 0.5, max: 6, step: 0.1, def: 3 },
      { key: 'r2', label: 'Yuqori radius r₂', min: 0.2, max: 5, step: 0.1, def: 1.5 },
      { key: 'h', label: 'Balandlik h', min: 1, max: 12, step: 0.1, def: 5 }
    ]
  },
  {
    kind: 'frustumPyramid',
    name: 'Kesik piramida',
    short: 'Kesik piramida',
    group: 'poly',
    params: [
      { key: 'n', label: 'Asos tomonlari n', min: 3, max: 10, step: 1, def: 4, integer: true },
      { key: 'a1', label: 'Pastki qirra a₁', min: 1, max: 10, step: 0.1, def: 5 },
      { key: 'a2', label: 'Yuqori qirra a₂', min: 0.5, max: 9, step: 0.1, def: 2.5 },
      { key: 'h', label: 'Balandlik h', min: 1, max: 12, step: 0.1, def: 5 }
    ]
  },
  {
    kind: 'tetra',
    name: 'Tetraedr',
    short: 'Tetraedr',
    group: 'platonic',
    params: [{ key: 'a', label: 'Qirra a', min: 1, max: 10, step: 0.1, def: 4 }]
  },
  {
    kind: 'octa',
    name: 'Oktaedr',
    short: 'Oktaedr',
    group: 'platonic',
    params: [{ key: 'a', label: 'Qirra a', min: 1, max: 10, step: 0.1, def: 4 }]
  },
  {
    kind: 'dodeca',
    name: 'Dodekaedr',
    short: 'Dodekaedr',
    group: 'platonic',
    params: [{ key: 'a', label: 'Qirra a', min: 1, max: 8, step: 0.1, def: 3 }]
  },
  {
    kind: 'icosa',
    name: 'Ikosaedr',
    short: 'Ikosaedr',
    group: 'platonic',
    params: [{ key: 'a', label: 'Qirra a', min: 1, max: 8, step: 0.1, def: 3 }]
  }
];

export function specOf(kind: SolidKind): SolidSpec {
  return SOLID_SPECS.find((s) => s.kind === kind) ?? SOLID_SPECS[0];
}

export function defaultParams(kind: SolidKind): Record<string, number> {
  const spec = specOf(kind);
  const out: Record<string, number> = {};
  for (const p of spec.params) out[p.key] = p.def;
  return out;
}

export function buildSolid(kind: SolidKind, params: Record<string, number>): Solid {
  const spec = specOf(kind);
  const get = (k: string, fallback = 1) => (Number.isFinite(params[k]) ? params[k] : fallback);
  switch (kind) {
    case 'box': {
      const a = get('a'), b = get('b'), c = get('c');
      const hx = a / 2, hy = c / 2, hz = b / 2;
      const verts: V3[] = [
        [-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz],
        [-hx, hy, -hz], [hx, hy, -hz], [hx, hy, hz], [-hx, hy, hz]
      ];
      const faces = [
        [3, 2, 1, 0],
        [4, 5, 6, 7],
        [0, 1, 5, 4],
        [1, 2, 6, 5],
        [2, 3, 7, 6],
        [3, 0, 4, 7]
      ];
      return makeSolid('box', 'Parallelepiped', verts, faces, { a, b, c });
    }
    case 'prism':
      return buildPrism(get('n', 6), get('a'), get('h'), 'Prizma', 'prism');
    case 'pyramid':
      return buildPyramid(get('n', 4), get('a'), get('h'), 'Piramida', 'pyramid');
    case 'cylinder':
      return buildPrism(96, get('r'), get('h'), 'Silindr', 'cylinder', true);
    case 'cone':
      return buildPyramid(96, get('r'), get('h'), 'Konus', 'cone', true);
    case 'sphere':
      return buildSphere(Math.max(0.1, get('r')));
    case 'frustumCone':
      return buildFrustum(96, get('r1'), Math.min(get('r2'), get('r1') * 0.98), get('h'), 'Kesik konus', 'frustumCone', true);
    case 'frustumPyramid':
      return buildFrustum(
        get('n', 4),
        get('a1'),
        Math.min(get('a2'), get('a1') * 0.98),
        get('h'),
        'Kesik piramida',
        'frustumPyramid',
        false
      );
    case 'tetra':
      return buildPlatonic('tetra', get('a'), 'Tetraedr');
    case 'octa':
      return buildPlatonic('octa', get('a'), 'Oktaedr');
    case 'dodeca':
      return buildPlatonic('dodeca', get('a'), 'Dodekaedr');
    case 'icosa':
      return buildPlatonic('icosa', get('a'), 'Ikosaedr');
    default:
      return buildSolid(specOf(kind).kind, defaultParams(kind));
  }
}
