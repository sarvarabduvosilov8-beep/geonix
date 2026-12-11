import { useEffect, useMemo, useRef, useState } from 'react';
import Scene3D, { CameraView } from '../components/Scene3D';
import SectionDrawing from '../components/SectionDrawing';
import SolidPicker from '../components/SolidPicker';
import { Btn, Chip, Glass, PanelTitle, Segmented, Slider, Stat, Toggle } from '../components/ui';
import { fmt } from '../lib/format';
import { computeSolidMath, Measure } from '../lib/metrics';
import {
  Plane,
  SectionLoop,
  ViewAxis,
  computeSection,
  describeSection,
  planeFromAngles,
  planeFromPoints
} from '../lib/section';
import { anglesFromNormal, sectionIntersections } from '../lib/planes';
import { SOLID_SPECS, SolidKind, buildSolid, defaultParams, specOf } from '../lib/solids';
import { V3 } from '../lib/vec';
import * as THREE from 'three';
import { buildPdf } from '../lib/pdfExport';
import { LabRequest } from '../lib/labBridge';
import {
  LabSavedState,
  SavedModel,
  loadLocalModels,
  saveLocalModels,
  fetchStudentModels,
  createStudentModel,
  updateStudentModel,
  deleteStudentModel,
  isStudentLoggedIn,
  encodeState,
  decodeState
} from '../lib/savedModels';

const COLORS = ['#fb7185', '#22d3ee', '#a78bfa', '#fbbf24', '#34d399'];

interface PlaneCfg {
  id: string;
  theta: number;
  phi: number;
  offset: number;
  color: string;
  visible: boolean;
  plot: boolean;
}

let seq = 1;
const newId = () => `p${Date.now().toString(36)}${seq++}`;

