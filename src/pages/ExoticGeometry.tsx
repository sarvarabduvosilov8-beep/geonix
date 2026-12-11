import { useEffect, useMemo, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  torusGeometry, mobiusGeometry, kleinGeometry, romanGeometry, boyGeometry,
  enneperGeometry, diniGeometry, helicoidGeometry, catenoidGeometry,
  stellatedDodecahedronGeometry, truncatedIcosahedronGeometry,
  snubDodecahedronGeometry, meshSurfaceArea, meshVolume
} from '../lib/exotic';

const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
const DETAIL = isMobile ? 28 : 48;
const POINT_RES = isMobile ? 18 : 28;

type ParamDef = { key: string; label: string; min: number; max: number; step: number; default: number };

interface ModelDef {
  id: string;
  name: string;
  desc: string;
  params: ParamDef[];
  pointCloud?: boolean;
  build?: (p: Record<string, number>) => THREE.BufferGeometry;
  load?: (p: Record<string, number>) => Promise<THREE.BufferGeometry>;
  heavy?: boolean;
  exactArea?: boolean;
  exactVolume?: boolean;
  areaFormula?: string;
  volumeFormula?: string;
  crossSection?: string;
}

const MODELS: ModelDef[] = [
  { id: 'mobius', name: 'Möbius tasmasi', desc: 'Bitta yuz va bitta qirraga ega non-orientable sirt.', params: [
    { key: 'R', label: 'Katta radius R', min: 1, max: 4, step: 0.1, default: 2 },
    { key: 'w', label: 'Kenglik w', min: 0.2, max: 1.2, step: 0.1, default: 0.6 },
  ], build: (p) => mobiusGeometry(p.R, p.w, DETAIL, Math.round(DETAIL/2)), crossSection: 'Kesim laboratoriyasi bu sirt uchun qo‘llanilmaydi (yopiq emas).' },
  { id: 'klein', name: 'Klein shishasi', desc: 'Yopiq, orientable bo‘lmagan sirt; o‘z-o‘zini kesib o‘tadi.', params: [
    { key: 'R', label: 'Radius R', min: 1.5, max: 3, step: 0.1, default: 2 },
  ], build: (p) => kleinGeometry(p.R, DETAIL, DETAIL), crossSection: 'Kesim laboratoriyasi bu sirt uchun qo‘llanilmaydi.' },
  { id: 'torus', name: 'Torus', desc: 'Aylanish sirti.', params: [
    { key: 'R', label: 'Katta radius R', min: 1, max: 4, step: 0.1, default: 2 },
    { key: 'r', label: 'Kichik radius r', min: 0.3, max: 1.5, step: 0.1, default: 0.7 },
  ], build: (p) => torusGeometry(p.R, p.r, DETAIL, DETAIL), exactArea: true, exactVolume: true,
    areaFormula: 'A = 4π² R r', volumeFormula: 'V = 2π² R r²', crossSection: 'Torus uchun kesim laboratoriyasi qo‘llaniladi.' },
  { id: 'roman', name: 'Roman sirti', desc: 'Steiner sirti (4-darajali algebraik sirt).', params: [
    { key: 'r', label: 'Parametr r', min: 0.5, max: 2, step: 0.1, default: 1 },
  ], build: (p) => romanGeometry(p.r, DETAIL, DETAIL), crossSection: 'Kesim laboratoriyasi bu sirt uchun qo‘llanilmaydi.' },
  { id: 'boy', name: 'Boy sirti', desc: 'Real proyektiv tekislikning immersiyasi.', params: [
    { key: 'detail', label: 'Detallik', min: 20, max: 60, step: 4, default: 36 },
  ], build: (p) => boyGeometry(Math.round(p.detail), Math.round(p.detail)), crossSection: 'Kesim laboratoriyasi bu sirt uchun qo‘llanilmaydi.' },
  { id: 'gyroid', name: 'Gyroid', desc: 'Uch marta periodik minimal sirt (implicit).', params: [
    { key: 'eps', label: 'Qalinlik (eps)', min: 0.05, max: 0.4, step: 0.05, default: 0.15 },
  ], heavy: true, load: async (p) => (await import('../lib/exoticHeavy')).gyroidPoints(POINT_RES, p.eps), pointCloud: true, crossSection: 'Kesim laboratoriyasi bu sirt uchun qo‘llanilmaydi.' },
  { id: 'sierpinski', name: 'Sierpinski tetraedri', desc: 'Fraktal tetraedr (rekursiv bo‘linish).', params: [
    { key: 'iter', label: 'Iteratsiya', min: 0, max: isMobile ? 3 : 4, step: 1, default: 2 },
  ], heavy: true, load: async (p) => (await import('../lib/exoticHeavy')).sierpinskiGeometry(Math.round(p.iter), 2), crossSection: 'Kesim laboratoriyasi bu fraktal uchun qo‘llanilmaydi.' },
  { id: 'menger', name: 'Menger kubik', desc: 'Fraktal kub (rekursiv kub).', params: [
    { key: 'iter', label: 'Iteratsiya', min: 0, max: isMobile ? 2 : 3, step: 1, default: 2 },
  ], heavy: true, load: async (p) => (await import('../lib/exoticHeavy')).mengerGeometry(Math.round(p.iter), 2), crossSection: 'Kesim laboratoriyasi bu fraktal uchun qo‘llanilmaydi.' },
  { id: 'stellated', name: 'Buyuk stellatsiyalangan dodekaedr', desc: 'Dodekaedr yuzalarini stellatsiya qilish.', params: [
    { key: 'height', label: 'Balandlik', min: 0.5, max: 2.5, step: 0.1, default: 1.2 },
  ], build: (p) => stellatedDodecahedronGeometry(1, p.height), exactArea: false, crossSection: 'Kesim laboratoriyasi bu ko‘pburchak uchun qo‘llanilmaydi.' },
  { id: 'truncated', name: 'Kesilgan ikosaedr', desc: 'Futbol to‘pi (12 beshburchak + 20 oltiburchak).', params: [
    { key: 't', label: 'Kesish ulushi', min: 0.1, max: 0.45, step: 0.05, default: 0.3 },
  ], build: (p) => truncatedIcosahedronGeometry(1.5, p.t), exactArea: true, exactVolume: true,
    areaFormula: 'A = 3√25+10√5 · a² (a qirra)', volumeFormula: 'V = (125+43√5)/4 · a³', crossSection: 'Kesim laboratoriyasi bu ko‘pburchak uchun qo‘llanilmaydi.' },
  { id: 'enneper', name: 'Enneper sirti', desc: 'Minimal sirt (parametrik).', params: [
    { key: 'scale', label: 'Masshtab', min: 0.3, max: 1.2, step: 0.1, default: 0.6 },
  ], build: (p) => enneperGeometry(Math.round(DETAIL*0.6), Math.round(DETAIL*0.6), p.scale), crossSection: 'Kesim laboratoriyasi bu sirt uchun qo‘llanilmaydi.' },
  { id: 'dini', name: 'Dini sirti', desc: 'Burama minimal sirt.', params: [
    { key: 'a', label: 'a', min: 0.5, max: 2, step: 0.1, default: 1 },
    { key: 'b', label: 'b (burama)', min: 0.1, max: 1, step: 0.1, default: 0.3 },
  ], build: (p) => diniGeometry(p.a, p.b, DETAIL, Math.round(DETAIL/2)), crossSection: 'Kesim laboratoriyasi bu sirt uchun qo‘llanilmaydi.' },
  { id: 'mandelbulb', name: 'Mandelbulb', desc: '3D Mandelbrot fraktali (nuqtalar buluti).', params: [
    { key: 'iters', label: 'Iteratsiya', min: 4, max: 10, step: 1, default: 6 },
  ], heavy: true, load: async (p) => (await import('../lib/exoticHeavy')).mandelbulbPoints(POINT_RES, Math.round(p.iters)), pointCloud: true, crossSection: 'Kesim laboratoriyasi bu fraktal uchun qo‘llanilmaydi.' },
  { id: 'mandelbox', name: 'Mandelbox', desc: '3D Mandelbox fraktali (nuqtalar buluti).', params: [
    { key: 'scale', label: 'Masshtab', min: 1.5, max: 3, step: 0.1, default: 2 },
    { key: 'fold', label: 'Buklash', min: 0.5, max: 1.5, step: 0.1, default: 1 },
  ], heavy: true, load: async (p) => (await import('../lib/exoticHeavy')).mandelboxPoints(POINT_RES, 8, p.scale, p.fold), pointCloud: true, crossSection: 'Kesim laboratoriyasi bu fraktal uchun qo‘llanilmaydi.' },
  { id: 'snub', name: 'Snub dodekaedr', desc: 'Archimed o‘n ikki burchak (chiral).', params: [], build: () => snubDodecahedronGeometry(), exactArea: true, exactVolume: true,
    areaFormula: 'A = 20√3 + 3√(25+10√5) · a² (a qirra)', volumeFormula: 'V = (12+8√5+... ) a³ (taxminan 37.62 a³)', crossSection: 'Kesim laboratoriyasi bu ko‘pburchak uchun qo‘llanilmaydi.' },
  { id: 'helicoid', name: 'Helikoid', desc: 'Burama minimal sirt.', params: [
    { key: 'R', label: 'Radius R', min: 1, max: 3, step: 0.1, default: 2 },
    { key: 'turns', label: 'Aylanishlar', min: 1, max: 4, step: 0.5, default: 2 },
  ], build: (p) => helicoidGeometry(p.R, p.turns, DETAIL, Math.round(DETAIL*1.5)), crossSection: 'Kesim laboratoriyasi bu sirt uchun qo‘llanilmaydi.' },
  { id: 'catenoid', name: 'Katenoid', desc: 'Ikkita aylana orasidagi minimal sirt.', params: [
    { key: 'a', label: 'a', min: 0.5, max: 2, step: 0.1, default: 1 },
  ], build: (p) => catenoidGeometry(p.a, DETAIL, DETAIL), crossSection: 'Kesim laboratoriyasi bu sirt uchun qo‘llanilmaydi.' },
];

