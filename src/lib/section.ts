import { Solid } from './solids';
import { V3, dot, sub, cross, len, normalize, add, scale } from './vec';

export interface Plane {
  /** unit normal */
  n: V3;
  /** plane: n · x = d */
  d: number;
}

export function planeFromAngles(thetaDeg: number, phiDeg: number, offset: number): Plane {
  const t = (thetaDeg * Math.PI) / 180;
  const p = (phiDeg * Math.PI) / 180;
  const n = normalize([Math.sin(t) * Math.cos(p), Math.cos(t), Math.sin(t) * Math.sin(p)]);
  return { n, d: offset };
}

export function planeFromPoints(a: V3, b: V3, c: V3): Plane | null {
  const nrm = cross(sub(b, a), sub(c, a));
  const l = len(nrm);
  if (l < 1e-6) return null;
  const n = scale(nrm, 1 / l);
  return { n, d: dot(n, a) };
}

export function signedDistance(plane: Plane, p: V3): number {
  return dot(plane.n, p) - plane.d;
}

export interface SectionLoop {
  points: V3[];
  area: number;
  perimeter: number;
  centroid: V3;
  normal: V3;
  sides: number;
  sideLengths: number[];
}

const EPS = 1e-7;

/** Intersection of a convex planar polygon with a plane -> one segment (or a coplanar polygon). */
function cutFace(solid: Solid, face: number[], plane: Plane): Array<[V3, V3]> {
  const pts = face.map((i) => solid.vertices[i]);
  const dist = pts.map((p) => signedDistance(plane, p));
  const out: Array<[V3, V3]> = [];
  let coplanar = 0;
  for (const d of dist) if (Math.abs(d) < EPS) coplanar++;
  if (coplanar === pts.length) {
    // Whole face lies in the plane: use its boundary edges.
    for (let i = 0; i < pts.length; i++) out.push([pts[i], pts[(i + 1) % pts.length]]);
    return out;
  }
  const hits: V3[] = [];
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    const di = dist[i];
    const dj = dist[j];
    if (Math.abs(di) < EPS) {
      if (!hits.some((h) => len(sub(h, pts[i])) < 1e-6)) hits.push(pts[i]);
      continue;
    }
    if (Math.abs(dj) < EPS) continue;
    if ((di > 0) !== (dj > 0)) {
      const t = di / (di - dj);
      hits.push(add(pts[i], scale(sub(pts[j], pts[i]), t)));
    }
  }
  if (hits.length >= 2) {
    let best: [V3, V3] = [hits[0], hits[1]];
    let bestD = len(sub(hits[0], hits[1]));
    for (let i = 0; i < hits.length; i++)
      for (let j = i + 1; j < hits.length; j++) {
        const d = len(sub(hits[i], hits[j]));
        if (d > bestD) {
          bestD = d;
          best = [hits[i], hits[j]];
        }
      }
    if (bestD > 1e-6) out.push(best);
  }
  return out;
}

function newellNormal(points: V3[]): V3 {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const q = points[(i + 1) % points.length];
    nx += (p[1] - q[1]) * (p[2] + q[2]);
    ny += (p[2] - q[2]) * (p[0] + q[0]);
    nz += (p[0] - q[0]) * (p[1] + q[1]);
  }
  const v: V3 = [nx, ny, nz];
  return scale(v, 0.5);
}

function loopMetrics(points: V3[]): { area: number; perimeter: number; centroid: V3; normal: V3; sideLengths: number[] } {
  const areaVec = newellNormal(points);
  const area = len(areaVec);
  const normal = normalize(areaVec);
  let perimeter = 0;
  const sideLengths: number[] = [];
  for (let i = 0; i < points.length; i++) {
    const l = len(sub(points[(i + 1) % points.length], points[i]));
    perimeter += l;
    sideLengths.push(l);
  }
  // area-weighted centroid of the triangle fan around the first point
  let cx = 0, cy = 0, cz = 0, total = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[0], b = points[i], c = points[i + 1];
    const t = len(cross(sub(b, a), sub(c, a))) * 0.5;
    if (t < 1e-12) continue;
    total += t;
    cx += ((a[0] + b[0] + c[0]) / 3) * t;
    cy += ((a[1] + b[1] + c[1]) / 3) * t;
    cz += ((a[2] + b[2] + c[2]) / 3) * t;
  }
  const centroid: V3 = total > 0 ? [cx / total, cy / total, cz / total] : points[0];
  return { area, perimeter, centroid, normal, sideLengths };
}

/**
 * Real plane/solid intersection: every face is clipped by the plane, the
 * resulting segments are welded into closed loops, then each loop is
 * measured with the shoelace (Newell) formula in its own plane.
 */
