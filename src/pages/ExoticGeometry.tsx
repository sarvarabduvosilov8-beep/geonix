import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import {
  torusGeometry, mobiusGeometry, kleinGeometry, romanGeometry, boyGeometry,
  enneperGeometry, diniGeometry, helicoidGeometry, catenoidGeometry,
  stellatedDodecahedronGeometry, truncatedIcosahedronGeometry,
  snubDodecahedronGeometry, meshSurfaceArea, meshVolume
} from '../lib/exotic';

const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

type RenderMode = 'solid' | 'wireframe' | 'transparent' | 'xray';
type Quality = 'low' | 'medium' | 'high';
type MaterialKey = 'chrome' | 'titanium' | 'glass' | 'crystal' | 'liquid' | 'obsidian' | 'holographic' | 'ceramic' | 'gold' | 'blueglass';

type ParamDef = { key: string; label: string; min: number; max: number; step: number; default: number };

interface ModelDef {
  id: string;
  name: string;
  desc: string;
  math: string;
  params: ParamDef[];
  material: MaterialKey;
  pointCloud?: boolean;
  build?: (p: Record<string, number>, detail: number) => THREE.BufferGeometry;
  load?: (p: Record<string, number>, detail: number) => Promise<THREE.BufferGeometry>;
  heavy?: boolean;
  crossSection?: string;
  exactArea?: boolean;
  exactVolume?: boolean;
  areaFormula?: string;
  volumeFormula?: string;
}

const MATERIALS: Record<MaterialKey, any> = {
  chrome: { color: '#e5e7eb', metalness: 0.95, roughness: 0.08, envMapIntensity: 1.4 },
  titanium: { color: '#9ca3af', metalness: 0.85, roughness: 0.35, envMapIntensity: 1.1 },
  glass: { color: '#93c5fd', metalness: 0.05, roughness: 0.02, transparent: true, opacity: 0.35, transmission: 0.9, thickness: 0.5, ior: 1.45 },
  crystal: { color: '#a5f3fc', metalness: 0.1, roughness: 0.0, transparent: true, opacity: 0.4, transmission: 0.95, thickness: 0.8, ior: 1.52 },
  liquid: { color: '#60a5fa', metalness: 0.7, roughness: 0.15, envMapIntensity: 1.6 },
  obsidian: { color: '#1f2937', metalness: 0.2, roughness: 0.05, envMapIntensity: 1.2 },
  holographic: { color: '#c4b5fd', metalness: 0.4, roughness: 0.2, iridescence: 1, iridescenceIOR: 1.3, envMapIntensity: 1.3 },
  ceramic: { color: '#e7e5e4', metalness: 0.0, roughness: 0.6, envMapIntensity: 0.8 },
  gold: { color: '#fbbf24', metalness: 1.0, roughness: 0.12, envMapIntensity: 1.5 },
  blueglass: { color: '#2563eb', metalness: 0.05, roughness: 0.05, transparent: true, opacity: 0.45, transmission: 0.85, thickness: 0.6, ior: 1.5 }
};