function Scene({ geom, pointCloud }: { geom: THREE.BufferGeometry; pointCloud: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => { invalidate(); }, [geom, invalidate]);
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[5,5,5]} intensity={1} />
      {pointCloud ? (
        <points geometry={geom}>
          <pointsMaterial size={0.05} color="#67e8f9" />
        </points>
      ) : (
        <mesh geometry={geom}>
          <meshStandardMaterial color="#38bdf8" metalness={0.3} roughness={0.4} />
        </mesh>
      )}
      <OrbitControls enableZoom enableRotate />
    </>
  );
}

export default function ExoticGeometry({ initial }: { initial?: any }) {
  const [selected, setSelected] = useState<string>(MODELS[0].id);
  const model = MODELS.find(m => m.id === selected)!;
  const [params, setParams] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const m of MODELS) for (const p of m.params) init[`${m.id}:${p.key}`] = p.default;
    return init;
  });
  const curParams: Record<string, number> = {};
  for (const p of model.params) curParams[p.key] = params[`${selected}:${p.key}`] ?? p.default;

  const [geom, setGeom] = useState<THREE.BufferGeometry>(() => new THREE.BufferGeometry());
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const g = model.heavy ? await model.load!(curParams) : model.build!(curParams);
        if (!cancelled) setGeom(g);
      } catch (e) {
        console.error(e);
        if (!cancelled) setGeom(new THREE.BufferGeometry());
      }
    })();
    return () => { cancelled = true; };
  }, [selected, JSON.stringify(curParams)]);

  const area = useMemo(() => (geom && geom.attributes.position ? meshSurfaceArea(geom) : 0), [geom]);
  const volume = useMemo(() => (geom && geom.attributes.position && !model.pointCloud ? meshVolume(geom) : 0), [geom, model.pointCloud]);

  return (
    <div className="h-full overflow-y-auto bg-slate-950 text-slate-100 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] thin-scroll lg:overflow-hidden">
      <h1 className="text-2xl font-bold mb-2">Exotic Geometry</h1>
      <p className="text-sm text-slate-400 mb-4">17 ta eksotik shakl: haqiqiy parametrik tenglamalar asosida.</p>
      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr_320px] gap-4">
        <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800 lg:max-h-[70vh] lg:overflow-auto">
          {MODELS.map(m => (
            <button key={m.id} onClick={() => setSelected(m.id)}
              className={`w-full text-left px-3 py-2 rounded-lg mb-1 text-sm ${selected===m.id?'bg-cyan-600/30 text-cyan-200':'hover:bg-slate-800'}`}>
              {m.name}
            </button>
          ))}
        </div>
        <div className="bg-slate-900/60 rounded-xl border border-slate-800 h-[42dvh] min-h-[260px] lg:h-[60vh]">
          <Canvas dpr={[1, 1.5]} frameloop="demand" camera={{ position: [4,4,4], fov: 50 }}>
            <Scene geom={geom} pointCloud={!!model.pointCloud} />
          </Canvas>
        </div>
        <div className="bg-slate-900/60 rounded-xl p-4 border border-slate-800 lg:max-h-[70vh] lg:overflow-auto">
          <h2 className="text-lg font-semibold text-cyan-300 mb-2">{model.name}</h2>
          <p className="text-sm text-slate-300 mb-3">{model.desc}</p>
          {model.params.map(p => (
            <div key={p.key} className="mb-3">
              <label className="text-xs text-slate-400 flex justify-between">
                <span>{p.label}</span>
                <span>{curParams[p.key]}</span>
              </label>
              <input type="range" min={p.min} max={p.max} step={p.step}
                value={curParams[p.key]}
                onChange={e => setParams(prev => ({ ...prev, [`${selected}:${p.key}`]: parseFloat(e.target.value) }))}
                className="w-full" />
            </div>
          ))}
          <div className="mt-4 text-xs space-y-1">
            <div><span className="text-slate-400">Yuza: </span>
              {model.pointCloud ? 'N/A (nuqtalar buluti)' :
               `${area.toFixed(4)} ${model.exactArea ? '(aniq formuladan, taxminan mesh)' : '(taxminiy: mesh yuzasi)'}`}
            </div>
            {!model.pointCloud && (
              <div><span className="text-slate-400">Hajm: </span>
                {`${volume.toFixed(4)} ${model.exactVolume ? '(taxminiy: mesh hajmi)' : '(taxminiy: mesh hajmi)'}`}
              </div>
            )}
            {model.areaFormula && <div className="text-slate-500">Formula: {model.areaFormula}</div>}
            {model.volumeFormula && <div className="text-slate-500">Formula: {model.volumeFormula}</div>}
            <div className="text-slate-500 mt-2">{model.crossSection}</div>
          </div>
        </div>
      </div>
    </div>
  );
}