function MeasureRow({ m }: { m: Measure }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-white/[0.06] last:border-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-1 py-2 text-left transition-colors hover:bg-white/[0.03]"
      >
        <span className="text-[12px] text-slate-300">{m.label}</span>
        <span className="flex items-center gap-1.5">
          <span className="mono text-[12.5px] font-semibold text-cyan-100">{fmt(m.value, 3)}</span>
          {m.unit ? <span className="text-[10px] text-slate-500">{m.unit}</span> : null}
          <span className={`text-[9px] text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}>▾</span>
        </span>
      </button>
      {open ? (
        <div className="mb-2 space-y-1 rounded-lg border border-white/[0.07] bg-black/25 px-3 py-2">
          {m.steps.map((s, i) => (
            <div
              key={i}
              className={`mono text-[11.5px] leading-relaxed ${
                i === m.steps.length - 1 ? 'font-semibold text-emerald-300' : 'text-slate-300'
              }`}
            >
              {s}
            </div>
          ))}
          <div className="pt-1 text-[10px] text-slate-500">math.js bilan hisoblangan</div>
        </div>
      ) : null}
    </div>
  );
}

export default function Lab({ initial }: { initial?: LabRequest | null }) {
  const [kind, setKind] = useState<SolidKind>(initial?.kind ?? 'box');
  const [params, setParams] = useState<Record<string, number>>(initial?.params ?? defaultParams('box'));
  const [planes, setPlanes] = useState<PlaneCfg[]>(() =>
    initial?.planes?.length
      ? initial.planes.map((p, i) => ({
          id: newId(),
          theta: p.theta,
          phi: p.phi,
          offset: p.offset,
          color: p.color ?? COLORS[i % COLORS.length],
          visible: true,
          plot: false
        }))
      : [{ id: newId(), theta: 90, phi: 45, offset: 0, color: COLORS[0], visible: true, plot: true }]
  );
  const [activeId, setActiveId] = useState(() => planes[0]?.id ?? '');
  const [mode, setMode] = useState<'angles' | 'points'>('angles');
  const [picks, setPicks] = useState<V3[]>([]);
  const [showPlanes, setShowPlanes] = useState(true);
  const [showPlanesGlobal, setShowPlanesGlobal] = useState(true);
  const [showEdges, setShowEdges] = useState(true);
  const [showVerts, setShowVerts] = useState(false);
  const [separate, setSeparate] = useState(false);
  const [view, setView] = useState<CameraView>('free');
  const [ortho, setOrtho] = useState(false);
  const [axis2d, setAxis2d] = useState<ViewAxis>('true');
  const [labels2d, setLabels2d] = useState(true);
  const [selectedPlane, setSelectedPlane] = useState<string | null>(null);
  const [mtab, setMtab] = useState<'shakl' | 'kesim' | 'hisob'>('kesim');
  const [dtab, setDtab] = useState<'kesim' | 'hisob'>('kesim');

  const glRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraStateRef = useRef<{ position: [number, number, number]; target: [number, number, number]; zoom: number } | null>(null);
  const [cameraState, setCameraState] = useState<{ position: [number, number, number]; target: [number, number, number]; zoom: number } | null>(null);
  const [sceneKey, setSceneKey] = useState(0);
  const [savedModels, setSavedModels] = useState<SavedModel[]>([]);
  const [isStudent, setIsStudent] = useState(false);

  useEffect(() => {
    if (!initial) return;
    setKind(initial.kind);
    setParams(initial.params);
    const next = initial.planes.length
      ? initial.planes.map((p, i) => ({
          id: newId(),
          theta: p.theta,
          phi: p.phi,
          offset: p.offset,
          color: p.color ?? COLORS[i % COLORS.length],
          visible: true,
          plot: false
        }))
      : [{ id: newId(), theta: 0, phi: 0, offset: 0, color: COLORS[0], visible: true, plot: true }];
    setPlanes(next);
    setActiveId(next[0].id);
    setMtabsAfterSeed();
  }, [initial]);

  const setMtabsAfterSeed = () => setMtab('kesim');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const loggedIn = await isStudentLoggedIn();
      if (cancelled) return;
      setIsStudent(loggedIn);
      if (loggedIn) {
        const ms = await fetchStudentModels();
        if (!cancelled) setSavedModels(ms);
      } else {
        setSavedModels(loadLocalModels());
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const m = params.get('m');
      if (m) {
        const st = decodeState(m);
        if (st) applyState(st);
        const url = new URL(window.location.href);
        url.searchParams.delete('m');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // ignore
    }
  }, []);

  const applyState = (s: LabSavedState) => {
    setKind(s.kind);
    setParams(s.params);
    const next = s.planes?.length
      ? s.planes.map((p, i) => ({
          id: newId(),
          theta: p.theta,
          phi: p.phi,
          offset: p.offset,
          color: p.color ?? COLORS[i % COLORS.length],
          visible: p.visible ?? true,
          plot: p.plot ?? false
        }))
      : [{ id: newId(), theta: 90, phi: 45, offset: 0, color: COLORS[0], visible: true, plot: true }];
    setPlanes(next);
    setActiveId(next[0].id);
    setView(s.view ?? 'free');
    setOrtho(s.ortho ?? false);
    setShowPlanes(s.showPlanes ?? true);
    setShowPlanesGlobal(s.showPlanesGlobal ?? true);
    setShowEdges(s.showEdges ?? true);
    setShowVerts(s.showVerts ?? false);
    setSeparate(s.separate ?? false);
    setAxis2d(s.axis2d ?? 'true');
    setLabels2d(s.labels2d ?? true);
    setSelectedPlane(s.selectedPlane ?? null);
    setMode(s.mode ?? 'angles');
    setPicks(s.picks ?? []);
    setCameraState(s.camera ?? null);
    if (s.camera) setSceneKey((k) => k + 1);
    setMtab('kesim');
  };

  const captureState = (): LabSavedState => ({
    kind,
    params,
    planes: planes.map((p) => ({ theta: p.theta, phi: p.phi, offset: p.offset, color: p.color, visible: p.visible, plot: p.plot })),
    view,
    ortho,
    showPlanes,
    showPlanesGlobal,
    showEdges,
    showVerts,
    separate,
    axis2d,
    labels2d,
    selectedPlane,
    mode,
    picks,
    camera: cameraStateRef.current
  });

  const solid = useMemo(() => buildSolid(kind, params), [kind, params]);
  const math = useMemo(() => computeSolidMath(solid), [solid]);
  const spec = specOf(kind);
  const radius = solid.radius;
  const offsetMax = Math.max(0.5, radius * 0.96);
  const active = planes.find((p) => p.id === activeId) ?? planes[0];

  const planeObjects = useMemo(
    () =>
      planes.map((p) => ({
        id: p.id,
        cfg: p,
        plane: planeFromAngles(p.theta, p.phi, Math.max(-offsetMax, Math.min(offsetMax, p.offset)))
      })),
    [planes, offsetMax]
  );

  const sections = useMemo(() => {
    const map: Record<string, SectionLoop[]> = {};
    for (const po of planeObjects) {
      if (!po.cfg.visible) {
        map[po.id] = [];
        continue;
      }
      map[po.id] = computeSection(solid, po.plane);
    }
    return map;
  }, [solid, planeObjects]);

  const stats = useMemo(
    () =>
      planeObjects.map((po) => {
        const loops = sections[po.id] ?? [];
        return {
          id: po.id,
          cfg: po.cfg,
          plane: po.plane,
          loops,
          main: loops[0],
          area: loops.reduce((s, l) => s + l.area, 0),
          perimeter: loops.reduce((s, l) => s + l.perimeter, 0)
        };
      }),
    [planeObjects, sections]
  );

  const intersections = useMemo(
    () => sectionIntersections(solid, planeObjects.map((p) => ({ id: p.id, plane: p.plane, visible: p.cfg.visible }))),
    [solid, planeObjects]
  );

  const selected = stats.find((s) => s.id === selectedPlane) ?? stats[0];
  const info = selected?.main ? describeSection(selected.main, solid.smooth) : null;

  const selectShape = (k: SolidKind) => {
    setKind(k);
    setParams(defaultParams(k));
    setPicks([]);
    setPlanes((prev) =>
      prev.map((p) => ({ ...p, offset: 0, theta: p.theta, phi: p.phi }))
    );
  };

  const updateActive = (patch: Partial<PlaneCfg>) => {
    setPlanes((prev) => prev.map((p) => (p.id === activeId ? { ...p, ...patch } : p)));
  };

  const addPlane = (cfg?: Partial<PlaneCfg>) => {
    if (planes.length >= 5) return;
    const id = newId();
    setPlanes((prev) => [
      ...prev,
      {
        id,
        theta: cfg?.theta ?? 0,
        phi: cfg?.phi ?? 0,
        offset: cfg?.offset ?? 0,
        color: COLORS[prev.length % COLORS.length],
        visible: true,
        plot: true
      }
    ]);
    setActiveId(id);
    setSelectedPlane(id);
  };

  const removePlane = (id: string) => {
    setPlanes((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (activeId === id) setActiveId(next[0]?.id ?? '');
      return next.length ? next : prev;
    });
    setSelectedPlane(null);
  };

  const duplicatePlane = (id: string) => {
    const src = planes.find((p) => p.id === id);
    if (!src || planes.length >= 5) return;
    addPlane({ ...src, offset: src.offset });
  };

  const applyPreset = (theta: number, phi: number, k = 0) => {
    setMode('angles');
    setPicks([]);
    updateActive({ theta, phi, offset: offsetMax * k });
  };

  const handlePick = (p: V3) => {
    setPicks((prev) => (prev.length >= 3 ? [p] : [...prev, p]));
  };

  const createFromPicks = () => {
    if (picks.length < 3) return;
    const plane = planeFromPoints(picks[0], picks[1], picks[2]);
    if (!plane) return;
    const { theta, phi } = anglesFromNormal(plane.n);
    addPlane({ theta, phi, offset: Math.max(-offsetMax, Math.min(offsetMax, plane.d)) });
    setPicks([]);
    setMode('angles');
  };

  const shapePanel = (
    <div className="space-y-3">
      <Glass className="p-3">
        <PanelTitle>Geometrik jism</PanelTitle>
        <SolidPicker kind={kind} onSelect={selectShape} />
      </Glass>

      <Glass className="p-3">
        <PanelTitle right={<span className="text-[10px] text-slate-500">{solid.name}</span>}>O‘lchamlar</PanelTitle>
        {spec.params.map((ps) => (
          <Slider
            key={ps.key}
            label={ps.label}
            value={params[ps.key] ?? ps.def}
            min={ps.min}
            max={ps.max}
            step={ps.step}
            integer={ps.integer}
            onChange={(v) => setParams((prev) => ({ ...prev, [ps.key]: v }))}
          />
        ))}
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <Btn onClick={() => setParams(defaultParams(kind))} className="justify-center text-[11.5px]">
            Tiklash
          </Btn>
          <Btn
            onClick={() => {
              setParams((prev) => {
                const out: Record<string, number> = { ...prev };
                for (const p of spec.params) {
                  if (p.integer) continue;
                  out[p.key] = Number(((p.min + p.max) / 2).toFixed(2));
                }
                return out;
              });
              setPlanes((prev) => prev.map((p) => ({ ...p, offset: 0 })));
            }}
            className="justify-center text-[11.5px]"
          >
            O‘rtacha
          </Btn>
        </div>
      </Glass>

      <Glass className="p-3">
        <PanelTitle right={<span className="text-[10px] text-slate-500">{planes.length} / 5</span>}>
          Kesuvchi tekisliklar
        </PanelTitle>
        <div className="space-y-1">
          {planes.map((p, i) => {
            const st = stats.find((s) => s.id === p.id);
            return (
              <div
                key={p.id}
                className={`rounded-xl border px-2 py-1.5 transition-colors ${
                  activeId === p.id ? 'border-cyan-300/35 bg-cyan-300/[0.08]' : 'border-white/[0.06] bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(p.id);
                      setSelectedPlane(p.id);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color }} />
                    <span className="truncate text-[11.5px] text-slate-200">Tekislik {i + 1}</span>
                    <span className="mono ml-auto shrink-0 text-[10px] text-slate-500">
                      {st?.main ? fmt(st.area, 2) : '—'}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="Ko‘rsatish yoki yashirish"
                    onClick={() => setPlanes((prev) => prev.map((x) => (x.id === p.id ? { ...x, visible: !x.visible } : x)))}
                    className={`rounded px-1 text-[11px] ${p.visible ? 'text-cyan-300' : 'text-slate-600'}`}
                  >
                    {p.visible ? '●' : '○'}
                  </button>
                  <button
                    type="button"
                    aria-label="Nusxa"
                    onClick={() => duplicatePlane(p.id)}
                    className="rounded px-1 text-[11px] text-slate-500 hover:text-slate-200"
                  >
                    ⧉
                  </button>
                  <button
                    type="button"
                    aria-label="O‘chirish"
                    onClick={() => removePlane(p.id)}
                    className="rounded px-1 text-[12px] text-slate-500 hover:text-rose-300"
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <Btn
          onClick={() => addPlane({ theta: 0, phi: 0, offset: 0 })}
          disabled={planes.length >= 5}
          className="mt-2 w-full justify-center text-[11.5px]"
        >
          + Yangi tekislik
        </Btn>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Chip onClick={() => applyPreset(0, 0)}>Gorizontal</Chip>
          <Chip onClick={() => applyPreset(90, 0)}>Vertikal</Chip>
          <Chip onClick={() => applyPreset(90, 45)}>Diagonal</Chip>
          <Chip onClick={() => applyPreset(90, 0, 0.72)}>Chetga</Chip>
          <Chip onClick={() => applyPreset(45, 30)}>Qiyshiq</Chip>
                </div>
      </Glass>

      <Glass className="p-3">
        <PanelTitle right={<span className="text-[10px] text-slate-500">{savedModels.length}</span>}>
          Saqlanganlar
        </PanelTitle>
        {savedModels.length === 0 ? (
          <p className="text-[11px] text-slate-500">Hali saqlanmagan</p>
        ) : (
          <div className="max-h-[200px] space-y-1 overflow-y-auto pr-1 thin-scroll">
            {savedModels.map((m) => (
              <div key={m.id} className="flex items-center gap-1.5 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-1.5">
                <button type="button" onClick={() => handleOpen(m)} className="min-w-0 flex-1 truncate text-left text-[11.5px] text-slate-200 hover:text-cyan-200">
                  {m.name}
                </button>
                <button type="button" onClick={() => handleRename(m)} className="text-[10px] text-slate-500 hover:text-slate-200">✎</button>
                <button type="button" onClick={() => handleDelete(m)} className="text-[10px] text-slate-500 hover:text-rose-300">×</button>
              </div>
            ))}
          </div>
        )}
      </Glass>
    </div>
  );


  const sectionPanel = (
    <div className="space-y-3">
      <Glass className="p-3">
        <PanelTitle
          right={
            <span className="rounded-full border border-rose-300/30 bg-rose-400/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-rose-200">
              multi-section
            </span>
          }
        >
          Tekislik sozlamalari
        </PanelTitle>

        <Segmented
          value={mode}
          onChange={(v) => {
            setMode(v);
            if (v === 'angles') setPicks([]);
          }}
          options={[
            { value: 'angles', label: 'Tekislik' },
            { value: 'points', label: '3 nuqta' }
          ]}
        />

        {mode === 'angles' ? (
          <div className="mt-2">
            <Slider
              label="Nishablik θ"
              value={active?.theta ?? 0}
              min={0}
              max={180}
              step={1}
              unit="°"
              onChange={(v) => updateActive({ theta: v })}
              hint="0° — gorizontal, 90° — vertikal"
            />
            <Slider
              label="Burilish φ"
              value={active?.phi ?? 0}
              min={0}
              max={360}
              step={1}
              unit="°"
              onChange={(v) => updateActive({ phi: v })}
            />
            <Slider
              label="Masofa d (siljish)"
              value={active?.offset ?? 0}
              min={-offsetMax}
              max={offsetMax}
              step={0.05}
              onChange={(v) => updateActive({ offset: v })}
              hint="n · x = d — tekislik markazdan siljishi"
            />
            <div className="mt-1.5 flex items-center gap-1.5">
              <span className="text-[10.5px] text-slate-500">Rang</span>
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`rang ${c}`}
                  onClick={() => updateActive({ color: c })}
                  className={`h-6 w-6 rounded-lg border-2 transition-transform ${
                    active?.color === c ? 'scale-110 border-white' : 'border-white/15'
                  }`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-2 space-y-2">
            <p className="text-[11px] leading-relaxed text-slate-400">
              Shakl yuzasiga 3 ta nuqta qo‘ying — yangi tekislik shu nuqtalar orqali o‘tadi.
            </p>
            <div className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-black/25 px-2.5 py-1.5">
              <span className="text-[11px] text-slate-300">
                Nuqtalar: <span className="mono text-cyan-200">{picks.length}</span> / 3
              </span>
              <Btn onClick={() => setPicks([])} className="px-2 py-1 text-[11px]">
                Tozalash
              </Btn>
            </div>
            <div className="space-y-1">
              {picks.map((p, i) => (
                <div
                  key={i}
                  className="mono flex items-center justify-between rounded-md bg-white/[0.04] px-2 py-1 text-[10.5px] text-slate-300"
                >
                  <span className="text-amber-200">{['A', 'B', 'C'][i]}</span>
                  <span>
                    ({fmt(p[0], 2)}; {fmt(p[1], 2)}; {fmt(p[2], 2)})
                  </span>
                </div>
              ))}
              {picks.length < 3 ? (
                <div className="rounded-md border border-dashed border-white/10 px-2 py-2 text-center text-[10.5px] text-slate-500">
                  Yana {3 - picks.length} ta nuqta qo‘ying
                </div>
              ) : null}
            </div>
            <Btn
              primary
              disabled={picks.length < 3 || planes.length >= 5}
              onClick={createFromPicks}
              className="w-full justify-center text-[11.5px]"
            >
              Kesim qo‘shish
            </Btn>
          </div>
        )}

        <div className="mt-2 border-t border-white/[0.07] pt-1">
          <Toggle label="Barcha tekisliklarni ko‘rsatish" checked={showPlanesGlobal} onChange={setShowPlanesGlobal} />
          <Toggle label="Kesimni rang bilan ajratish" checked={showPlanes} onChange={setShowPlanes} />
          {planes.length === 1 ? (
            <Toggle label="Kesimni shakldan ajratish" checked={separate} onChange={setSeparate} />
          ) : null}
          <Toggle label="Qirralarni ko‘rsatish" checked={showEdges} onChange={setShowEdges} />
          <Toggle label="Uchlarni ko‘rsatish" checked={showVerts} onChange={setShowVerts} />
        </div>
      </Glass>

      <Glass className="p-3">
        <PanelTitle right={<span className="text-[10px] text-slate-500">{stats.filter((s) => s.main).length} ta kesim</span>}>
          Kesimlar
        </PanelTitle>
        <div className="max-h-[196px] space-y-1.5 overflow-y-auto pr-1 thin-scroll">
          {stats.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedPlane(s.id)}
              className={`flex w-full items-center gap-2 rounded-xl border px-2 py-1.5 text-left transition-colors ${
                selected?.id === s.id
                  ? 'border-white/20 bg-white/[0.07]'
                  : 'border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.05]'
              } ${s.cfg.visible ? '' : 'opacity-45'}`}
            >
              <span className="h-7 w-9 shrink-0 overflow-hidden rounded-md border border-white/10 bg-[#060b14]">
                {s.main ? (
                  <SectionDrawing loop={s.main} axis="true" />
                ) : (
                  <span className="flex h-full items-center justify-center text-[8px] text-slate-600">—</span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: s.cfg.color }} />
                  <span className="text-[11.5px] text-slate-200">Kesim {i + 1}</span>
                  <span className="ml-auto mono text-[10px] text-cyan-200">{fmt(s.area, 2)}</span>
                </span>
                <span className="mono block text-[9.5px] text-slate-500">
                  P = {fmt(s.perimeter, 2)} · {s.main ? `${s.main.sides} qirra` : 'kesim yo‘q'}
                </span>
              </span>
            </button>
          ))}
        </div>
      </Glass>

      <Glass className="p-3">
        <PanelTitle right={selected?.main ? (
          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold" style={{ color: selected.cfg.color }}>
            {solid.smooth && selected.main.sides >= 20 ? 'silliq kesim' : `${selected.main.sides} qirra`}
          </span>
        ) : null}>
          Kesim natijasi
        </PanelTitle>

        {!selected?.main ? (
          <div className="rounded-xl border border-dashed border-white/12 px-3 py-5 text-center">
            <p className="text-[12px] text-slate-400">
              {mode === 'points' && picks.length < 3
                ? 'Tekislik uchun 3 ta nuqta tanlang'
                : 'Bu tekislik shaklni kesmayapti — masofani o‘zgartiring'}
            </p>
          </div>
        ) : (
          <>
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
                <div className="text-[13px] font-semibold text-white">{info?.name}</div>
                <div className="text-[10px] text-slate-500">{info?.note}</div>
              </div>
              {info?.regular ? (
                <span className="rounded-full border border-emerald-300/30 bg-emerald-400/10 px-2 py-0.5 text-[9px] font-semibold uppercase text-emerald-300">
                  muntazam
                </span>
              ) : null}
            </div>
            <div className="mb-2 grid grid-cols-2 gap-1.5">
              <Stat label="Kesim yuzasi" value={fmt(selected.main.area, 3)} unit="kv.b." accent />
              <Stat label="Kesim perimetri" value={fmt(selected.main.perimeter, 3)} unit="birlik" />
            </div>
            <div className="mb-2 flex gap-1">
              {(
                [
                  ['true', 'Haqiqiy'],
                  ['front', 'Old'],
                  ['side', 'Yon'],
                  ['top', 'Yuqori']
                ] as [ViewAxis, string][]
              ).map(([v, l]) => (
                <Chip key={v} active={axis2d === v} onClick={() => setAxis2d(v)} className="flex-1 justify-center text-[11px]">
                  {l}
                </Chip>
              ))}
            </div>
            <div className="relative h-[180px] w-full overflow-hidden rounded-xl border border-white/[0.07] bg-[#060b14]">
              <SectionDrawing loop={selected.main} axis={axis2d} showLabels={labels2d} />
              <button
                type="button"
                onClick={() => setLabels2d((v) => !v)}
                className="absolute right-1.5 top-1.5 rounded-md border border-white/10 bg-black/50 px-1.5 py-0.5 text-[9.5px] text-slate-300"
              >
                {labels2d ? 'o‘lchamlar ✓' : 'o‘lchamlar'}
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-white/[0.07] bg-black/25 px-2 py-1.5">
              <span className="text-[10px] text-slate-400">Tekislik tenglamasi</span>
              <span className="mono text-[10.5px] text-slate-200">
                {fmt(selected.plane.n[0], 2)}x + {fmt(selected.plane.n[1], 2)}y + {fmt(selected.plane.n[2], 2)}z ={' '}
                {fmt(selected.plane.d, 2)}
              </span>
            </div>
          </>
        )}
      </Glass>

      <Glass className="p-3">
        <PanelTitle right={<span className="text-[10px] text-amber-200">{intersections.length} ta</span>}>
          Kesishish chiziqlari
        </PanelTitle>
        {intersections.length === 0 ? (
          <p className="text-[11px] leading-relaxed text-slate-500">
            Kamida ikkita ko‘rinadigan tekislik qo‘shing. Tekisliklar kesishsa, ularning umumiy chizig‘i jism ichida
            sariq rangda ko‘rsatiladi.
          </p>
        ) : (
          <div className="space-y-1">
            {intersections.map((l, i) => {
              const a = stats.find((s) => s.id === l.fromPlane);
              const b = stats.find((s) => s.id === l.toPlane);
              const ia = stats.findIndex((s) => s.id === l.fromPlane) + 1;
              const ib = stats.findIndex((s) => s.id === l.toPlane) + 1;
              return (
                <div key={i} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-2 py-1 text-[10.5px]">
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: a?.cfg.color }} />
                    {ia}
                    <span className="text-slate-500">↔</span>
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: b?.cfg.color }} />
                    {ib}
                  </span>
                  <span className="mono text-amber-200">ℓ = {fmt(l.length, 3)}</span>
                </div>
              );
            })}
          </div>
        )}
      </Glass>
    </div>
  );

  const mathPanel = (
    <div className="space-y-3">
      <Glass className="p-3">
        <PanelTitle right={<span className="text-[10px] text-slate-500">real vaqt</span>}>Hisob-kitoblar</PanelTitle>
        <div className="mb-1 flex flex-wrap gap-1">
          {math.symbols.map((s) => (
            <span
              key={s.symbol}
              className="rounded-md border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 text-[10px] text-slate-300"
            >
              <span className="mono text-cyan-200">{s.symbol}</span> = {fmt(s.value, 2)}
            </span>
          ))}
        </div>
        <div className="mt-1.5">
          {math.measures.map((m) => (
            <MeasureRow key={m.key} m={m} />
          ))}
        </div>
        <p className="mt-2 px-1 text-[10px] leading-relaxed text-slate-500">
          Har bir qatorga bosing — formula, qiymatlar va bosqichma-bosqich yechim ochiladi.
        </p>
      </Glass>

      {stats
        .filter((s) => s.main)
        .map((s, i) => (
          <Glass key={s.id} className="p-3">
            <PanelTitle right={<span className="mono text-[10px]" style={{ color: s.cfg.color }}>{fmt(s.area, 3)}</span>}>
              Kesim {i + 1} hisobi
            </PanelTitle>
            <div className="space-y-1.5">
              <div className="rounded-lg border border-white/[0.07] bg-black/25 px-2.5 py-2">
                <div className="label normal-case tracking-normal text-slate-400">Yuzа (shoelace)</div>
                <div className="mono text-[11.5px] text-slate-300">A = ½ |Σ (xᵢyᵢ₊₁ − xᵢ₊₁yᵢ)|</div>
                <div className="mono text-[11.5px] text-emerald-300">A = {fmt(s.area, 4)} kv. birlik</div>
              </div>
              <div className="rounded-lg border border-white/[0.07] bg-black/25 px-2.5 py-2">
                <div className="label normal-case tracking-normal text-slate-400">Perimetr</div>
                <div className="mono text-[11.5px] text-slate-300">P = Σ |Kᵢ₊₁ − Kᵢ|</div>
                <div className="mono text-[11.5px] text-emerald-300">P = {fmt(s.perimeter, 4)} birlik</div>
              </div>
              <div className="rounded-lg border border-white/[0.07] bg-black/25 px-2.5 py-2">
                <div className="label normal-case tracking-normal text-slate-400">Tekislik</div>
                <div className="mono text-[11.5px] text-slate-300">
                  {fmt(s.plane.n[0], 3)}x + {fmt(s.plane.n[1], 3)}y + {fmt(s.plane.n[2], 3)}z = {fmt(s.plane.d, 3)}
                </div>
                <div className="mono mt-0.5 text-[10px] text-slate-500">
                  θ = {Math.round(s.cfg.theta)}°, φ = {Math.round(s.cfg.phi)}°, d = {fmt(s.cfg.offset, 2)}
                </div>
              </div>
            </div>
          </Glass>
        ))}
    </div>
  );

  const visiblePlanes = planeObjects.filter((p) => p.cfg.visible && p.cfg.plot && showPlanesGlobal);

  const handleSave = async () => {
    const name = window.prompt('Model nomi:', `Model ${savedModels.length + 1}`);
    if (!name) return;
    const state = captureState();
    if (isStudent) {
      const m = await createStudentModel(name, state);
      if (m) setSavedModels((prev) => [m, ...prev]);
      else {
        const local: SavedModel = { id: `local-${Date.now()}`, name, state, source: 'local' };
        const next = [local, ...savedModels];
        setSavedModels(next);
        saveLocalModels(next);
      }
    } else {
      const local: SavedModel = { id: `local-${Date.now()}`, name, state, source: 'local' };
      const next = [local, ...savedModels];
      setSavedModels(next);
      saveLocalModels(next);
    }
  };

  const handleOpen = (m: SavedModel) => {
    applyState(m.state);
  };

  const handleRename = async (m: SavedModel) => {
    const name = window.prompt('Yangi nom:', m.name);
    if (!name || name === m.name) return;
    if (m.source === 'remote') {
      await updateStudentModel(m.id, { name });
    }
    setSavedModels((prev) => prev.map((x) => (x.id === m.id ? { ...x, name } : x)));
    if (m.source === 'local') {
      const next = savedModels.map((x) => (x.id === m.id ? { ...x, name } : x));
      saveLocalModels(next);
    }
  };

  const handleDelete = async (m: SavedModel) => {
    if (!window.confirm(`"${m.name}" o'chirilsinmi?`)) return;
    if (m.source === 'remote') await deleteStudentModel(m.id);
    const next = savedModels.filter((x) => x.id !== m.id);
    setSavedModels(next);
    if (m.source === 'local') saveLocalModels(next);
  };

  const handleShare = async () => {
    const state = captureState();
    const code = encodeState(state);
    const url = `${window.location.origin}${window.location.pathname}?m=${code}`;
    try {
      await navigator.clipboard.writeText(url);
      window.alert('Havola nusxalandi');
    } catch {
      window.prompt('Havola:', url);
    }
  };

  const handlePng = () => {
    const canvas = glRef.current?.domElement;
    if (!canvas) { window.alert('3D ko\'rinish topilmadi'); return; }
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `geonix-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  const handlePdf = () => {
    const canvas = glRef.current?.domElement;
    if (!canvas) { window.alert('3D ko\'rinish topilmadi'); return; }
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const base64 = dataUrl.split(',')[1];
    const imgW = canvas.width;
    const imgH = canvas.height;
    const shapeName = spec.name;
    const paramsText = spec.params.map((ps) => `${ps.label}: ${params[ps.key] ?? ps.def}`).join('\n');
    const measures = math.measures.map((m) => `${m.label}: ${fmt(m.value, 3)} ${m.unit || ''}`).join('\n');
    const pdfBytes = buildPdf({ imageBase64: base64, imageW: imgW, imageH: imgH, title: shapeName, paramsText, measures });
    const blob = new Blob([pdfBytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `geonix-${Date.now()}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="h-full overflow-y-auto px-3 pb-[calc(4.5rem+env(safe-area-inset-bottom))] pt-3 thin-scroll lg:grid lg:h-full lg:grid-cols-[272px_minmax(0,1fr)_368px] lg:gap-3 lg:overflow-hidden lg:pb-3">
      <aside className="hidden min-h-0 overflow-y-auto pr-0.5 thin-scroll lg:block">{shapePanel}</aside>

      <section className="relative h-[42dvh] min-h-[280px] w-full lg:h-full">
        <Glass className="flex h-full flex-col overflow-hidden">
          <div className="flex flex-wrap items-center gap-1.5 border-b border-white/[0.06] px-2 py-1.5">
            <Btn onClick={handleSave} className="px-2 py-1 text-[11px]">Saqlash</Btn>
            <Btn onClick={handleShare} className="px-2 py-1 text-[11px]">Havola</Btn>
            <Btn onClick={handlePng} className="px-2 py-1 text-[11px]">PNG</Btn>
            <Btn onClick={handlePdf} className="px-2 py-1 text-[11px]">PDF</Btn>
          </div>
          <div className="relative min-h-0 flex-1">
            <Scene3D
            key={sceneKey}
            items={[
              {
                id: 'main',
                solid,
                sections: showPlanes
                  ? stats
                      .filter((s) => s.cfg.visible && s.main)
                      .map((s) => ({ loops: s.loops, color: s.cfg.color, opacity: 0.58 }))
                  : [],
                plane: planes.length === 1 ? planeObjects[0]?.plane ?? null : null,
                separate: planes.length === 1 ? separate : false,
                planeList: visiblePlanes.map((p) => ({ plane: p.plane, color: p.cfg.color })),
                showEdges,
                showVertices: showVerts
              }
            ]}
            view={view}
            ortho={ortho}
            showAxes
            showGrid
            picks={mode === 'points' ? picks : []}
            onPick={mode === 'points' ? handlePick : undefined}
            segments={intersections.map((l) => ({ a: l.a, b: l.b, color: '#fbbf24' }))}
            glRef={glRef}
            cameraState={cameraState}
            cameraStateRef={cameraStateRef}
          />
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5">
            <div className="pointer-events-auto flex flex-wrap gap-1 rounded-xl border border-white/10 bg-black/40 p-1 backdrop-blur-xl">
              {(
                [
                  ['free', '3D'],
                  ['front', 'Old'],
                  ['side', 'Yon'],
                  ['top', 'Yuqori']
                ] as [CameraView, string][]
              ).map(([v, l]) => (
                <Chip key={v} active={view === v} onClick={() => setView(v)} className="px-2 py-1 text-[11px]">
                  {l}
                </Chip>
              ))}
              <Chip active={ortho} onClick={() => setOrtho((v) => !v)} className="px-2 py-1 text-[11px]" title="Ortogonal proyeksiya">
                ∥
              </Chip>
            </div>
            <div className="pointer-events-none hidden rounded-xl border border-white/10 bg-black/40 px-2 py-1 text-[10px] text-slate-300 backdrop-blur-xl sm:block">
              {mode === 'points' ? 'Yuzaga 3 nuqta qo‘ying' : `${planes.length} tekislik · aylantirish: sichqoncha / barmoq`}
            </div>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-2.5">
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-[10px] text-slate-300 backdrop-blur-xl">
                V = <span className="mono text-cyan-200">{fmt(math.measures[0]?.value ?? 0, 2)}</span>
              </span>
              <span className="rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-[10px] text-slate-300 backdrop-blur-xl">
                S = <span className="mono text-cyan-200">{fmt(math.measures[1]?.value ?? 0, 2)}</span>
              </span>
              {stats.filter((s) => s.main).map((s, i) => (
                <span
                  key={s.id}
                  className="rounded-lg border px-2 py-1 text-[10px] backdrop-blur-xl"
                  style={{ borderColor: `${s.cfg.color}55`, background: `${s.cfg.color}1f`, color: '#fff' }}
                >
                  A{i + 1} = <span className="mono">{fmt(s.area, 2)}</span>
                </span>
              ))}
            </div>
            {selected?.main ? (
              <span className="hidden rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-[10px] text-slate-300 backdrop-blur-xl sm:block">
                {info?.name}
              </span>
            ) : null}
          </div>
        </Glass>
      </section>

      <div className="mt-3 lg:hidden">
        <div className="mb-2 grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-black/30 p-1">
          {(
            [
              ['shakl', 'Shakl'],
              ['kesim', 'Kesim'],
              ['hisob', 'Hisob']
            ] as ['shakl' | 'kesim' | 'hisob', string][]
          ).map(([v, l]) => (
            <button
              key={v}
              type="button"
              onClick={() => setMtab(v)}
              className={`rounded-lg px-2 py-1.5 text-[12px] font-medium transition-all ${
                mtab === v ? 'bg-white/[0.14] text-white' : 'text-slate-400'
              }`}
            >
              {l}
            </button>
          ))}
        </div>
        {mtab === 'shakl' ? shapePanel : mtab === 'kesim' ? sectionPanel : mathPanel}
      </div>

      <aside className="hidden min-h-0 flex-col gap-2 overflow-y-auto pl-0.5 thin-scroll lg:flex">
        <Segmented
          value={dtab}
          onChange={setDtab}
          options={[
            { value: 'kesim', label: `Kesimlar (${stats.filter((s) => s.main).length})` },
            { value: 'hisob', label: 'Hisob' }
          ]}
        />
        {dtab === 'kesim' ? sectionPanel : mathPanel}
      </aside>
    </div>
  );
}