const MODELS: ModelDef[] = [
  { id: 'mobius', name: "Möbius tasmasi", desc: "Bitta yuz va bitta qirraga ega non-orientable sirt.", math: "x=(R+v cos(u/2)) cos u; y=(R+v cos(u/2)) sin u; z=v sin(u/2)", params: [{ key: 'R', label: 'Katta radius R', min: 1, max: 4, step: 0.1, default: 2 }, { key: 'w', label: 'Kenglik w', min: 0.2, max: 1.2, step: 0.1, default: 0.6 }], material: 'chrome', build: (p, d) => mobiusGeometry(p.R, p.w, d, Math.round(d / 2)) },
  { id: 'klein', name: "Klein shishasi", desc: "Yopiq non-orientable sirt; o'z-o'zini kesib o'tadi.", math: "Klein parametrik tenglamasi (8-ish param)", params: [{ key: 'R', label: 'Radius R', min: 1.5, max: 3, step: 0.1, default: 2 }], material: 'blueglass', build: (p, d) => kleinGeometry(p.R, d, d) },
  { id: 'torus', name: "Torus", desc: "Aylanish sirti.", math: "x=(R+r cos v) cos u; y=(R+r cos v) sin u; z=r sin v", params: [{ key: 'R', label: 'Katta radius R', min: 1, max: 4, step: 0.1, default: 2 }, { key: 'r', label: 'Kichik radius r', min: 0.3, max: 1.5, step: 0.1, default: 0.7 }], material: 'gold', build: (p, d) => torusGeometry(p.R, p.r, d, d), exactArea: true, exactVolume: true, areaFormula: 'A = 4π² R r', volumeFormula: 'V = 2π² R r²' },
  { id: 'roman', name: "Roman sirti", desc: "Steiner sirti (4-darajali algebraik sirt).", math: "x=r² sin(2u) cos²v; y=r² sin u sin(2v); z=r² cos u sin(2v)", params: [{ key: 'r', label: 'Parametr r', min: 0.5, max: 2, step: 0.1, default: 1 }], material: 'obsidian', build: (p, d) => romanGeometry(p.r, d, d) },
  { id: 'boy', name: "Boy sirti", desc: "Real proyektiv tekislikning immersiyasi.", math: "Boy immersion formula", params: [{ key: 'detail', label: 'Detallik', min: 20, max: 60, step: 4, default: 36 }], material: 'holographic', build: (p) => boyGeometry(Math.round(p.detail), Math.round(p.detail)) },
  { id: 'gyroid', name: "Gyroid", desc: "Uch marta periodik minimal sirt.", math: "sin x cos y + sin y cos z + sin z cos x = 0", params: [{ key: 'eps', label: 'Qalinlik (eps)', min: 0.05, max: 0.4, step: 0.05, default: 0.15 }], heavy: true, material: 'crystal', pointCloud: true, load: async (p, d) => (await import('../lib/exoticHeavy')).gyroidPoints(d, p.eps) },
  { id: 'sierpinski', name: "Sierpinski tetraedri", desc: "Fraktal tetraedr (rekursiv bo'linish).", math: "Rekursiv tetraedr bo'linishi", params: [{ key: 'iter', label: 'Iteratsiya', min: 0, max: isMobile ? 3 : 4, step: 1, default: 2 }], heavy: true, material: 'gold', load: async (p) => (await import('../lib/exoticHeavy')).sierpinskiGeometry(Math.round(p.iter), 2) },
  { id: 'menger', name: "Menger kubik", desc: "Fraktal kub (rekursiv kub).", math: "Rekursiv Menger kub", params: [{ key: 'iter', label: 'Iteratsiya', min: 0, max: isMobile ? 2 : 3, step: 1, default: 2 }], heavy: true, material: 'titanium', load: async (p) => (await import('../lib/exoticHeavy')).mengerGeometry(Math.round(p.iter), 2) },
  { id: 'stellated', name: "Buyuk stellatsiyalangan dodekaedr", desc: "Dodekaedr yuzalarini stellatsiya qilish.", math: "Dodekaedr yuzalari stellatsiyasi", params: [], material: 'gold', build: () => stellatedDodecahedronGeometry(1) },
  { id: 'truncated', name: "Kesilgan ikosaedr", desc: "Futbol to'pi (12 beshburchak + 20 oltiburchak).", math: "Icosahedron truncation", params: [], material: 'ceramic', build: () => truncatedIcosahedronGeometry(1.5), exactArea: true, exactVolume: true, areaFormula: 'A = 3√25+10√5 · a²', volumeFormula: 'V = (125+43√5)/4 · a³' },
  { id: 'enneper', name: "Enneper sirti", desc: "Minimal sirt (parametrik).", math: "x=u-u³/3+uv²; y=v-v³/3+vu²; z=u²-v²", params: [{ key: 'scale', label: 'Masshtab', min: 0.3, max: 1.2, step: 0.1, default: 0.6 }], material: 'liquid', build: (p, d) => enneperGeometry(Math.round(d * 0.6), Math.round(d * 0.6), p.scale) },
  { id: 'dini', name: "Dini sirti", desc: "Burama minimal sirt.", math: "x=a cos u sin v; y=a sin u sin v; z=a(cos v+ln tan(v/2))+b u", params: [{ key: 'a', label: 'a', min: 0.5, max: 2, step: 0.1, default: 1 }, { key: 'b', label: 'b (burama)', min: 0.1, max: 1, step: 0.1, default: 0.3 }], material: 'holographic', build: (p, d) => diniGeometry(p.a, p.b, d, Math.round(d / 2)) },
  { id: 'mandelbulb', name: "Mandelbulb", desc: "3D Mandelbrot fraktali (nuqtalar buluti).", math: "z -> z^8 + c (spherical)", params: [{ key: 'iters', label: 'Iteratsiya', min: 4, max: 10, step: 1, default: 6 }], heavy: true, material: 'obsidian', pointCloud: true, load: async (p, d) => (await import('../lib/exoticHeavy')).mandelbulbPoints(d, Math.round(p.iters)) },
  { id: 'mandelbox', name: "Mandelbox", desc: "3D Mandelbox fraktali (nuqtalar buluti).", math: "Fold + sphere inversion", params: [{ key: 'scale', label: 'Masshtab', min: 1.5, max: 3, step: 0.1, default: 2 }, { key: 'fold', label: 'Buklash', min: 0.5, max: 1.5, step: 0.1, default: 1 }], heavy: true, material: 'blueglass', pointCloud: true, load: async (p, d) => (await import('../lib/exoticHeavy')).mandelboxPoints(d, 8, p.scale, p.fold) },
  { id: 'snub', name: "Snub dodecaedr", desc: "Archimed o'n ikki burchak (chiral).", math: "Archimedean snub dodecahedron", params: [], material: 'ceramic', build: () => snubDodecahedronGeometry(), exactArea: true, exactVolume: true, areaFormula: 'A = 20√3 + 3√(25+10√5) · a²', volumeFormula: 'V ≈ 37.62 a³' },
  { id: 'helicoid', name: "Helikoid", desc: "Burama minimal sirt.", math: "x=u cos v; y=u sin v; z=v", params: [{ key: 'R', label: 'Radius R', min: 1, max: 3, step: 0.1, default: 2 }, { key: 'turns', label: 'Aylanishlar', min: 1, max: 4, step: 0.5, default: 2 }], material: 'liquid', build: (p, d) => helicoidGeometry(p.R, p.turns, d, Math.round(d * 1.5)) },
  { id: 'catenoid', name: "Katenoid", desc: "Ikkita aylana orasidagi minimal sirt.", math: "x=a cosh(u/a) cos v; y=a cosh(u/a) sin v; z=u", params: [{ key: 'a', label: 'a', min: 0.5, max: 2, step: 0.1, default: 1 }], material: 'glass', build: (p, d) => catenoidGeometry(p.a, d, d) },
];

