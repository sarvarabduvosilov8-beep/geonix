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

export function stellatedDodecahedronGeometry(scale: number = 1): THREE.BufferGeometry {
  const GSD_VERTS = [
  [0.30901699437494745, 0.30901699437494745, 0.30901699437494745],
  [0.30901699437494745, 0.30901699437494745, -0.30901699437494745],
  [0.30901699437494745, -0.30901699437494745, 0.30901699437494745],
  [0.30901699437494745, -0.30901699437494745, -0.30901699437494745],
  [-0.30901699437494745, 0.30901699437494745, 0.30901699437494745],
  [-0.30901699437494745, 0.30901699437494745, -0.30901699437494745],
  [-0.30901699437494745, -0.30901699437494745, 0.30901699437494745],
  [-0.30901699437494745, -0.30901699437494745, -0.30901699437494745],
  [0.19098300562505255, 0.5, 0.0],
  [0.5, 0.0, 0.19098300562505255],
  [0.0, 0.19098300562505255, 0.5],
  [0.19098300562505255, -0.5, 0.0],
  [-0.5, 0.0, 0.19098300562505255],
  [0.0, 0.19098300562505255, -0.5],
  [-0.19098300562505255, 0.5, 0.0],
  [0.5, 0.0, -0.19098300562505255],
  [0.0, -0.19098300562505255, 0.5],
  [-0.19098300562505255, -0.5, 0.0],
  [-0.5, 0.0, -0.19098300562505255],
  [0.0, -0.19098300562505255, -0.5],
];
  const GSD_TRIS = [
  [0, 9, 16],
  [9, 2, 10],
  [2, 16, 0],
  [16, 10, 9],
  [10, 0, 2],
  [4, 12, 5],
  [12, 18, 14],
  [18, 5, 4],
  [5, 14, 12],
  [14, 4, 18],
  [2, 16, 17],
  [16, 6, 11],
  [6, 17, 2],
  [17, 11, 16],
  [11, 2, 6],
  [0, 8, 4],
  [8, 14, 10],
  [14, 4, 0],
  [4, 10, 8],
  [10, 0, 14],
  [1, 13, 3],
  [13, 19, 15],
  [19, 3, 1],
  [3, 15, 13],
  [15, 1, 19],
  [4, 10, 6],
  [10, 16, 12],
  [16, 6, 4],
  [6, 12, 10],
  [12, 4, 16],
  [6, 17, 18],
  [17, 7, 12],
  [7, 18, 6],
  [18, 12, 17],
  [12, 6, 7],
  [3, 19, 17],
  [19, 7, 11],
  [7, 17, 3],
  [17, 11, 19],
  [11, 3, 7],
  [2, 9, 3],
  [9, 15, 11],
  [15, 3, 2],
  [3, 11, 9],
  [11, 2, 15],
  [0, 8, 15],
  [8, 1, 9],
  [1, 15, 0],
  [15, 9, 8],
  [9, 0, 1],
  [5, 18, 19],
  [18, 7, 13],
  [7, 19, 5],
  [19, 13, 18],
  [13, 5, 7],
  [1, 8, 5],
  [8, 14, 13],
  [14, 5, 1],
  [5, 13, 8],
  [13, 1, 14],
];
  let radius = 0;
  for (const v of GSD_VERTS) radius = Math.max(radius, Math.hypot(v[0], v[1], v[2]));
  const s = radius > 0 ? scale / radius : 1;
  const pos: number[] = [];
  for (const v of GSD_VERTS) pos.push(v[0]*s, v[1]*s, v[2]*s);
  const idx: number[] = [];
  for (const t of GSD_TRIS) idx.push(t[0], t[1], t[2]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function addVertexSet(verts: THREE.Vector3[], base: number[], signMode: 'all' | 'yz' = 'all') {
  const [x, y, z] = base;
  const signs: number[][] = [];
  if (signMode === 'yz') {
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) signs.push([1, sy, sz]);
  } else {
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) signs.push([sx, sy, sz]);
  }
  for (const s of signs) {
    const v = [s[0] * x, s[1] * y, s[2] * z];
    for (let r = 0; r < 3; r++) {
      const rv = [v[(0 + r) % 3], v[(1 + r) % 3], v[(2 + r) % 3]];
      verts.push(new THREE.Vector3(rv[0], rv[1], rv[2]));
    }
  }
}

