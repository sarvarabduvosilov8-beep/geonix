import { Solid } from './solids';
import { V3, add, cross, dot, len, normalize, scale, sub } from './vec';
import { Plane } from './section';

/**
 * Line where two planes meet.
 * Returns one point on the line and a unit direction, or null for parallel planes.
 */
export function planePlaneLine(a: Plane, b: Plane): { point: V3; dir: V3 } | null {
  const dir = cross(a.n, b.n);
  const l = len(dir);
  if (l < 1e-8) return null;
  const d = scale(dir, 1 / l);
  // p = ((a.d * (b.n × d)) + (b.d * (d × a.n))) / |dir|
  const p = scale(
    add(scale(cross(b.n, d), a.d), scale(cross(d, a.n), b.d)),
    1 / l
  );
  return { point: p, dir: d };
}

function faceNormal(solid: Solid, face: number[]): V3 | null {
  const a = solid.vertices[face[0]];
  for (let i = 1; i < face.length - 1; i++) {
    const n = cross(sub(solid.vertices[face[i]], a), sub(solid.vertices[face[i + 1]], a));
    if (len(n) > 1e-9) return normalize(n);
  }
  return null;
}

/** Is a point (already on the face plane) inside the convex face polygon? */
function insideFace(solid: Solid, face: number[], n: V3, p: V3, eps = 1e-6): boolean {
  for (let i = 0; i < face.length; i++) {
    const a = solid.vertices[face[i]];
    const b = solid.vertices[face[(i + 1) % face.length]];
    const e = sub(b, a);
    if (len(e) < 1e-9) continue;
    if (dot(cross(e, sub(p, a)), n) < -eps) return false;
  }
  return true;
}

/**
 * The chord of a convex solid on a line: the part of the line inside the solid.
 * Each face plane gives one parameter; points inside the face are kept, then the
 * outermost pair is the chord.
 */
export function clipLineToSolid(solid: Solid, point: V3, dir: V3): { a: V3; b: V3; length: number } | null {
  const t: number[] = [];
  for (const face of solid.faces) {
    const n = faceNormal(solid, face);
    if (!n) continue;
    const denom = dot(n, dir);
    if (Math.abs(denom) < 1e-9) continue;
    const tt = dot(n, sub(solid.vertices[face[0]], point)) / denom;
    const hit = add(point, scale(dir, tt));
    // A point on a face boundary belongs to several faces; keep it anyway.
    if (insideFace(solid, face, n, hit, 1e-5)) t.push(tt);
  }
  if (t.length < 2) return null;
  const lo = Math.min(...t);
  const hi = Math.max(...t);
  if (hi - lo < 1e-6) return null;
  return { a: add(point, scale(dir, lo)), b: add(point, scale(dir, hi)), length: hi - lo };
}

export interface PlanePairLine {
  fromPlane: string;
  toPlane: string;
  a: V3;
  b: V3;
  length: number;
}

/** Real intersection segments of every visible plane pair, clipped to the solid. */
export function sectionIntersections(
  solid: Solid,
  planes: { id: string; plane: Plane; visible: boolean }[]
): PlanePairLine[] {
  const out: PlanePairLine[] = [];
  const active = planes.filter((p) => p.visible);
  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const line = planePlaneLine(active[i].plane, active[j].plane);
      if (!line) continue;
      const chord = clipLineToSolid(solid, line.point, line.dir);
      if (!chord) continue;
      out.push({
        fromPlane: active[i].id,
        toPlane: active[j].id,
        a: chord.a,
        b: chord.b,
        length: chord.length
      });
    }
  }
  return out;
}

/** Angles that describe a plane normal in the lab sliders. */
export function anglesFromNormal(n: V3): { theta: number; phi: number } {
  const theta = (Math.acos(Math.max(-1, Math.min(1, n[1]))) * 180) / Math.PI;
  let phi = (Math.atan2(n[2], n[0]) * 180) / Math.PI;
  if (phi < 0) phi += 360;
  return { theta, phi };
}

/** Point on a plane with the smallest distance to p. */
export function projectOnPlane(plane: Plane, p: V3): V3 {
  return sub(p, scale(plane.n, dot(plane.n, p) - plane.d));
}