function Scene({ geom, pointCloud, materialKey, renderMode, autoRotate, autoRotateSpeed, controlsRef }: any) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => { invalidate(); }, [geom, invalidate]);
  const m = MATERIALS[materialKey as MaterialKey];
  const transparent = renderMode === 'transparent' || renderMode === 'xray';
  const wireframe = renderMode === 'wireframe' || renderMode === 'xray';
  const opacity = renderMode === 'xray' ? 0.25 : (m.transparent ? m.opacity : (transparent ? 0.4 : 1));
  return (
    <>
      <Environment preset="studio" background={false} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[6, 8, 6]} intensity={1.1} castShadow />
      <directionalLight position={[-5, 4, -4]} intensity={0.5} />
      <pointLight position={[0, 6, 0]} intensity={0.4} />
      <ContactShadows position={[0, -2.2, 0]} opacity={0.45} scale={10} blur={2.5} far={4} />
      {pointCloud ? (
        <points geometry={geom}>
          <pointsMaterial size={isMobile ? 0.06 : 0.04} color={m.color || '#67e8f9'} sizeAttenuation />
        </points>
      ) : (
        <mesh geometry={geom} castShadow receiveShadow>
          <meshPhysicalMaterial
            color={m.color}
            metalness={m.metalness ?? 0}
            roughness={m.roughness ?? 0.4}
            transparent={transparent || m.transparent}
            opacity={opacity}
            transmission={m.transmission ?? 0}
            thickness={m.thickness ?? 0}
            ior={m.ior ?? 1.5}
            iridescence={m.iridescence ?? 0}
            iridescenceIOR={m.iridescenceIOR ?? 1.3}
            envMapIntensity={m.envMapIntensity ?? 1}
            wireframe={wireframe}
          />
        </mesh>
      )}
      <OrbitControls ref={controlsRef} enableZoom enablePan enableRotate autoRotate={autoRotate} autoRotateSpeed={autoRotateSpeed} makeDefault />
    </>
  );
}

function CameraFit({ geometry, controlsRef, resetToken }: { geometry: THREE.BufferGeometry; controlsRef: any; resetToken: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    geometry.computeBoundingSphere();
    const sphere = geometry.boundingSphere;
    if (!sphere || sphere.radius === 0) return;
    const radius = sphere.radius;
    const center = sphere.center.clone();
    const persp = camera as THREE.PerspectiveCamera;
    const fov = (persp.fov || 50) * Math.PI / 180;
    const aspect = size.width / Math.max(size.height, 1);
    const halfVert = Math.tan(fov / 2);
    const halfHoriz = halfVert * aspect;
    const minHalf = Math.max(Math.min(halfVert, halfHoriz), 1e-4);
    const distance = radius / (0.7 * minHalf);
    const dir = new THREE.Vector3(1, 0.72, 1).normalize();
    camera.position.copy(center.clone().add(dir.multiplyScalar(distance)));
    camera.lookAt(center);
    if (controlsRef?.current) {
      controlsRef.current.target.copy(center);
      controlsRef.current.update();
    }
  }, [geometry, camera, size.width, size.height, resetToken]);
  return null;
}

