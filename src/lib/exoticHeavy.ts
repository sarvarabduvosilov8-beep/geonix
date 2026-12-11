import * as THREE from 'three';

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
  let totalVerts = 0;
  for (const g of geos) totalVerts += (g.attributes.position as THREE.BufferAttribute).count;
  const pos = new Float32Array(totalVerts * 3);
  const idx: number[] = [];
  let off = 0;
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

export function mengerGeometry(iterations: number, size: number): THREE.BufferGeometry {
  const boxes: {cx:number;cy:number;cz:number;s:number}[] = [{cx:0,cy:0,cz:0,s:size}];
  for (let it = 0; it < iterations; it++) {
    const next: {cx:number;cy:number;cz:number;s:number}[] = [];
    for (const b of boxes) {
      const s = b.s / 3;
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dz = -1; dz <= 1; dz++) {
            const zeroCount = (dx===0?1:0)+(dy===0?1:0)+(dz===0?1:0);
            if (zeroCount >= 2) continue;
            next.push({cx: b.cx + dx*s, cy: b.cy + dy*s, cz: b.cz + dz*s, s});
          }
        }
      }
    }
    boxes.splice(0, boxes.length, ...next);
  }
  const pos: number[] = [];
  const idx: number[] = [];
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
      x = Math.abs(x); y = Math.abs(y); z = Math.abs(z);
      if (x > fold) x = fold*2 - x;
      if (y > fold) y = fold*2 - y;
      if (z > fold) z = fold*2 - z;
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