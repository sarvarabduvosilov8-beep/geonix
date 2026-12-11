import React, { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { createNoise3D } from 'simplex-noise';

const noise3D = createNoise3D();

type Shape = 'gyroid' | 'sierpinski' | 'menger' | 'mandelbulb' | 'clifford' | 'hyperbolic' | 'minimal';

function buildGeometry(shape: Shape, params: any): THREE.BufferGeometry {
  switch (shape) {
    case 'gyroid': return buildGyroid(params);
    case 'sierpinski': return buildSierpinski(params);
    case 'menger': return buildMenger(params);
    case 'mandelbulb': return buildMandelbulb(params);
    case 'clifford': return buildClifford(params);
    case 'hyperbolic': return buildHyperbolic(params);
    case 'minimal': return buildMinimal(params);
    default: return new THREE.BoxGeometry();
  }
}

function buildGyroid({ res = 40, scale = 1, threshold = 0 }: any) {
  const size = 2 * Math.PI;
  const n = res;
  const positions: number[] = [];
  const step = size / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < n; k++) {
        const x = (i / n - 0.5) * size * scale;
        const y = (j / n - 0.5) * size * scale;
        const z = (k / n - 0.5) * size * scale;
        const v = Math.sin(x) * Math.cos(y) + Math.sin(y) * Math.cos(z) + Math.sin(z) * Math.cos(x);
        if (Math.abs(v - threshold) < 0.15) {
          positions.push(x, y, z);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geo;
}

function buildSierpinski({ depth = 3, size = 2 }: any) {
  const geo = new THREE.BufferGeometry();
  const verts: number[] = [];
  const idx: number[] = [];
  const s = size;
  const tet = (cx: number, cy: number, cz: number, side: number, d: number) => {
    if (d <= 0) {
      const h = side * Math.sqrt(2 / 3);
      const r = side / Math.sqrt(3);
      const pts = [
        [cx, cy + h * 2 / 3, cz],
        [cx - r, cy - h / 3, cz + side / 2],
        [cx + r, cy - h / 3, cz + side / 2],
        [cx, cy - h / 3, cz - side]
      ];
      const base = verts.length / 3;
      for (const p of pts) verts.push(...p);
      idx.push(base, base + 1, base + 2, base, base + 1, base + 3, base, base + 2, base + 3, base + 1, base + 2, base + 3);
      return;
    }
    const half = side / 2;
    const h = half * Math.sqrt(2 / 3);
    tet(cx, cy + h * 2 / 3, cz, half, d - 1);
    tet(cx - half / Math.sqrt(3), cy - h / 3, cz + half / 2, half, d - 1);
    tet(cx + half / Math.sqrt(3), cy - h / 3, cz + half / 2, half, d - 1);
    tet(cx, cy - h / 3, cz - half, half, d - 1);
  };
  tet(0, 0, 0, s, depth);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function buildMenger({ depth = 2, size = 2 }: any) {
  const geo = new THREE.BufferGeometry();
  const boxes: { x: number; y: number; z: number; s: number }[] = [];
  const recurse = (cx: number, cy: number, cz: number, s: number, d: number) => {
    if (d <= 0) { boxes.push({ x: cx, y: cy, z: cz, s }); return; }
    const t = s / 3;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        for (let k = -1; k <= 1; k++) {
          const zeros = (i === 0 ? 1 : 0) + (j === 0 ? 1 : 0) + (k === 0 ? 1 : 0);
          if (zeros >= 2) continue;
          recurse(cx + i * t, cy + j * t, cz + k * t, t, d - 1);
        }
      }
    }
  };
  recurse(0, 0, 0, size, depth);
  const positions: number[] = [];
  const indices: number[] = [];
  let vBase = 0;
  for (const b of boxes) {
    const g = new THREE.BoxGeometry(b.s, b.s, b.s);
    const pos = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i) + b.x, pos.getY(i) + b.y, pos.getZ(i) + b.z);
    }
    const ind = g.index!;
    for (let i = 0; i < ind.count; i++) indices.push(ind.getX(i) + vBase);
    vBase += pos.count;
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildMandelbulb({ power = 8, iterations = 6, res = 48 }: any) {
  const n = res;
  const size = 2.5;
  const positions: number[] = [];
  const step = (size * 2) / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < n; k++) {
        const x = -size + i * step;
        const y = -size + j * step;
        const z = -size + k * step;
        let zx = x, zy = y, zz = z;
        let dr = 1, r = 0;
        let escaped = false;
        for (let it = 0; it < iterations; it++) {
          r = Math.sqrt(zx * zx + zy * zy + zz * zz);
          if (r > 2) { escaped = true; break; }
          const theta = Math.acos(Math.max(-1, Math.min(1, zz / (r || 1))));
          const phi = Math.atan2(zy, zx);
          dr = Math.pow(r, power - 1) * power * dr + 1;
          const rp = Math.pow(r, power);
          zx = rp * Math.sin(theta * power) * Math.cos(phi * power) + x;
          zy = rp * Math.sin(theta * power) * Math.sin(phi * power) + y;
          zz = rp * Math.cos(theta * power) + z;
        }
        if (!escaped && r < 2) {
          positions.push(x, y, z);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geo;
}

function buildClifford({ a = 1.7, b = 1.7, c = 0.6, d = 1.2, n = 80000 }: any) {
  const positions: number[] = [];
  let x = 0.1, y = 0, z = 0;
  for (let i = 0; i < n; i++) {
    const nx = Math.sin(a * y) + c * Math.cos(a * x);
    const ny = Math.sin(b * x) + d * Math.cos(b * y);
    const nz = Math.sin(c * z) + a * Math.cos(d * x);
    x = nx; y = ny; z = nz;
    positions.push(x * 0.5, y * 0.5, z * 0.5);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geo;
}

function buildHyperbolic({ k = 1, res = 40 }: any) {
  const n = res;
  const positions: number[] = [];
  const indices: number[] = [];
  const R = 1.5;
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= n; j++) {
      const u = (i / n - 0.5) * Math.PI * 1.5;
      const v = (j / n) * Math.PI * 2;
      const denom = Math.cosh(v);
      const x = (Math.cos(u) / denom) * R;
      const y = (Math.sin(u) / denom) * R;
      const z = Math.tanh(v) * R * k;
      positions.push(x, y, z);
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const a = i * (n + 1) + j;
      const b = a + 1;
      const c = a + (n + 1);
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildMinimal({ type = 'catenoid', res = 40 }: any) {
  const n = res;
  const positions: number[] = [];
  const indices: number[] = [];
  const R = 1.2;
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= n; j++) {
      const u = (i / n - 0.5) * Math.PI * 1.6;
      const v = (j / n) * Math.PI * 2;
      let x, y, z;
      if (type === 'catenoid') {
        const c = Math.cosh(u);
        x = R * Math.cos(v) / c;
        y = R * Math.sin(v) / c;
        z = R * u;
      } else {
        const a = 0.5;
        x = (a * Math.cosh(u) * Math.cos(v)) / (Math.cosh(u) * Math.cosh(u) - Math.sin(v) * Math.sin(v));
        y = (a * Math.cosh(u) * Math.sin(v)) / (Math.cosh(u) * Math.cosh(u) - Math.sin(v) * Math.sin(v));
        z = (a * Math.sinh(u)) / (Math.cosh(u) * Math.cosh(u) - Math.sin(v) * Math.sin(v));
      }
      positions.push(x, y, z);
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const a = i * (n + 1) + j;
      const b = a + 1;
      const c = a + (n + 1);
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const SHAPES: { id: Shape; label: string; desc: string }[] = [
  { id: 'gyroid', label: 'Gyroid', desc: 'Minimal sirt — TPMS' },
  { id: 'sierpinski', label: 'Sierpinski', desc: 'Fraktal tetraedr' },
  { id: 'menger', label: 'Menger', desc: 'Menger kub' },
  { id: 'mandelbulb', label: 'Mandelbulb', desc: '3D Mandelbrot' },
  { id: 'clifford', label: 'Clifford', desc: 'Attractor nuqtalar' },
  { id: 'hyperbolic', label: 'Giperbolik', desc: 'Pseudosfera' },
  { id: 'minimal', label: 'Minimal', desc: 'Katenoid / Enneper' }
];

export default function ExoticGeometry() {
  const [shape, setShape] = useState<Shape>('gyroid');
  const [params, setParams] = useState<any>({ res: 36, scale: 1, threshold: 0, depth: 2, size: 2, power: 8, iterations: 6, a: 1.7, b: 1.7, c: 0.6, d: 1.2, n: 60000, type: 'catenoid', k: 1 });
  const [color, setColor] = useState('#22d3ee');
  const [wire, setWire] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [busy, setBusy] = useState(false);
  const [geo, setGeo] = useState<THREE.BufferGeometry | null>(null);

  const generate = () => {
    setBusy(true);
    setTimeout(() => {
      try {
        const g = buildGeometry(shape, params);
        setGeo(g);
      } catch (e) {
        console.error(e);
      }
      setBusy(false);
    }, 30);
  };

  React.useEffect(() => { generate(); }, [shape]);

  const shapeInfo = SHAPES.find((s) => s.id === shape)!;

  return (
    <div className="flex h-full flex-col lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col border-b border-white/[0.07] bg-[#0a0d16]/60 lg:w-[300px] lg:border-b-0 lg:border-r">
        <div className="border-b border-white/[0.07] px-4 py-3">
          <h2 className="text-[13px] font-semibold text-white">Exotic geometriya</h2>
          <p className="text-[10.5px] text-slate-400">Fraktal, minimal sirt va giperbolik shakllar</p>
        </div>
        <div className="no-scrollbar flex-1 overflow-y-auto p-3">
          <div className="space-y-1">
            {SHAPES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setShape(s.id)}
                className={`w-full rounded-lg border px-3 py-2 text-left transition-colors ${
                  shape === s.id ? 'border-cyan-300/40 bg-cyan-300/[0.12] text-cyan-100' : 'border-white/[0.06] bg-white/[0.02] text-slate-300 hover:bg-white/[0.05]'
                }`}
              >
                <div className="text-[12px] font-medium">{s.label}</div>
                <div className="text-[10px] opacity-70">{s.desc}</div>
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <label className="block text-[10.5px] text-slate-400">Rang</label>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="mt-1 h-8 w-full cursor-pointer rounded border border-white/[0.08] bg-transparent" />
            </div>
            <label className="flex items-center gap-2 text-[11px] text-slate-300">
              <input type="checkbox" checked={wire} onChange={(e) => setWire(e.target.checked)} />
              Wireframe
            </label>
            <label className="flex items-center gap-2 text-[11px] text-slate-300">
              <input type="checkbox" checked={autoRotate} onChange={(e) => setAutoRotate(e.target.checked)} />
              Avtomatik aylanish
            </label>
            <button type="button" onClick={generate} disabled={busy} className="btn w-full">
              {busy ? 'Yaratilmoqda…' : 'Qayta yaratish'}
            </button>
          </div>
        </div>
      </aside>

      <div className="relative min-h-0 flex-1">
        <Canvas camera={{ position: [0, 0, 5], fov: 55 }} gl={{ antialias: true, alpha: true }}>
          <ambientLight intensity={0.5} />
          <directionalLight position={[5, 5, 5]} intensity={1} />
          <pointLight position={[-5, -5, -5]} intensity={0.4} color="#7c3aed" />
          {geo && (
            <mesh geometry={geo}>
              <meshStandardMaterial color={color} wireframe={wire} roughness={0.4} metalness={0.2} />
            </mesh>
          )}
          <OrbitControls autoRotate={autoRotate} autoRotateSpeed={1.2} enableDamping />
        </Canvas>
        <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-white/[0.08] bg-black/40 px-3 py-1.5 text-[10.5px] text-slate-300 backdrop-blur">
          {shapeInfo.label} · {shapeInfo.desc}
        </div>
      </div>
    </div>
  );
}