function dedupeVertices(verts: THREE.Vector3[]): THREE.Vector3[] {
  const seen = new Set<string>();
  const out: THREE.Vector3[] = [];
  for (const v of verts) {
    const key = `${v.x.toFixed(6)},${v.y.toFixed(6)},${v.z.toFixed(6)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(v);
  }
  return out;
}

function exactConvexFaces(verts: THREE.Vector3[]): THREE.BufferGeometry {
  const n = verts.length;
  const faceKeys = new Set<string>();
  const faces: number[][] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        const a = verts[i], b = verts[j], c = verts[k];
        const normal = new THREE.Vector3().crossVectors(b.clone().sub(a), c.clone().sub(a));
        if (normal.length() < 1e-12) continue;
        normal.normalize();
        const d = normal.dot(a);
        const idxs: number[] = [];
        let min = Infinity, max = -Infinity;
        for (let l = 0; l < n; l++) {
          const side = normal.dot(verts[l]) - d;
          if (side < min) min = side;
          if (side > max) max = side;
          if (Math.abs(side) < 1e-5) idxs.push(l);
        }
        if (idxs.length < 3) continue;
        if (max > 1e-5 && min < -1e-5) continue;
        const key = [...idxs].sort((p, q) => p - q).join(',');
        if (faceKeys.has(key)) continue;
        faceKeys.add(key);
        faces.push(idxs);
      }
    }
  }
  const pos: number[] = [];
  for (const v of verts) pos.push(v.x, v.y, v.z);
  const idx: number[] = [];
  for (const face of faces) {
    const center = new THREE.Vector3();
    for (const vi of face) center.add(verts[vi]);
    center.divideScalar(face.length);
    const normal = new THREE.Vector3();
    for (let i = 0; i < face.length; i++) {
      const a = verts[face[i]];
      const b = verts[face[(i + 1) % face.length]];
      normal.x += (a.y - b.y) * (a.z + b.z);
      normal.y += (a.z - b.z) * (a.x + b.x);
      normal.z += (a.x - b.x) * (a.y + b.y);
    }
    normal.normalize();
    const e1 = verts[face[0]].clone().sub(center);
    if (e1.length() < 1e-12) continue;
    e1.normalize();
    const e2 = new THREE.Vector3().crossVectors(normal, e1).normalize();
    const ordered = [...face].sort((pa, pb) => {
      const va = verts[pa].clone().sub(center);
      const vb = verts[pb].clone().sub(center);
      const aang = Math.atan2(va.dot(e2), va.dot(e1));
      const bang = Math.atan2(vb.dot(e2), vb.dot(e1));
      return aang - bang;
    });
    for (let i = 1; i < ordered.length - 1; i++) {
      idx.push(ordered[0], ordered[i], ordered[i + 1]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function truncatedIcosahedronGeometry(scale: number = 1, _t: number = 1 / 3): THREE.BufferGeometry {
  const phi = (1 + Math.sqrt(5)) / 2;
  const verts: THREE.Vector3[] = [];
  addVertexSet(verts, [0, 1, 3 * phi], 'yz');
  addVertexSet(verts, [1, 2 + phi, 2 * phi], 'all');
  addVertexSet(verts, [2, 1 + 2 * phi, phi], 'all');
  const unique = dedupeVertices(verts);
  let radius = 0;
  for (const v of unique) radius = Math.max(radius, v.length());
  const scaled = unique.map(v => v.clone().multiplyScalar(scale / radius));
  return exactConvexFaces(scaled);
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
  return exactConvexFaces(verts);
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
