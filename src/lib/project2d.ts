import { Solid } from './solids';
import { V3, add, sub } from './vec';

export type ProjView = 'front' | 'side' | 'top';

export interface View2D {
  view: ProjView;
  label: string;
  /** outer silhouette in plane coordinates (x right, y up) */
  outline: [number, number][];
  /** projected sharp edges */
  edges: [[number, number], [number, number]][];
  width: number;
  height: number;
  minX: number;
  minY: number;
}

export function projectPoint(p: V3, view: ProjView): [number, number] {
  if (view === 'front') return [p[0], p[1]];
  if (view === 'side') return [p[2], p[1]];
  return [p[0], p[2]];
}

/** Andrew monotone chain, counter-clockwise. */
export function hull2D(points: [number, number][]): [number, number][] {
  const pts = [...points].sort((a, b) => (a[0] === b[0] ? a[1] - b[1] : a[0] - b[0]));
  const cross = (o: [number, number], a: [number, number], b: [number, number]) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: [number, number][] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: [number, number][] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

/** True orthographic drawing of a solid: silhouette plus projected sharp edges. */
export function projectSolid(solid: Solid, view: ProjView): View2D {
  const flat = solid.vertices.map((v) => projectPoint(v, view));
  const outline = hull2D(flat);
  const seen = new Set<string>();
  const edges: [[number, number], [number, number]][] = [];
  for (const [i, j] of solid.edges) {
    const a = projectPoint(solid.vertices[i], view);
    const b = projectPoint(solid.vertices[j], view);
    const key =
      a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1])
        ? `${a[0].toFixed(4)},${a[1].toFixed(4)}|${b[0].toFixed(4)},${b[1].toFixed(4)}`
        : `${b[0].toFixed(4)},${b[1].toFixed(4)}|${a[0].toFixed(4)},${b[1].toFixed(4)}`;
    if (seen.has(key)) continue;
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6) continue;
    seen.add(key);
    edges.push([a, b]);
  }
  const xs = flat.map((p) => p[0]);
  const ys = flat.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return {
    view,
    label: view === 'front' ? 'Old ko‘rinish' : view === 'side' ? 'Yon ko‘rinish' : 'Yuqori ko‘rinish',
    outline,
    edges,
    width: maxX - minX,
    height: maxY - minY,
    minX,
    minY
  };
}

/** Build a prism or pyramid from a 2D polygon (x, z), centred on the origin. */
export function shapeFromProfile(
  profile: [number, number][],
  height: number,
  mode: 'prism' | 'pyramid'
): Solid | null {
  if (profile.length < 3) return null;
  const hull = hull2D(profile);
  if (hull.length < 3) return null;
  let cx = 0;
  let cz = 0;
  for (const [x, z] of hull) {
    cx += x / hull.length;
    cz += z / hull.length;
  }
  const base: V3[] = hull.map(([x, z]) => [x - cx, -height / 2, z - cz]);
  let verts: V3[] = [];
  const faces: number[][] = [];
  const n = base.length;
  if (mode === 'prism') {
    const top: V3[] = base.map(([x, , z]) => [x, height / 2, z]);
    verts = [...base, ...top];
    faces.push(Array.from({ length: n }, (_, i) => n - 1 - i));
    faces.push(Array.from({ length: n }, (_, i) => n + i));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      faces.push([i, j, n + j, n + i]);
    }
  } else {
    verts = [...base, [0, height / 2, 0]];
    faces.push(Array.from({ length: n }, (_, i) => n - 1 - i));
    for (let i = 0; i < n; i++) faces.push([i, (i + 1) % n, n]);
  }
  let radius = 0;
  for (const v of verts) radius = Math.max(radius, Math.hypot(v[0], v[1], v[2]));
  const edges: [number, number][] = [];
  const seen = new Set<string>();
  for (const f of faces) {
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      const k = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (!seen.has(k)) {
        seen.add(k);
        edges.push([Math.min(a, b), Math.max(a, b)]);
      }
    }
  }
  return {
    kind: 'prism',
    name: mode === 'prism' ? '2D shakldan prizma' : '2D shakldan piramida',
    vertices: verts,
    faces,
    edges,
    smooth: false,
    params: { a: 0, n: 0, h: height },
    radius
  };
}

/** Shoelace area of a 2D polygon. */
export function polygonArea(points: [number, number][]): number {
  let s = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(s) / 2;
}

export function polygonPerimeter(points: [number, number][]): number {
  let s = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    s += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return s;
}

/** Centroid of the projected outline, used by labels. */
export function centroidOfPoints(points: [number, number][]): [number, number] {
  let x = 0;
  let y = 0;
  for (const p of points) {
    x += p[0] / points.length;
    y += p[1] / points.length;
  }
  return [x, y];
}

export function translateSolid(solid: Solid, offset: V3): Solid {
  return { ...solid, vertices: solid.vertices.map((v) => add(v, offset)) };
}

export function solidSize(solid: Solid): V3 {
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity;
  for (const v of solid.vertices) {
    minX = Math.min(minX, v[0]);
    maxX = Math.max(maxX, v[0]);
    minY = Math.min(minY, v[1]);
    maxY = Math.max(maxY, v[1]);
    minZ = Math.min(minZ, v[2]);
    maxZ = Math.max(maxZ, v[2]);
  }
  return [maxX - minX, maxY - minY, maxZ - minZ];
}

export function diagonalOfSolid(solid: Solid): number {
  const s = solidSize(solid);
  return Math.hypot(s[0], s[1], s[2]);
}

export function edgeLength(solid: Solid, e: [number, number]): number {
  return Math.hypot(...sub(solid.vertices[e[1]], solid.vertices[e[0]]));
}