export default function ExoticGeometry({ initial }: { initial?: any }) {
  const [selected, setSelected] = useState<string>(initial?.id || MODELS[0].id);
  const model = MODELS.find(m => m.id === selected)!;
  const [params, setParams] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const m of MODELS) for (const p of m.params) init[`${m.id}:${p.key}`] = p.default;
    return init;
  });
  const curParams: Record<string, number> = {};
  for (const p of model.params) curParams[p.key] = params[`${selected}:${p.key}`] ?? p.default;

  const [quality, setQuality] = useState<Quality>(isMobile ? 'low' : 'medium');
  const [renderMode, setRenderMode] = useState<RenderMode>('solid');
  const [autoRotate, setAutoRotate] = useState(true);
  const [autoRotateSpeed, setAutoRotateSpeed] = useState(1.2);
  const [mobilePerf, setMobilePerf] = useState(isMobile);
  const [resetToken, setResetToken] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<any>(null);

  const detail = useMemo(() => {
    const base = isMobile ? 24 : 40;
    const qm = quality === 'high' ? 1.5 : quality === 'low' ? 0.6 : 1;
    const pm = mobilePerf ? 0.7 : 1;
    return Math.max(8, Math.round(base * qm * pm));
  }, [quality, mobilePerf]);

  const [geom, setGeom] = useState<THREE.BufferGeometry>(() => new THREE.BufferGeometry());
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const g = model.heavy ? await model.load!(curParams, detail) : model.build!(curParams, detail);
        if (!cancelled) { setGeom(g); setLoading(false); }
      } catch (e) {
        console.error(e);
        if (!cancelled) { setGeom(new THREE.BufferGeometry()); setLoading(false); }
      }
    })();
    return () => { cancelled = true; };
  }, [selected, JSON.stringify(curParams), detail]);

  const area = useMemo(() => (geom && geom.attributes.position ? meshSurfaceArea(geom) : 0), [geom]);
  const volume = useMemo(() => (geom && geom.attributes.position && !model.pointCloud ? meshVolume(geom) : 0), [geom, model.pointCloud]);

  const resetCamera = () => {
    setResetToken(v => v + 1);
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen();
      setFullscreen(true);
    } else {
      await document.exitFullscreen();
      setFullscreen(false);
    }
  };

  useEffect(() => {
    const onFs = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  return (
    <div ref={containerRef} className="h-full overflow-y-auto bg-slate-950 text-slate-100 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] thin-scroll">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h1 className="text-2xl font-bold">Exotic Geometry</h1>
          <p className="text-sm text-slate-400">17 ta eksotik shakl: haqiqiy parametrik tenglamalar asosida.</p>
        </div>
        <button onClick={toggleFullscreen} className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-xs hover:bg-slate-800">
          {fullscreen ? 'Chiqish' : "To'liq ekran"}
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr_320px] gap-4">
        <div className="lg:hidden">
          <select value={selected} onChange={e => setSelected(e.target.value)} className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100">
            {MODELS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div className="hidden lg:block bg-slate-900/60 rounded-xl p-3 border border-slate-800 lg:max-h-[75vh] lg:overflow-auto">
          {MODELS.map(m => (
            <button key={m.id} onClick={() => setSelected(m.id)}
              className={`w-full text-left px-3 py-2 rounded-lg mb-1 text-sm transition ${selected === m.id ? 'bg-cyan-600/30 text-cyan-200 border border-cyan-500/40' : 'hover:bg-slate-800 border border-transparent'}`}>
              {m.name}
            </button>
          ))}
        </div>
        <div className="bg-slate-900/60 rounded-xl border border-slate-800 overflow-hidden">
          <div className="relative w-full aspect-[4/3] lg:aspect-video min-h-[260px]">
            {loading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/60 text-slate-300 text-sm">
                Yuklanmoqda…
              </div>
            )}
            <Canvas dpr={mobilePerf ? [1, 1.2] : [1, 2]} frameloop={autoRotate ? 'always' : 'demand'} camera={{ position: [4, 4, 4], fov: 50 }}>
              <Scene geom={geom} pointCloud={!!model.pointCloud} materialKey={model.material} renderMode={renderMode} autoRotate={autoRotate} autoRotateSpeed={autoRotateSpeed} controlsRef={controlsRef} />
              <CameraFit geometry={geom} controlsRef={controlsRef} resetToken={resetToken} />
            </Canvas>
          </div>
          <div className="flex flex-wrap gap-2 p-3 text-[11px]">
            <button onClick={() => setRenderMode('solid')} className={`px-2 py-1 rounded-md border ${renderMode === 'solid' ? 'bg-cyan-600/40 border-cyan-400' : 'bg-slate-900/70 border-slate-700'}`}>Solid</button>
            <button onClick={() => setRenderMode('wireframe')} className={`px-2 py-1 rounded-md border ${renderMode === 'wireframe' ? 'bg-cyan-600/40 border-cyan-400' : 'bg-slate-900/70 border-slate-700'}`}>Wireframe</button>
            <button onClick={() => setRenderMode('transparent')} className={`px-2 py-1 rounded-md border ${renderMode === 'transparent' ? 'bg-cyan-600/40 border-cyan-400' : 'bg-slate-900/70 border-slate-700'}`}>Transparent</button>
            <button onClick={() => setRenderMode('xray')} className={`px-2 py-1 rounded-md border ${renderMode === 'xray' ? 'bg-cyan-600/40 border-cyan-400' : 'bg-slate-900/70 border-slate-700'}`}>X-ray</button>
            <button onClick={() => setAutoRotate(v => !v)} className="px-2 py-1 rounded-md border bg-slate-900/70 border-slate-700">{autoRotate ? 'Auto: on' : 'Auto: off'}</button>
            <button onClick={resetCamera} className="px-2 py-1 rounded-md border bg-slate-900/70 border-slate-700">Reset kamera</button>
          </div>
        </div>
        <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-800 lg:max-h-[75vh] lg:overflow-auto space-y-3">
          <h2 className="text-lg font-semibold text-cyan-300">{model.name}</h2>
          <p className="text-sm text-slate-300">{model.desc}</p>
          <div className="text-xs text-slate-400">
            <span className="text-slate-500">Formula: </span>
            <span className="font-mono text-cyan-200">{model.math}</span>
          </div>
          <div className="text-xs text-slate-400 space-y-1">
            <div>Material: <span className="text-slate-200">{model.material}</span></div>
            {model.areaFormula && <div>Yuza formulasi: <span className="text-slate-200">{model.areaFormula}</span></div>}
            {model.volumeFormula && <div>Hajm formulasi: <span className="text-slate-200">{model.volumeFormula}</span></div>}
            {!model.pointCloud && (
              <>
                <div>Yuza (mesh): <span className="text-slate-200">{area.toFixed(4)} {model.exactArea ? '(mesh taxminiy)' : '(taxminiy)'}</span></div>
                <div>Hajm (mesh): <span className="text-slate-200">{volume.toFixed(4)} {model.exactVolume ? '(mesh taxminiy)' : '(taxminiy)'}</span></div>
              </>
            )}
            {model.pointCloud && <div className="text-slate-500">Fraktal: nuqtalar buluti (hajm N/A)</div>}
            <div className="text-slate-500">{model.crossSection || ''}</div>
          </div>
          {model.params.map(p => (
            <div key={p.key} className="mb-2">
              <label className="text-xs text-slate-400 flex justify-between">
                <span>{p.label}</span>
                <span className="font-mono">{curParams[p.key]}</span>
              </label>
              <input type="range" min={p.min} max={p.max} step={p.step}
                value={curParams[p.key]}
                onChange={e => setParams(prev => ({ ...prev, [`${selected}:${p.key}`]: parseFloat(e.target.value) }))}
                className="w-full accent-cyan-400" />
            </div>
          ))}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <div className="text-xs text-slate-400">Render sifati</div>
            <div className="flex gap-2">
              {(['low', 'medium', 'high'] as Quality[]).map(q => (
                <button key={q} onClick={() => setQuality(q)} className={`px-2 py-1 text-xs rounded-md border ${quality === q ? 'bg-cyan-600/40 border-cyan-400' : 'bg-slate-900/70 border-slate-700'}`}>
                  {q}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-400">
              <input type="checkbox" checked={mobilePerf} onChange={e => setMobilePerf(e.target.checked)} />
              Mobil performance mode
            </label>
            <div className="text-xs text-slate-400 flex items-center gap-2">
              <span>Auto-rotate tezligi</span>
              <input type="range" min={0.2} max={4} step={0.2} value={autoRotateSpeed}
                onChange={e => setAutoRotateSpeed(parseFloat(e.target.value))} className="flex-1 accent-cyan-400" />
            </div>
            <div className="text-xs text-slate-500">Polygon/detail: {detail}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
