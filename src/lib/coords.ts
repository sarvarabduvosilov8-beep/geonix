import { V3, cross, dot, len, normalize, scale, sub, add } from './vec';
import { Plane } from './section';

export interface VecLine {
  /** point on the line */
  p: V3;
  /** unit direction */
  d: V3;
}

export function distance(a: V3, b: V3): number {
  return len(sub(b, a));
}

export function midpoint(a: V3, b: V3): V3 {
  return scale(add(a, b), 0.5);
}

export function planeFromEquation(a: number, b: number, c: number, d: number): Plane | null {
  const n = [a, b, c] as V3;
  const l = len(n);
  if (l < 1e-9) return null;
  return { n: scale(n, 1 / l), d: d / l };
}

export function planeEquation(p: Plane): string {
  const sign = (v: number) => (v < -1e-9 ? ' − ' : ' + ');
  const num = (v: number) => (Math.abs(v) < 1e-9 ? '0' : Math.abs(v).toFixed(3));
  return `${num(p.n[0])}x${sign(p.n[1])}${num(p.n[1])}y${sign(p.n[2])}${num(p.n[2])}z = ${p.d.toFixed(3)}`;
}

export function pointPlaneDistance(p: Plane, point: V3): number {
  return Math.abs(dot(p.n, point) - p.d);
}

export function pointPlaneFoot(p: Plane, point: V3): V3 {
  return sub(point, scale(p.n, dot(p.n, point) - p.d));
}

/** Angle between planes in degrees (0…90), from their normals. */
export function planesAngle(a: Plane, b: Plane): number {
  const c = Math.abs(dot(a.n, b.n));
  return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
}

/** Angle between a line and a plane in degrees. */
export function linePlaneAngle(line: VecLine, p: Plane): number {
  const s = Math.abs(dot(normalize(line.d), p.n));
  return (Math.asin(Math.max(-1, Math.min(1, s))) * 180) / Math.PI;
}

export function linePlaneIntersection(line: VecLine, p: Plane): V3 | null {
  const denom = dot(p.n, line.d);
  if (Math.abs(denom) < 1e-9) return null;
  const t = (p.d - dot(p.n, line.p)) / denom;
  return add(line.p, scale(line.d, t));
}

export function pointLineDistance(point: V3, line: VecLine): number {
  const w = sub(point, line.p);
  return len(cross(w, normalize(line.d)));
}

/** Closest point of a line to the origin if it is expressed by two points. */
export function lineFromPoints(a: V3, b: V3): VecLine | null {
  const d = sub(b, a);
  if (len(d) < 1e-9) return null;
  return { p: a, d: normalize(d) };
}

/** Two lines: do they meet, and where? */
export function lineLinePoint(a: VecLine, b: VecLine, eps = 1e-6): V3 | null {
  const w = sub(a.p, b.p);
  const c = cross(a.d, b.d);
  const cc = dot(c, c);
  if (cc < eps) return null;
  const s = dot(cross(w, b.d), c) / cc;
  const p = add(a.p, scale(a.d, s));
  const q = add(b.p, scale(b.d, dot(cross(w, a.d), c) / cc * -1));
  return len(sub(p, q)) < 1e-4 ? p : null;
}

/** Check that a set of points is coplanar, and give the plane. */
export function planeThroughPoints(points: V3[]): Plane | null {
  if (points.length < 3) return null;
  const a = points[0];
  let normal: V3 | null = null;
  for (let i = 1; i < points.length - 1 && !normal; i++) {
    for (let j = i + 1; j < points.length && !normal; j++) {
      const c = cross(sub(points[i], a), sub(points[j], a));
      if (len(c) > 1e-7) normal = normalize(c);
    }
  }
  if (!normal) return null;
  const d = dot(normal, a);
  for (const p of points) if (Math.abs(dot(normal, p) - d) > 1e-4) return null;
  return { n: normal, d };
}

/** Signed volume of a closed triangle mesh (used for free-form extrusions). */
export function meshVolume(verts: V3[], faces: number[][]): number {
  let v = 0;
  for (const f of faces) {
    for (let i = 1; i < f.length - 1; i++) {
      const a = verts[f[0]];
      const b = verts[f[i]];
      const c = verts[f[i + 1]];
      v += dot(a, cross(b, c)) / 6;
    }
  }
  return Math.abs(v);
}

export function fmtPoint(p: V3, dec = 2): string {
  return `(${p[0].toFixed(dec)}; ${p[1].toFixed(dec)}; ${p[2].toFixed(dec)})`;
}
