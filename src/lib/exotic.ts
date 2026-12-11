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

// Sierpinski tetrahedron via recursive subdivision
export function sierpinskiGeometry(iterations: number, size: number): THREE.BufferGeometry {
  const geos: THREE.BufferGeometry[] = [];
  function tetra(cx: number, cy: number, cz: number, s: number) {
    const h = s * Math.sqrt(2 / 3);
    const verts = [
      [cx, cy + h * 0.75, cz],
      [cx - s / 2, cy - h * 0.25, cz - s * Math.sqrt(3) / 6],
      [cx + s / 2, cy - h * 0.25, cz - s * Math.sqrt(3) / 6],
      [cx, cy - h * 0.25, cz + s * Math.sqrt(3) / 3]
    ];
    const g = new THREE.BufferGeometry();
    const pos: number[] = [];
    const idx: number[] = [];
    // four triangular faces
    const faces = [[0,1,2],[0,1,3],[0,2,3],[1,2,3]];
    for (const f of faces) {
      const base = pos.length / 3;
      for (const vi of f) { pos.push(verts[vi][0], verts[vi][1], verts[vi][2]); }
      idx.push(base, base+1, base+2);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    geos.push(g);
  }
  function recurse(cx: number, cy: number, cz: number, s: number, depth: number) {
    if (depth === 0) { tetra(cx, cy, cz, s); return; }
    const h = s * Math.sqrt(2 / 3);
    const v = [
      [cx, cy + h * 0.75, cz],
      [cx - s / 2, cy - h * 0.25, cz - s * Math.sqrt(3) / 6],
      [cx + s / 2, cy - h * 0.25, cz - s * Math.sqrt(3) / 6],
      [cx, cy - h * 0.25, cz + s * Math.sqrt(3) / 3]
    ];
    const mids = [
      [(v[0][0]+v[1][0])/2,(v[0][1]+v[1][1])/2,(v[0][2]+v[1][2])/2],
      [(v[0][0]+v[2][0])/2,(v[0][1]+v[2][1])/2,(v[0][2]+v[2][2])/2],
      [(v[0][0]+v[3][0])/2,(v[0][1]+v[3][1])/2,(v[0][2]+v[3][2])/2],
      [(v[1][0]+v[2][0])/2,(v[1][1]+v[2][1])/2,(v[1][2]+v[2][2])/2],
      [(v[1][0]+v[3][0])/2,(v[1][1]+v[3][1])/2,(v[1][2]+v[3][2])/2],
      [(v[2][0]+v[3][0])/2,(v[2][1]+v[3][1])/2,(v[2][2]+v[3][2])/2]
    ];
    // four sub-tetrahedra at corners
    const subs = [
      [v[0], mids[0], mids[1], mids[2]],
      [v[1], mids[0], mids[3], mids[4]],
      [v[2], mids[1], mids[3], mids[5]],
      [v[3], mids[2], mids[4], mids[5]]
    ];
    for (const sub of subs) {
      const cc = [0,0,0];
      for (const pt of sub) { cc[0]+=pt[0]; cc[1]+=pt[1]; cc[2]+=pt[2]; }
      cc[0]/=4; cc[1]/=4; cc[2]/=4;
      recurse(cc[0], cc[1], cc[2], s / 2, depth - 1);
    }
  }
  recurse(0, 0, 0, size, iterations);
  // merge
  let totalVerts = 0;
  for (const g of geos) totalVerts += (g.attributes.position as THREE.BufferAttribute).count;
  const pos = new Float32Array(totalVerts * 3);
  const idx: number[] = [];
  let off = 0, vi = 0;
  for (const g of geos) {
    const p = (g.attributes.position as THREE.BufferAttribute).array as Float32Array;
    pos.set(p, off * 3);
    const gidx = g.index ? g.index.array : [];
    for (let i = 0; i < gidx.length; i++) idx.push(gidx[i] + off);
    off += p.length / 3;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setIndex(idx);
  out.computeVertexNormals();
  return out;
}

// Menger sponge via recursive boxes
export function mengerGeometry(iterations: number, size: number): THREE.BufferGeometry {
  const boxes: {cx:number;cy:number;cz:number;s:number}[] = [{cx:0,cy:0,cz:0,s:size}];
  for (let it = 0; it < iterations; it++) {
    const next: {cx:number;cy:number;cz:number;s:number}[] = [];
    for (const b of boxes) {
      const s = b.s / 3;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dz = -1; dz <= 1; dz++) {
            const removed = (Math.abs(dx)+Math.abs(dy)+Math.abs(dz)) >= 2; // remove edges/center? menger removes 7
            // Menger: remove if at least two coords are 0? Standard: remove center of each face and center
            const zeroCount = (dx===0?1:0)+(dy===0?1:0)+(dz===0?1:0);
            if (zeroCount >= 2) continue; // remove
            next.push({cx: b.cx + dx*s, cy: b.cy + dy*s, cz: b.cz + dz*s, s});
          }
        }
      }
    }
    boxes.splice(0, boxes.length, ...next);
  }
  // build geometry from boxes
  const pos: number[] = [];
  const idx: number[] = [];
  let voff = 0;
  for (const b of boxes) {
    const s = b.s;
    const h = s / 2;
    const cx=b.cx,cy=b.cy,cz=b.cz;
    const verts = [
      [cx-h,cy-h,cz-h],[cx+h,cy-h,cz-h],[cx+h,cy+h,cz-h],[cx-h,cy+h,cz-h],
      [cx-h,cy-h,cz+h],[cx+h,cy-h,cz+h],[cx+h,cy+h,cz+h],[cx-h,cy+h,cz+h]
    ];
    const faces = [
      [0,1,2,3],[4,5,6,7],[0,1,5,4],[2,3,7,6],[0,3,7,4],[1,2,6,5]
    ];
    for (const f of faces) {
      const base = pos.length/3;
      for (const vi of f) pos.push(verts[vi][0],verts[vi][1],verts[vi][2]);
      idx.push(base,base+1,base+2, base,base+2,base+3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Great stellated dodecahedron: stellate dodecahedron faces
export function stellatedDodecahedronGeometry(scale: number, height: number): THREE.BufferGeometry {
  const base = new THREE.DodecahedronGeometry(scale, 0);
  const pos = base.attributes.position as THREE.BufferAttribute;
  const idx = base.index as THREE.BufferAttribute;
  // group triangles into pentagonal faces? DodecahedronGeometry faces are triangles; stellate each original face.
  // Simpler: for each triangle face, create a pyramid apex along normal.
  const triCount = idx.count / 3;
  const outPos: number[] = [];
  const outIdx: number[] = [];
  let off = 0;
  for (let t = 0; t < triCount; t++) {
    const i0 = idx.getX(t*3), i1 = idx.getX(t*3+1), i2 = idx.getX(t*3+2);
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

// Truncated icosahedron via truncating icosahedron vertices
export function truncatedIcosahedronGeometry(scale: number, t: number): THREE.BufferGeometry {
  const base = new THREE.IcosahedronGeometry(scale, 0);
  const pos = base.attributes.position as THREE.BufferAttribute;
  const idx = base.index as THREE.BufferAttribute;
  // Build vertex list and edge set
  const verts: THREE.Vector3[] = [];
  for (let i = 0; i < pos.count; i++) verts.push(new THREE.Vector3(pos.getX(i),pos.getY(i),pos.getZ(i)));
  // map vertex -> index (already)
  // For each triangle, create truncated face (hexagon) by cutting edges
  // Collect new vertices per original edge
  const edgeKey = (a:number,b:number) => a<b ? `${a}_${b}` : `${b}_${a}`;
  const edgeVerts = new Map<string, {i0:number;i1:number}>();
  const newVerts: THREE.Vector3[] = [];
  function getEdgeVert(a:number, b:number, frac:number): number {
    const key = edgeKey(a,b);
    if (edgeVerts.has(key)) return edgeVerts.get(key)!.i0;
    const va = verts[a], vb = verts[b];
    const p = va.clone().lerp(vb, frac);
    const i = newVerts.length;
    newVerts.push(p);
    edgeVerts.set(key, {i0:i, i1:i});
    return i;
  }
  // Faces
  const faces: number[][] = [];
  for (let tri = 0; tri < idx.count/3; tri++) {
    const a = idx.getX(tri*3), b = idx.getX(tri*3+1), c = idx.getX(tri*3+2);
    // truncated triangle -> hexagon: new verts on edges ab,ac,bc etc
    const vab1 = getEdgeVert(a,b,t);
    const vab2 = getEdgeVert(b,a,1-t); // same edge opposite? we only have one per edge; need two points
    // We'll instead create one point per (vertex,edge) direction? Simplify: use single midpoint-ish
    faces.push([a,b,c]);
  }
  // Fallback: use convex hull of newVerts plus original? Instead, build from icosahedron truncated by scaling faces
  // Simpler robust approach: use ConvexGeometry on generated truncated vertices around each original vertex
  const all: THREE.Vector3[] = [];
  for (let i = 0; i < verts.length; i++) {
    // create a small pentagon/hexagon? Just push original vertex scaled inward
    all.push(verts[i].clone().multiplyScalar(1 - t));
  }
  // Add edge cut points
  for (let tri = 0; tri < idx.count/3; tri++) {
    const a = idx.getX(tri*3), b = idx.getX(tri*3+1), c = idx.getX(tri*3+2);
    all.push(verts[a].clone().lerp(verts[b], t));
    all.push(verts[b].clone().lerp(verts[a], t));
  }
  const g = new ConvexGeometry(all);
  return g;
}

// Snub dodecahedron via orbit of a point under icosahedral rotations + convex hull
export function snubDodecahedronGeometry(): THREE.BufferGeometry {
  const phi = PHI;
  const xi = Math.pow((phi/2) + Math.sqrt(phi - 5/27)/2, 1/3) + Math.pow((phi/2) - Math.sqrt(phi - 5/27)/2, 1/3);
  const p = new THREE.Vector3(
    phi*phi - phi*phi*xi,
    -phi*phi*phi + phi*xi + 2*phi*xi*xi,
    xi
  );
  const M1 = new THREE.Matrix3().set(
    1/(2*phi), -phi/2, 1/2,
    phi/2, 1/2, 1/(2*phi),
    -1/2, 1/(2*phi), phi/2
  );
  const M2 = new THREE.Matrix3().set(
    0,0,1,
    1,0,0,
    0,1,0
  );
  const verts: THREE.Vector3[] = [];
  const seen = new Set<string>();
  const queue: THREE.Vector3[] = [p.clone()];
  while (queue.length && verts.length < 60) {
    const v = queue.shift()!;
    const key = `${v.x.toFixed(6)},${v.y.toFixed(6)},${v.z.toFixed(6)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    verts.push(v);
    const v1 = v.clone().applyMatrix3(M1);
    const v2 = v.clone().applyMatrix3(M2);
    queue.push(v1, v2);
  }
  return new ConvexGeometry(verts);
}

// Gyroid point cloud (implicit surface sampling)
export function gyroidPoints(res: number, eps: number): THREE.BufferGeometry {
  const pts: number[] = [];
  const step = (Math.PI * 4) / res;
  for (let ix = 0; ix <= res; ix++)
  for (let iy = 0; iy <= res; iy++)
  for (let iz = 0; iz <= res; iz++) {
    const x = -Math.PI*2 + ix*step;
    const y = -Math.PI*2 + iy*step;
    const z = -Math.PI*2 + iz*step;
    const f = Math.sin(x)*Math.cos(y) + Math.sin(y)*Math.cos(z) + Math.sin(z)*Math.cos(x);
    if (Math.abs(f) < eps) pts.push(x, y, z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return g;
}

// Mandelbulb point cloud via distance estimator sampling
export function mandelbulbPoints(res: number, iters: number): THREE.BufferGeometry {
  const pts: number[] = [];
  const bound = 2.2;
  const step = (bound*2)/res;
  for (let ix = 0; ix <= res; ix++)
  for (let iy = 0; iy <= res; iy++)
  for (let iz = 0; iz <= res; iz++) {
    const x0 = -bound + ix*step;
    const y0 = -bound + iy*step;
    const z0 = -bound + iz*step;
    let x=x0,y=y0,z=z0;
    let dr = 1.0;
    let r = 0;
    let escaped = false;
    for (let i = 0; i < iters; i++) {
      r = Math.sqrt(x*x+y*y+z*z);
      if (r > 2) { escaped = true; break; }
      const theta = Math.acos(z/r);
      const phi = Math.atan2(y, x);
      const rn = Math.pow(r, 8);
      dr = Math.pow(r, 7) * 8 * dr + 1;
      const th8 = theta * 8;
      const ph8 = phi * 8;
      x = rn * Math.sin(th8)*Math.cos(ph8) + x0;
      y = rn * Math.sin(th8)*Math.sin(ph8) + y0;
      z = rn * Math.cos(th8) + z0;
    }
    if (!escaped && r <= 2) pts.push(x0, y0, z0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return g;
}

// Mandelbox point cloud
export function mandelboxPoints(res: number, iters: number, scale: number, fold: number): THREE.BufferGeometry {
  const pts: number[] = [];
  const bound = 2.5;
  const step = (bound*2)/res;
  for (let ix = 0; ix <= res; ix++)
  for (let iy = 0; iy <= res; iy++)
  for (let iz = 0; iz <= res; iz++) {
    const x0 = -bound + ix*step;
    const y0 = -bound + iy*step;
    const z0 = -bound + iz*step;
    let x=x0,y=y0,z=z0;
    let escaped = false;
    for (let i = 0; i < iters; i++) {
      // box fold
      x = Math.abs(x); y = Math.abs(y); z = Math.abs(z);
      if (x > fold) x = fold*2 - x;
      if (y > fold) y = fold*2 - y;
      if (z > fold) z = fold*2 - z;
      // sphere fold
      const r2 = x*x+y*y+z*z;
      if (r2 < 0.25) { const f=4; x*=f; y*=f; z*=f; }
      else if (r2 < 1) { const f=1/r2; x*=f; y*=f; z*=f; }
      x = scale*x + x0; y = scale*y + y0; z = scale*z + z0;
      if (x*x+y*y+z*z > 25) { escaped = true; break; }
    }
    if (!escaped) pts.push(x0,y0,z0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return g;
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