export function computeSection(solid: Solid, plane: Plane): SectionLoop[] {
  const scaleRef = Math.max(1, solid.radius);
  const q = (p: V3) =>
    p.map((c) => Math.round(c / (1e-4 * scaleRef)).toString()).join(',');

  const points = new Map<string, V3>();
  const adj = new Map<string, Set<string>>();
  const addPoint = (p: V3) => {
    const k = q(p);
    if (!points.has(k)) points.set(k, p);
    return k;
  };
  const link = (a: string, b: string) => {
    if (a === b) return;
    if (!adj.has(a)) adj.set(a, new Set());
    if (!adj.has(b)) adj.set(b, new Set());
    adj.get(a)!.add(b);
    adj.get(b)!.add(a);
  };

  for (const face of solid.faces) {
    for (const [p1, p2] of cutFace(solid, face, plane)) {
      link(addPoint(p1), addPoint(p2));
    }
  }

  const usedEdges = new Set<string>();
  const edgeKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const loops: V3[][] = [];

  for (const start of adj.keys()) {
    for (const first of adj.get(start)!) {
      if (usedEdges.has(edgeKey(start, first))) continue;
      const loopKeys: string[] = [start];
      let prev = start;
      let cur = first;
      usedEdges.add(edgeKey(start, first));
      let guard = 0;
      while (cur !== start && guard++ < 5000) {
        loopKeys.push(cur);
        const nbrs = [...(adj.get(cur) ?? [])];
        let next: string | undefined = nbrs.find((n) => n !== prev && !usedEdges.has(edgeKey(cur, n)));
        if (!next) next = nbrs.find((n) => !usedEdges.has(edgeKey(cur, n)));
        if (!next) break;
        usedEdges.add(edgeKey(cur, next));
        prev = cur;
        cur = next;
      }
      if (cur === start && loopKeys.length >= 3) {
        loops.push(loopKeys.map((k) => points.get(k)!));
      }
    }
  }

  const out: SectionLoop[] = [];
  for (const pts of loops) {
    const m = loopMetrics(pts);
    if (m.area < 1e-6) continue;
    out.push({
      points: pts,
      area: m.area,
      perimeter: m.perimeter,
      centroid: m.centroid,
      normal: m.normal,
      sides: pts.length,
      sideLengths: m.sideLengths
    });
  }
  return out.sort((a, b) => b.area - a.area);
}

export interface Section2D {
  pts: [number, number][];
  u: V3;
  v: V3;
  centroid: V3;
  width: number;
  height: number;
}

export function projectSection(loop: SectionLoop): Section2D {
  const n = loop.normal;
  let u: V3 = Math.abs(n[1]) < 0.9 ? normalize(cross([0, 1, 0], n)) : normalize(cross([1, 0, 0], n));
  const v = normalize(cross(n, u));
  const pts = loop.points.map((p) => {
    const d = sub(p, loop.centroid);
    return [dot(d, u), dot(d, v)] as [number, number];
  });
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  return { pts, u, v, centroid: loop.centroid, width: maxX - minX, height: maxY - minY };
}

export type ViewAxis = 'true' | 'front' | 'side' | 'top';

/** Flatten section points onto a projection plane for front/side/top drawings. */
export function projectionPoints(loop: SectionLoop, axis: ViewAxis): [number, number][] {
  if (axis === 'true') return projectSection(loop).pts;
  return loop.points.map((p) => {
    if (axis === 'front') return [p[0], p[1]] as [number, number];
    if (axis === 'side') return [p[2], p[1]] as [number, number];
    return [p[0], p[2]] as [number, number];
  });
}

export interface SectionShapeInfo {
  name: string;
  regular: boolean;
  note: string;
}

export function describeSection(loop: SectionLoop, curve: boolean): SectionShapeInfo {
  const s = loop.sideLengths;
  const n = s.length;
  const maxSide = Math.max(...s);
  const minSide = Math.min(...s);
  const equal = maxSide - minSide < maxSide * 0.02;
  if (curve && n >= 20) return { name: 'Aylana / ellips', regular: true, note: 'Silliq jism kesimi' };
  if (n === 3) {
    if (equal) return { name: 'Teng tomonli uchburchak', regular: true, note: '3 ta teng qirra' };
    const sorted = [...s].sort((a, b) => a - b);
    const right = Math.abs(sorted[0] ** 2 + sorted[1] ** 2 - sorted[2] ** 2) < sorted[2] ** 2 * 0.02;
    const iso = Math.abs(sorted[0] - sorted[1]) < sorted[2] * 0.02 || Math.abs(sorted[1] - sorted[2]) < sorted[2] * 0.02;
    return {
      name: right ? 'To‘g‘ri burchakli uchburchak' : iso ? 'Teng yonli uchburchak' : 'Uchburchak',
      regular: false,
      note: '3 ta qirra'
    };
  }
  if (n === 4) {
    const pts = loop.points;
    const v: [number, number][] = [];
    for (let i = 0; i < 4; i++) {
      const a = sub(pts[(i + 1) % 4], pts[i]);
      const b = sub(pts[(i + 2) % 4], pts[(i + 1) % 4]);
      v.push([dot(a, b), len(a)]);
    }
    const rightAngles = v.every(([d]) => Math.abs(d) < 1e-6 + 1e-4 * Math.max(...s) ** 2);
    const square = rightAngles && equal;
    if (square) return { name: 'Kvadrat', regular: true, note: '4 ta teng qirra, 90°' };
    if (rightAngles) return { name: 'To‘g‘ri to‘rtburchak', regular: false, note: 'Barcha burchaklar 90°' };
    const par1 = Math.abs(s[0] - s[2]) < maxSide * 0.02 && Math.abs(s[1] - s[3]) < maxSide * 0.02;
    if (par1) return { name: 'Parallelogramm', regular: false, note: 'Qarama-qarshi qirralar teng' };
    return { name: 'To‘rtburchak / trapetsiya', regular: false, note: '4 ta qirra' };
  }
  if (n === 5) return { name: equal ? 'Muntazam beshburchak' : 'Beshburchak', regular: equal, note: '5 ta qirra' };
  if (n === 6) return { name: equal ? 'Muntazam oltiburchak' : 'Oltiburchak', regular: equal, note: '6 ta qirra' };
  return { name: `${n} burchakli kesim`, regular: equal, note: `${n} ta qirra` };
}
