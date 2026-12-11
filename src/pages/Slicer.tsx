import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import Scene3D from '../components/Scene3D';
import SolidPicker from '../components/SolidPicker';
import { Btn, Chip, Glass, PanelTitle, Segmented, Slider, Stat } from '../components/ui';
import { fmt } from '../lib/format';
import { computeSolidMath } from '../lib/metrics';
import { SOLID_SPECS, SolidKind, buildSolid, defaultParams, specOf } from '../lib/solids';
import { SliceAxis, extrudeLoops, sliceSolid } from '../lib/layers';
import { planeFromAngles } from '../lib/section';
import { V3 } from '../lib/vec';

const LAYER_COLORS = ['#22d3ee', '#38bdf8', '#818cf8', '#a78bfa', '#e879f9', '#f472b6'];

export default function Slicer() {
  const [kind, setKind] = useState<SolidKind>('cylinder');
  const [params, setParams] = useState<Record<string, number>>(defaultParams('cylinder'));
  const [axis, setAxis] = useState<SliceAxis>('y');
  const [angle, setAngle] = useState(30);
  const [count, setCount] = useState(12);
  const [gap, setGap] = useState(0);
  const [reveal, setReveal] = useState(12);
  const [playing, setPlaying] = useState(false);
  const [showSolid, setShowSolid] = useState(true);
  const timer = useRef<number | null>(null);

  const solid = useMemo(() => buildSolid(kind, params), [kind, params]);
  const spec = specOf(kind);
  const exact = useMemo(() => {
    const m = computeSolidMath(solid).measures.find((x) => x.key === 'V');
    return m?.value ?? 0;
  }, [solid]);
  const customNormal = useMemo(() => planeFromAngles(angle, 0, 0).n, [angle]);

  const slice = useMemo(
    () => sliceSolid(solid, axis, count, customNormal),
    [solid, axis, count, customNormal]
  );

  const n = slice.layers.length;
  useEffect(() => {
    setReveal(n);
  }, [n, kind, axis, count]);

  useEffect(() => {
    if (!playing) {
      if (timer.current) window.clearInterval(timer.current);
      return;
    }
    setReveal(0);
    timer.current = window.setInterval(() => {
      setReveal((prev) => {
        if (prev >= n) {
          setPlaying(false);
          return n;
        }
        return prev + 1;
      });
    }, Math.max(60, 1100 / Math.max(1, n)));
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [playing, n]);

  const meshes = useMemo(() => {
    const out: { id: string; geometry: THREE.BufferGeometry; color: string; opacity?: number }[] = [];
    const centerIdx = (n - 1) / 2;
    for (const layer of slice.layers) {
      if (!layer.loops.length || layer.index >= reveal) continue;
      const shift = gap * (slice.max - slice.min) * 0.55 * ((layer.index - centerIdx) / Math.max(1, n - 1));
      const pos = extrudeLoops(layer.loops, slice.normal, layer.from + shift, layer.to + shift);
      if (!pos.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      out.push({ id: `L${layer.index}`, geometry: g, color: LAYER_COLORS[layer.index % LAYER_COLORS.length], opacity: 0.6 });
    }
    return out;
  }, [slice, gap, reveal, n]);

  useEffect(
    () => () => meshes.forEach((m) => m.geometry.dispose()),
    [meshes]
  );

  const approx = useMemo(() => slice.layers.reduce((s, l) => s + l.volume, 0), [slice]);
  const relErr = exact > 1e-9 ? (Math.abs(approx - exact) / exact) * 100 : 0;
  const visible = slice.layers.slice(0, reveal);
  const maxArea = Math.max(...slice.layers.map((l) => l.area), 1e-6);
  const avgThickness = slice.layers[0]?.thickness ?? 0;

  const changeKind = (k: SolidKind) => {
    setKind(k);
    setParams(defaultParams(k));
    setPlaying(false);
    setGap(0);
  };

  const axisLabel = axis === 'x' ? 'X' : axis === 'y' ? 'Y' : axis === 'z' ? 'Z' : `θ = ${angle}°`;

  const controls = (
    <div className="space-y-3">
      <Glass className="p-3">
        <PanelTitle>Jism</PanelTitle>
        <SolidPicker kind={kind} onSelect={changeKind} />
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
      </Glass>

      <Glass className="p-3">
        <PanelTitle>Kesish yo‘nalishi</PanelTitle>
        <Segmented
          value={axis}
          onChange={(v) => {
            setAxis(v);
            setPlaying(false);
          }}
          options={[
            { value: 'y', label: 'Gorizontal' },
            { value: 'x', label: 'Vertikal X' },
            { value: 'z', label: 'Vertikal Z' },
            { value: 'custom', label: 'Ixtiyoriy' }
          ]}
        />
        {axis === 'custom' ? (
          <Slider
            label="Tekislik nishabligi θ"
            value={angle}
            min={0}
            max={180}
            step={1}
            unit="°"
            onChange={setAngle}
            hint="0° — gorizontal, 90° — vertikal"
          />
        ) : null}
        <Slider
          label="Qatlamlar soni"
          value={count}
          min={4}
          max={40}
          step={1}
          integer
          onChange={(v) => {
            setCount(v);
            setPlaying(false);
          }}
        />
        <Slider
          label="Qatlamlar orasidagi masofa"
          value={gap}
          min={0}
          max={1}
          step={0.02}
          onChange={setGap}
          hint="Qatlamlarni bir-biridan uzoqlashtiradi"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Chip active={showSolid} onClick={() => setShowSolid((v) => !v)}>
            Asl jism
          </Chip>
          <Chip onClick={() => setPlaying(true)}>▶ Animatsiya</Chip>
          <Chip onClick={() => { setPlaying(false); setReveal(n); setGap(0); }}>To‘liq</Chip>
        </div>
      </Glass>

      <Glass className="p-3">
        <PanelTitle right={<span className="mono text-[10px] text-slate-500">{axisLabel}</span>}>
          Qatlamlar
        </PanelTitle>
        <div className="max-h-[230px] space-y-0.5 overflow-y-auto pr-1 thin-scroll">
          {visible.map((l) => (
            <div key={l.index} className="flex items-center gap-2 rounded-lg bg-white/[0.025] px-2 py-1">
              <span
                className="h-2 w-2 shrink-0 rounded-sm"
                style={{ background: LAYER_COLORS[l.index % LAYER_COLORS.length] }}
              />
              <span className="mono w-5 shrink-0 text-[9.5px] text-slate-500">{l.index + 1}</span>
              <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                <span
                  className="absolute inset-y-0 left-0 rounded-full"
                  style={{
                    width: `${Math.max(3, (l.area / maxArea) * 100)}%`,
                    background: LAYER_COLORS[l.index % LAYER_COLORS.length]
                  }}
                />
              </span>
              <span className="mono w-14 shrink-0 text-right text-[10px] text-cyan-100">{fmt(l.area, 2)}</span>
            </div>
          ))}
          {!visible.length ? <p className="py-3 text-center text-[11px] text-slate-500">Qatlamlar yo‘q</p> : null}
        </div>
        <p className="mt-1.5 text-[10px] text-slate-500">
          Har bir qator — qatlam kesim yuzasi (kv. birlik). Soni: {reveal} / {n}
        </p>
      </Glass>
    </div>
  );

  return (
    <div className="h-full overflow-y-auto px-3 pb-[calc(4.5rem+env(safe-area-inset-bottom))] pt-3 thin-scroll lg:grid lg:h-full lg:grid-cols-[290px_minmax(0,1fr)_352px] lg:gap-3 lg:overflow-hidden lg:pb-3">
      <aside className="mb-3 space-y-3 lg:mb-0 lg:min-h-0 lg:overflow-y-auto lg:pr-0.5 thin-scroll">{controls}</aside>

      <section className="relative mb-3 h-[42dvh] min-h-[280px] lg:mb-0 lg:h-full">
        <Glass className="h-full overflow-hidden">
          <Scene3D
            items={
              showSolid
                ? [{ id: 'solid', solid, color: '#9fe8ff', opacity: 0.07, showEdges: true }]
                : []
            }
            meshes={meshes}
            view="free"
            showAxes
            showGrid
          />
          <div className="pointer-events-none absolute left-2 top-2 flex flex-wrap gap-1">
            <span className="rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-[10px] text-slate-300 backdrop-blur-xl">
              {n} qatlam · {axisLabel}
            </span>
            <span className="rounded-lg border border-cyan-300/25 bg-cyan-400/10 px-2 py-1 text-[10px] text-cyan-100 backdrop-blur-xl">
              V ≈ {fmt(approx, 2)}
            </span>
          </div>
          <div className="pointer-events-none absolute bottom-2 left-2 rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-[10px] text-slate-300 backdrop-blur-xl">
            {playing ? 'Animatsiya ketmoqda…' : 'Qatlamlarni ko‘rish uchun animatsiyani yoqing'}
          </div>
        </Glass>
      </section>

      <aside className="space-y-3 lg:min-h-0 lg:overflow-y-auto lg:pl-0.5 thin-scroll">
        <Glass className="p-3">
          <PanelTitle right={<span className="text-[10px] text-slate-500">taqqoslash</span>}>Hajm tahlili</PanelTitle>
          <div className="grid grid-cols-2 gap-1.5">
            <Stat label="Aniq hajm (formula)" value={fmt(exact, 3)} unit="kub birlik" />
            <Stat label="Qatlamlar yig‘indisi" value={fmt(approx, 3)} unit="kub birlik" accent />
            <Stat label="Farq" value={fmt(Math.abs(approx - exact), 3)} unit="kub birlik" />
            <Stat label="Nisbiy xato" value={`${fmt(relErr, 2)} %`} />
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400 transition-all"
              style={{ width: `${Math.min(100, Math.max(2, 100 - relErr * 8))}%` }}
            />
          </div>
          <p className="mt-1.5 text-[10px] leading-relaxed text-slate-500">
            Har bir qatlam hajmi Simpson qoidasi bilan uchta kesim yuzasidan hisoblanadi. Qatlam soni ortishi bilan
            yig‘indi aniq hajmga yaqinlashadi.
          </p>
        </Glass>

        <Glass className="p-3">
          <PanelTitle>Integral tushuntirish</PanelTitle>
          <div className="space-y-1.5 rounded-xl border border-white/[0.07] bg-black/25 px-3 py-2">
            <div className="mono text-[12px] text-slate-200">V = ∫ A(t) dt</div>
            <div className="mono text-[11px] text-slate-400">
              V ≈ Σ A(tᵢ) · Δt, Δt = {fmt(avgThickness, 3)}
            </div>
            <div className="mono text-[11px] text-emerald-300">
              V = Σ ({n} ta qatlam) = {fmt(approx, 3)}
            </div>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
            Jismni {axisLabel} yo‘nalishida {n} ta yupqa qatlamga ajratdik. Har bir qatlamning kesim yuzasi A(tᵢ)
            haqiqiy tekislik kesimi algoritmi bilan topiladi. Qatlam qanchalik yupqa bo‘lsa, to‘rtburchaklar yig‘indisi
            integralga shunchalik yaqin bo‘ladi.
          </p>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            <Stat label="Qatlam" value={`${n}`} />
            <Stat label="Δt" value={fmt(avgThickness, 2)} />
            <Stat label="Aniqlik" value={`${fmt(Math.max(0, 100 - relErr), 1)}%`} accent />
          </div>
        </Glass>

        <Glass className="p-3">
          <PanelTitle>Qatlam jadvali</PanelTitle>
          <div className="max-h-[240px] overflow-y-auto pr-1 thin-scroll">
            <table className="w-full text-left">
              <thead className="sticky top-0 bg-[#0a0f19]">
                <tr className="text-[9.5px] uppercase tracking-wider text-slate-500">
                  <th className="py-1 font-medium">#</th>
                  <th className="py-1 font-medium">t oralig‘i</th>
                  <th className="py-1 text-right font-medium">Yuza</th>
                  <th className="py-1 text-right font-medium">Hajm</th>
                </tr>
              </thead>
              <tbody>
                {slice.layers.map((l) => (
                  <tr key={l.index} className="border-t border-white/[0.05] text-[10px] text-slate-400">
                    <td className="py-0.5">{l.index + 1}</td>
                    <td className="mono py-0.5">
                      {fmt(l.from, 2)}…{fmt(l.to, 2)}
                    </td>
                    <td className="mono py-0.5 text-right text-slate-300">{fmt(l.area, 2)}</td>
                    <td className="mono py-0.5 text-right text-cyan-100">{fmt(l.volume, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Glass>
      </aside>
    </div>
  );
}
