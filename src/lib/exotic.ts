import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';

const PHI = (1 + Math.sqrt(5)) / 2;

export interface ExoticParams {
  [key: string]: number;
}

export function paramSurface(
  uMin: number, uMax: number, vMin: number, vMax: number,
  uSteps: number, vSteps: number,
  fn: (u: number, v: number) => [number, number, number],
  closedU = false, closedV = false
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const grid: number[][] = [];
  for (let i = 0; i <= uSteps; i++) {
    const row: number[] = [];
    for (let j = 0; j <= vSteps; j++) {
      const u = uMin + (uMax - uMin) * (i / uSteps);
      const v = vMin + (vMax - vMin) * (j / vSteps);
      const [x, y, z] = fn(u, v);
      positions.push(x, y, z);
      row.push(positions.length / 3 - 1);
    }
    grid.push(row);
  }
  for (let i = 0; i < uSteps; i++) {
    for (let j = 0; j < vSteps; j++) {
      const a = grid[i][j];
      const b = grid[i + 1][j];
      const c = grid[i + 1][j + 1];
      const d = grid[i][j + 1];
      indices.push(a, b, c);
      indices.push(a, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function torusGeometry(R: number, r: number, uSteps: number, vSteps: number) {
  return paramSurface(0, Math.PI * 2, 0, Math.PI * 2, uSteps, vSteps, (u, v) => {
    return [(R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)];
  }, true, true);
}

export function mobiusGeometry(R: number, w: number, uSteps: number, vSteps: number) {
  return paramSurface(0, Math.PI * 2, -w, w, uSteps, vSteps, (u, v) => {
    const x = (R + v * Math.cos(u / 2)) * Math.cos(u);
    const y = (R + v * Math.cos(u / 2)) * Math.sin(u);
    const z = v * Math.sin(u / 2);
    return [x, y, z];
  });
}

export function kleinGeometry(R: number, uSteps: number, vSteps: number) {
  return paramSurface(0, Math.PI * 2, 0, Math.PI * 2, uSteps, vSteps, (u, v) => {
    const x = (R + Math.cos(u / 2) * Math.sin(v) - Math.sin(u / 2) * Math.sin(2 * v)) * Math.cos(u);
    const y = (R + Math.cos(u / 2) * Math.sin(v) - Math.sin(u / 2) * Math.sin(2 * v)) * Math.sin(u);
    const z = Math.sin(u / 2) * Math.sin(v) + Math.cos(u / 2) * Math.sin(2 * v);
    return [x, y, z];
  });
}

export function romanGeometry(r: number, uSteps: number, vSteps: number) {
  return paramSurface(0, Math.PI, 0, Math.PI / 2, uSteps, vSteps, (u, v) => {
    const x = r * r * Math.sin(2 * u) * Math.cos(v) * Math.cos(v);
    const y = r * r * Math.sin(u) * Math.sin(2 * v);
    const z = r * r * Math.cos(u) * Math.sin(2 * v);
    return [x, y, z];
  });
}

export function boyGeometry(uSteps: number, vSteps: number) {
  return paramSurface(-Math.PI / 2, Math.PI / 2, 0, Math.PI, uSteps, vSteps, (u, v) => {
    const A = Math.sqrt(2);
    const denom = 2 - A * Math.sin(3 * u) * Math.sin(2 * v);
    const x = (A * Math.cos(2 * u) * Math.cos(v) * Math.cos(v) + Math.cos(u) * Math.sin(2 * v)) / denom;
    const y = (A * Math.sin(2 * u) * Math.cos(v) * Math.cos(v) + Math.cos(u) * Math.sin(2 * v)) / denom;
    const z = (3 * Math.cos(v) * Math.cos(v)) / denom;
    return [x, y, z];
  });
}

export function enneperGeometry(uSteps: number, vSteps: number, scale: number) {
  return paramSurface(-2, 2, -2, 2, uSteps, vSteps, (u, v) => {
    const x = scale * (u - (u * u * u) / 3 + u * v * v);
    const y = scale * (v - (v * v * v) / 3 + v * u * u);
    const z = scale * (u * u - v * v);
    return [x, y, z];
  });
}

export function diniGeometry(a: number, b: number, uSteps: number, vSteps: number) {
  return paramSurface(0, Math.PI * 4, 0.01, 2, uSteps, vSteps, (u, v) => {
    const x = a * Math.cos(u) * Math.sin(v);
    const y = a * Math.sin(u) * Math.sin(v);
    const z = a * (Math.cos(v) + Math.log(Math.tan(v / 2))) + b * u;
    return [x, y, z];
  });
}

export function helicoidGeometry(R: number, turns: number, uSteps: number, vSteps: number) {
  return paramSurface(-R, R, 0, Math.PI * 2 * turns, uSteps, vSteps, (u, v) => {
    const x = u * Math.cos(v);
    const y = u * Math.sin(v);
    const z = v * 0.5;
    return [x, y, z];
  });
}

export function catenoidGeometry(a: number, uSteps: number, vSteps: number) {
  return paramSurface(-2, 2, 0, Math.PI * 2, uSteps, vSteps, (u, v) => {
    const cosh = (Math.exp(u / a) + Math.exp(-u / a)) / 2;
    const x = a * cosh * Math.cos(v);
    const y = a * cosh * Math.sin(v);
    const z = u;
    return [x, y, z];
  });
}

export function stellatedDodecahedronGeometry(scale: number, height: number): THREE.BufferGeometry {
  const base = new THREE.DodecahedronGeometry(scale, 0);
  const pos = base.attributes.position as THREE.BufferAttribute;
  const idx = base.index as THREE.BufferAttribute | null;
  const triCount = idx ? idx.count / 3 : pos.count / 3;
  const outPos: number[] = [];
  const outIdx: number[] = [];
  for (let t = 0; t < triCount; t++) {
    const i0 = idx ? idx.getX(t*3) : t*3;
    const i1 = idx ? idx.getX(t*3+1) : t*3+1;
    const i2 = idx ? idx.getX(t*3+2) : t*3+2;
    const a = new THREE.Vector3(pos.getX(i0),pos.getY(i0),pos.getZ(i0));
    const b = new THREE.Vector3(pos.getX(i1),pos.getY(i1),pos.getZ(i1));
    const c = new THREE.Vector3(pos.getX(i2),pos.getY(i2),pos.getZ(i2));
    const center = a.clone().add(b).add(c).divideScalar(3);
    const n = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a)).normalize();
    const apex = center.clone().add(n.multiplyScalar(height));
    const baseIdx = outPos.length/3;
    outPos.push(a.x,a.y,a.z, b.x,b.y,b.z, c.x,c.y,c.z, apex.x,apex.y,apex.z);
    outIdx.push(baseIdx,baseIdx+1,baseIdx+3, baseIdx+1,baseIdx+2,baseIdx+3, baseIdx+2,baseIdx,baseIdx+3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(outPos,3));
  g.setIndex(outIdx);
  g.computeVertexNormals();
  return g;
}

export function truncatedIcosahedronGeometry(scale: number, t: number): THREE.BufferGeometry {
  const base = new THREE.IcosahedronGeometry(scale, 0);
  const pos = base.attributes.position as THREE.BufferAttribute;
  const idx = base.index as THREE.BufferAttribute | null;
  const verts: THREE.Vector3[] = [];
  for (let i = 0; i < pos.count; i++) verts.push(new THREE.Vector3(pos.getX(i),pos.getY(i),pos.getZ(i)));
  const all: THREE.Vector3[] = [];
  for (let i = 0; i < verts.length; i++) all.push(verts[i].clone().multiplyScalar(1 - t));
  const triCount = idx ? idx.count / 3 : pos.count / 3;
  for (let tri = 0; tri < triCount; tri++) {
    const a = idx ? idx.getX(tri*3) : tri*3;
    const b = idx ? idx.getX(tri*3+1) : tri*3+1;
    const c = idx ? idx.getX(tri*3+2) : tri*3+2;
    all.push(verts[a].clone().lerp(verts[b], t));
    all.push(verts[b].clone().lerp(verts[a], t));
  }
  return new ConvexGeometry(all);
}

export function snubDodecahedronGeometry(): THREE.BufferGeometry {
  const PHI = (1 + Math.sqrt(5)) / 2;
  const xi = Math.pow((PHI/2) + Math.sqrt(PHI - 5/27)/2, 1/3) + Math.pow((PHI/2) - Math.sqrt(PHI - 5/27)/2, 1/3);
  const p = new THREE.Vector3(
    PHI*PHI - PHI*PHI*xi,
    -PHI*PHI*PHI + PHI*xi + 2*PHI*xi*xi,
    xi
  );
  const M1 = new THREE.Matrix3().set(
    1/(2*PHI), -PHI/2, 1/2,
    PHI/2, 1/2, 1/(2*PHI),
    -1/2, 1/(2*PHI), PHI/2
  );
  const M2 = new THREE.Matrix3().set(0,0,1, 1,0,0, 0,1,0);
  const verts: THREE.Vector3[] = [];
  const seen = new Set<string>();
  const queue: THREE.Vector3[] = [p.clone()];
  while (queue.length && verts.length < 60) {
    const v = queue.shift()!;
    const key = `${v.x.toFixed(6)},${v.y.toFixed(6)},${v.z.toFixed(6)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    verts.push(v);
    queue.push(v.clone().applyMatrix3(M1), v.clone().applyMatrix3(M2));
  }
  return new ConvexGeometry(verts);
}

// Area/volume helpers
export function meshSurfaceArea(g: THREE.BufferGeometry): number {
  const pos = g.attributes.position as THREE.BufferAttribute;
  const idx = g.index;
  let area = 0;
  const get = (i:number) => new THREE.Vector3(pos.getX(i),pos.getY(i),pos.getZ(i));
  const triCount = idx ? idx.count/3 : pos.count/3;
  for (let t=0;t<triCount;t++) {
    const a = idx ? get(idx.getX(t*3)) : get(t*3);
    const b = idx ? get(idx.getX(t*3+1)) : get(t*3+1);
    const c = idx ? get(idx.getX(t*3+2)) : get(t*3+2);
    const ab = b.clone().sub(a);
    const ac = c.clone().sub(a);
    area += ab.cross(ac).length() * 0.5;
  }
  return area;
}

export function meshVolume(g: THREE.BufferGeometry): number {
  const pos = g.attributes.position as THREE.BufferAttribute;
  const idx = g.index;
  let vol = 0;
  const get = (i:number) => new THREE.Vector3(pos.getX(i),pos.getY(i),pos.getZ(i));
  const triCount = idx ? idx.count/3 : pos.count/3;
  for (let t=0;t<triCount;t++) {
    const a = idx ? get(idx.getX(t*3)) : get(t*3);
    const b = idx ? get(idx.getX(t*3+1)) : get(t*3+1);
    const c = idx ? get(idx.getX(t*3+2)) : get(t*3+2);
    vol += a.dot(b.cross(c)) / 6;
  }
  return Math.abs(vol);
}
