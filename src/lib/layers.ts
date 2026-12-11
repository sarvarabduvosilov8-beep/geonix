import { Solid } from './solids';
import { SectionLoop, computeSection } from './section';
import { V3, add, dot, normalize, scale } from './vec';

export type SliceAxis = 'x' | 'y' | 'z' | 'custom';

export interface SliceLayer {
  index: number;
  /** plane offset along the normal */
  from: number;
  to: number;
  mid: number;
  /** cross-section area at the middle of the slab */
  area: number;
  /** volume of this slab, Simpson estimate from three section areas */
  volume: number;
  loops: SectionLoop[];
  /** height of the layer in the solid's own units */
  thickness: number;
}

export interface SliceResult {
  normal: V3;
  axis: SliceAxis;
  layers: SliceLayer[];
  min: number;
  max: number;
  totalVolume: number;
  /** average of the Riemann sum and trapezoid estimate */
  approxVolume: number;
  thickness: number;
}

export const AXIS_NORMAL: Record<Exclude<SliceAxis, 'custom'>, V3> = {
  x: [1, 0, 0],
  y: [0, 1, 0],
  z: [0, 0, 1]
};

function extent(solid: Solid, n: V3): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of solid.vertices) {
    const d = dot(n, v);
    lo = Math.min(lo, d);
    hi = Math.max(hi, d);
  }
  return [lo, hi];
}

/**
 * Cut a solid into horizontal (or arbitrary parallel) slabs and measure each one.
 * Volume per slab uses Simpson's rule with the real section areas at the slab
 * ends and middle, so the sum converges to the exact volume as count grows.
 */
export function sliceSolid(solid: Solid, axis: SliceAxis, count: number, customNormal?: V3): SliceResult {
  const normal = axis === 'custom' ? normalize(customNormal ?? [0, 1, 0]) : AXIS_NORMAL[axis];
  const n = Math.max(1, Math.min(80, Math.round(count)));
  const [lo, hi] = extent(solid, normal);
  // Small inset avoids sections exactly on a flat face returning a coplanar face.
  const span = hi - lo;
  const dz = span / n;
  const pad = Math.min(dz * 0.001, 1e-6);
  const layers: SliceLayer[] = [];
  let total = 0;

  for (let i = 0; i < n; i++) {
    const from = lo + i * dz + pad;
    const to = lo + (i + 1) * dz - pad;
    const mid = (from + to) / 2;
    const loops = computeSection(solid, { n: normal, d: mid });
    const area = loops.reduce((s, l) => s + l.area, 0);
    const a0 = computeSection(solid, { n: normal, d: from + pad }).reduce((s, l) => s + l.area, 0);
    const a1 = computeSection(solid, { n: normal, d: to - pad }).reduce((s, l) => s + l.area, 0);
    const volume = ((to - from) / 6) * (a0 + 4 * area + a1);
    total += volume;
    layers.push({ index: i, from, to, mid, area, volume, loops, thickness: to - from });
  }

  return {
    normal,
    axis,
    layers,
    min: lo,
    max: hi,
    totalVolume: total,
    approxVolume: total,
    thickness: dz
  };
}

/** Triangle positions of the slab that lies between two planes along the normal. */
export function extrudeLoops(loops: SectionLoop[], normal: V3, d0: number, d1: number): number[] {
  const n = normalize(normal);
  const pos: number[] = [];
  const push = (p: V3) => pos.push(p[0], p[1], p[2]);
  for (const loop of loops) {
    const lift = (p: V3, d: number) => add(p, scale(n, d - dot(n, p)));
    const base = loop.points.map((p) => lift(p, d0));
    const top = loop.points.map((p) => lift(p, d1));
    // fan caps
    const cb = scale(base.reduce((s, p) => add(s, p), [0, 0, 0] as V3), 1 / base.length);
    const ct = scale(top.reduce((s, p) => add(s, p), [0, 0, 0] as V3), 1 / top.length);
    for (let i = 0; i < base.length; i++) {
      const j = (i + 1) % base.length;
      push(cb); push(base[j]); push(base[i]);
      push(ct); push(top[i]); push(top[j]);
      push(base[i]); push(base[j]); push(top[j]);
      push(base[i]); push(top[j]); push(top[i]);
    }
  }
  return pos;
}
