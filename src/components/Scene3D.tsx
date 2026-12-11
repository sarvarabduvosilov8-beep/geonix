import { MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, ThreeEvent, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Solid } from '../lib/solids';
import { Plane, SectionLoop } from '../lib/section';
import { V3, add, cross, dot, normalize, scale, sub } from '../lib/vec';

export type CameraView = 'free' | 'front' | 'side' | 'top';

export interface SectionGroup {
  loops: SectionLoop[];
  color: string;
  opacity?: number;
}

export interface PlaneOverlay {
  plane: Plane;
  color: string;
  size?: number;
}

export interface ScenePoint {
  p: V3;
  label?: string;
  color?: string;
  size?: number;
}

export interface SceneSegment {
  a: V3;
  b: V3;
  color?: string;
  width?: number;
}

export interface SceneItem {
  id: string;
  solid: Solid;
  color?: string;
  opacity?: number;
  section?: SectionLoop[];
  sections?: SectionGroup[];
  plane?: Plane | null;
  planeList?: PlaneOverlay[];
  showPlane?: boolean;
  separate?: boolean;
  showEdges?: boolean;
  showVertices?: boolean;
  position?: V3;
  rotation?: V3;
  dims?: string;
  mesh?: THREE.BufferGeometry | null;
  meshOpacity?: number;
  meshColor?: string;
  meshEdges?: boolean;
}

interface Props {
  items: SceneItem[];
  view?: CameraView;
  ortho?: boolean;
  showAxes?: boolean;
  showGrid?: boolean;
  picks?: V3[];
  points?: ScenePoint[];
  segments?: SceneSegment[];
  planes?: PlaneOverlay[];
  meshes?: { id: string; geometry: THREE.BufferGeometry; color: string; opacity?: number }[];
  onPick?: (p: V3) => void;
  glRef?: MutableRefObject<THREE.WebGLRenderer | null>;
  cameraState?: { position: [number, number, number]; target: [number, number, number]; zoom: number } | null;
  cameraStateRef?: MutableRefObject<{ position: [number, number, number]; target: [number, number, number]; zoom: number } | null>;
  className?: string;
  overlay?: React.ReactNode;
}

const EDGE_COLOR = '#7fe9ff';
const SECTION_COLOR = '#fb7185';

function solidGeometry(solid: Solid): THREE.BufferGeometry {
  const pos: number[] = [];
  for (const f of solid.faces) {
    for (let i = 1; i < f.length - 1; i++) {
      const a = solid.vertices[f[0]];
      const b = solid.vertices[f[i]];
      const c = solid.vertices[f[i + 1]];
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function edgeGeometry(solid: Solid): THREE.BufferGeometry {
  const pos: number[] = [];
  for (const [i, j] of solid.edges) {
    const a = solid.vertices[i];
    const b = solid.vertices[j];
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

function sectionGeometry(loops: SectionLoop[], offset: V3): THREE.BufferGeometry {
  const pos: number[] = [];
  for (const loop of loops) {
    const c = add(loop.centroid, offset);
    for (let i = 0; i < loop.points.length; i++) {
      const a = add(loop.points[i], offset);
      const b = add(loop.points[(i + 1) % loop.points.length], offset);
      pos.push(c[0], c[1], c[2], a[0], a[1], a[2], b[0], b[1], b[2]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function sectionOutline(loops: SectionLoop[], offset: V3): THREE.BufferGeometry {
  const pos: number[] = [];
  for (const loop of loops) {
    for (let i = 0; i < loop.points.length; i++) {
      const a = add(loop.points[i], offset);
      const b = add(loop.points[(i + 1) % loop.points.length], offset);
      pos.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

function planeGeometry(plane: Plane, size: number): THREE.BufferGeometry {
  const n = normalize(plane.n);
  const u = normalize(Math.abs(n[1]) < 0.9 ? cross([0, 1, 0], n) : cross([1, 0, 0], n));
  const v = cross(n, u);
  const c = scale(n, plane.d);
  const corners: V3[] = [
    add(c, add(scale(u, -size), scale(v, -size))),
    add(c, add(scale(u, size), scale(v, -size))),
    add(c, add(scale(u, size), scale(v, size))),
    add(c, add(scale(u, -size), scale(v, size)))
  ];
  const pos: number[] = [];
  for (let i = 1; i < 3; i++) {
    const a = corners[0];
    const b = corners[i];
    const d = corners[i + 1];
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const border: number[] = [];
  for (let i = 0; i < 4; i++) {
    const a = corners[i];
    const b = corners[(i + 1) % 4];
    border.push(a[0], a[1], a[2], b[0], b[1], b[2]);
  }
  const gb = new THREE.BufferGeometry();
  gb.setAttribute('position', new THREE.Float32BufferAttribute(border, 3));
  (g as THREE.BufferGeometry & { border?: THREE.BufferGeometry }).border = gb;
  return g;
}

function VertexDots({ solid }: { solid: Solid }) {
  const geo = useMemo(() => new THREE.SphereGeometry(1, 8, 8), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const r = Math.max(0.018, solid.radius * 0.011);
  return (
    <>
      {solid.vertices.slice(0, 200).map((v, i) => (
        <mesh key={i} geometry={geo} position={v} scale={r}>
          <meshBasicMaterial color="#d8fbff" />
        </mesh>
      ))}
    </>
  );
}

function SectionView({ group, offset }: { group: SectionGroup; offset: V3 }) {
  const geo = useMemo(() => sectionGeometry(group.loops, offset), [group.loops, offset]);
  const out = useMemo(() => sectionOutline(group.loops, offset), [group.loops, offset]);
  useEffect(
    () => () => {
      geo.dispose();
      out.dispose();
    },
    [geo, out]
  );
  return (
    <>
      <mesh geometry={geo}>
        <meshStandardMaterial
          color={group.color}
          emissive={group.color}
          emissiveIntensity={0.45}
          transparent
          opacity={group.opacity ?? 0.62}
          side={THREE.DoubleSide}
          roughness={0.35}
          depthWrite={false}
        />
      </mesh>
      <lineSegments geometry={out}>
        <lineBasicMaterial color="#ffffff" transparent opacity={0.75} />
      </lineSegments>
    </>
  );
}

function PlaneView({ overlay, radius }: { overlay: PlaneOverlay; radius: number }) {
  const geo = useMemo(
    () => planeGeometry(overlay.plane, overlay.size ?? radius * 1.02),
    [overlay.plane, overlay.size, radius]
  );
  useEffect(
    () => () => {
      geo.dispose();
      (geo as THREE.BufferGeometry & { border?: THREE.BufferGeometry }).border?.dispose();
    },
    [geo]
  );
  return (
    <>
      <mesh geometry={geo}>
        <meshBasicMaterial color={overlay.color} transparent opacity={0.05} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <lineSegments geometry={(geo as THREE.BufferGeometry & { border: THREE.BufferGeometry }).border}>
        <lineBasicMaterial color={overlay.color} transparent opacity={0.32} />
      </lineSegments>
    </>
  );
}

function ItemView({ item, onPick }: { item: SceneItem; onPick?: (p: V3) => void }) {
  const solid = item.solid;
  const solidOpacity = item.plane && item.separate ? 0.07 : item.opacity ?? 0.42;
  const geo = useMemo(() => solidGeometry(solid), [solid]);
  const edges = useMemo(() => edgeGeometry(solid), [solid]);
  useEffect(
    () => () => {
      geo.dispose();
      edges.dispose();
    },
    [geo, edges]
  );

  const offset: V3 = useMemo(() => {
    if (item.separate && item.plane) return scale(normalize(item.plane.n), solid.radius * 0.95);
    return [0, 0, 0];
  }, [item.separate, item.plane, solid.radius]);

  const groups: SectionGroup[] = useMemo(
    () =>
      item.sections?.length
        ? item.sections
        : item.section?.length
        ? [{ loops: item.section, color: SECTION_COLOR }]
        : [],
    [item.sections, item.section]
  );

  const planes: PlaneOverlay[] = useMemo(() => {
    if (item.planeList?.length) return item.planeList;
    if (item.showPlane && item.plane) return [{ plane: item.plane, color: '#8be9ff' }];
    return [];
  }, [item.planeList, item.showPlane, item.plane]);

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!onPick || e.delta > 6) return;
    e.stopPropagation();
    const p = e.point;
    onPick([p.x - (item.position?.[0] ?? 0), p.y - (item.position?.[1] ?? 0), p.z - (item.position?.[2] ?? 0)]);
  };

  const color = item.color ?? '#8fe4ff';

  return (
    <group position={item.position ?? [0, 0, 0]} rotation={item.rotation ?? [0, 0, 0]}>
      <mesh geometry={geo} onPointerUp={handlePointerUp}>
        <meshPhysicalMaterial
          color={color}
          transparent
          opacity={solidOpacity}
          roughness={0.25}
          metalness={0.25}
          clearcoat={0.9}
          clearcoatRoughness={0.25}
          side={THREE.DoubleSide}
          depthWrite={false}
          flatShading={!solid.smooth}
        />
      </mesh>
      {item.showEdges !== false ? (
        <lineSegments geometry={edges}>
          <lineBasicMaterial color={EDGE_COLOR} transparent opacity={0.5} depthWrite={false} />
        </lineSegments>
      ) : null}
      {item.showVertices ? <VertexDots solid={solid} /> : null}
      {item.dims ? (
        <Html position={[0, solid.radius * 1.2, 0]} center>
          <div
            style={{
              whiteSpace: 'nowrap',
              fontSize: 10.5,
              fontWeight: 600,
              color: '#cfeeff',
              background: 'rgba(6,11,20,0.72)',
              border: '1px solid rgba(102,227,255,0.28)',
              borderRadius: 6,
              padding: '2px 6px',
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            {item.dims}
          </div>
        </Html>
      ) : null}
      {item.mesh ? (
        <mesh geometry={item.mesh}>
          <meshStandardMaterial
            color={item.meshColor ?? color}
            emissive={item.meshColor ?? color}
            emissiveIntensity={0.18}
            transparent
            opacity={item.meshOpacity ?? 0.72}
            side={THREE.DoubleSide}
            roughness={0.45}
            metalness={0.1}
            depthWrite={false}
          />
        </mesh>
      ) : null}
      {item.mesh && item.meshEdges ? (
        <lineSegments geometry={new THREE.EdgesGeometry(item.mesh, 25)}>
          <lineBasicMaterial color="#dff6ff" transparent opacity={0.35} />
        </lineSegments>
      ) : null}
      {groups.map((g, i) => (
        <SectionView key={i} group={g} offset={offset} />
      ))}
      {planes.map((pl, i) => (
        <PlaneView key={i} overlay={pl} radius={solid.radius} />
      ))}
    </group>
  );
}

function Segments({ segments }: { segments: SceneSegment[] }) {
  const geo = useMemo(() => {
    const pos: number[] = [];
    for (const s of segments) pos.push(s.a[0], s.a[1], s.a[2], s.b[0], s.b[1], s.b[2]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  }, [segments]);
  useEffect(() => () => geo.dispose(), [geo]);
  const hasColorPerLine = segments.some((s) => s.color);
  if (!segments.length) return null;
  if (hasColorPerLine) {
    return (
      <>
        {segments.map((s, i) => (
          <line key={i}>
            <bufferGeometry
              attach="geometry"
              attributes={{
                position: new THREE.Float32BufferAttribute([...s.a, ...s.b], 3)
              }}
            />
            <lineBasicMaterial color={s.color ?? '#fbbf24'} transparent opacity={0.95} />
          </line>
        ))}
      </>
    );
  }
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#fbbf24" transparent opacity={0.95} />
    </lineSegments>
  );
}

function Points({ points, radius }: { points: ScenePoint[]; radius: number }) {
  if (!points.length) return null;
  return (
    <>
      {points.map((pt, i) => (
        <group key={i} position={pt.p}>
          <mesh>
            <sphereGeometry args={[pt.size ?? Math.max(0.05, radius * 0.03), 16, 16]} />
            <meshBasicMaterial color={pt.color ?? '#ffe58a'} />
          </mesh>
          {pt.label ? (
            <Html position={[0, Math.max(0.12, radius * 0.07), 0]} center>
              <span
                style={{
                  color: pt.color ?? '#ffe58a',
                  fontSize: 11,
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  textShadow: '0 1px 6px #000'
                }}
              >
                {pt.label}
              </span>
            </Html>
          ) : null}
        </group>
      ))}
    </>
  );
}

function Axes({ size }: { size: number }) {
  const s = size;
  const axes: { dir: V3; color: string; label: string; geo: THREE.BufferGeometry }[] = useMemo(
    () =>
      [
        { dir: [1, 0, 0] as V3, color: '#ff6b81', label: 'X' },
        { dir: [0, 1, 0] as V3, color: '#7ef0a2', label: 'Y' },
        { dir: [0, 0, 1] as V3, color: '#7fb2ff', label: 'Z' }
      ].map((a) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute(
          'position',
          new THREE.Float32BufferAttribute(
            [-a.dir[0] * s, -a.dir[1] * s, -a.dir[2] * s, a.dir[0] * s, a.dir[1] * s, a.dir[2] * s],
            3
          )
        );
        return { ...a, geo: g };
      }),
    [s]
  );
  useEffect(() => () => axes.forEach((a) => a.geo.dispose()), [axes]);
  return (
    <>
      {axes.map((a) => (
        <group key={a.label}>
          <lineSegments geometry={a.geo}>
            <lineBasicMaterial color={a.color} transparent opacity={0.55} />
          </lineSegments>
          <Html position={[a.dir[0] * s * 1.06, a.dir[1] * s * 1.06, a.dir[2] * s * 1.06]} center>
            <span style={{ color: a.color, fontSize: 11, fontWeight: 700, opacity: 0.85 }}>{a.label}</span>
          </Html>
        </group>
      ))}
    </>
  );
}

function CameraController({ radius, view, ortho, initialCamera }: { radius: number; view: CameraView; ortho?: boolean; initialCamera?: { position: [number, number, number]; target: [number, number, number]; zoom: number } | null }) {
  const { camera, size } = useThree();
  const controls = useThree((s) => s.controls) as { target: THREE.Vector3; update: () => void } | null;
  const radiusRef = useRef(radius);
  const appliedRef = useRef(false);
  radiusRef.current = radius;
  useEffect(() => {
    if (initialCamera && !appliedRef.current) {
      appliedRef.current = true;
      camera.position.set(initialCamera.position[0], initialCamera.position[1], initialCamera.position[2]);
      camera.up.set(0, 1, 0);
      if ((camera as THREE.OrthographicCamera).isOrthographicCamera && initialCamera.zoom) {
        const oc = camera as THREE.OrthographicCamera;
        oc.zoom = initialCamera.zoom;
        oc.updateProjectionMatrix();
      }
      camera.lookAt(initialCamera.target[0], initialCamera.target[1], initialCamera.target[2]);
      if (controls) {
        controls.target.set(initialCamera.target[0], initialCamera.target[1], initialCamera.target[2]);
        controls.update();
      }
      return;
    }
    const r = radiusRef.current;
    const d = Math.max(3.4, r * 3.6);
    const pos: V3 =
      view === 'front'
        ? [0, 0, d]
        : view === 'side'
        ? [d, 0, 0]
        : view === 'top'
        ? [0.0001, d, 0.0001]
        : [d * 0.82, d * 0.6, d * 0.95];
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.up.set(0, 1, 0);
    if (ortho && (camera as THREE.OrthographicCamera).isOrthographicCamera) {
      const oc = camera as THREE.OrthographicCamera;
      oc.zoom = Math.max(12, size.height / (r * 3.1));
      oc.updateProjectionMatrix();
    }
    camera.lookAt(0, 0, 0);
    if (controls) {
      controls.target.set(0, 0, 0);
      controls.update();
    }
  }, [view, camera, controls, ortho, size.height, initialCamera]);
  return null;
}

function InitialCamera({ cameraState }: { cameraState?: { position: [number, number, number]; target: [number, number, number]; zoom: number } | null }) {
  const { camera } = useThree();
  const controls = useThree((s) => s.controls) as { target: THREE.Vector3; update: () => void } | null;
  const applied = useRef(false);
  useEffect(() => {
    if (applied.current || !cameraState) return;
    applied.current = true;
    camera.position.set(cameraState.position[0], cameraState.position[1], cameraState.position[2]);
    camera.up.set(0, 1, 0);
    if ((camera as THREE.OrthographicCamera).isOrthographicCamera && cameraState.zoom) {
      const oc = camera as THREE.OrthographicCamera;
      oc.zoom = cameraState.zoom;
      oc.updateProjectionMatrix();
    }
    camera.lookAt(cameraState.target[0], cameraState.target[1], cameraState.target[2]);
    if (controls) {
      controls.target.set(cameraState.target[0], cameraState.target[1], cameraState.target[2]);
      controls.update();
    }
  }, [camera, controls, cameraState]);
  return null;
}

function CameraReporter({ cameraStateRef }: { cameraStateRef?: MutableRefObject<{ position: [number, number, number]; target: [number, number, number]; zoom: number } | null> }) {
  const { camera } = useThree();
  const controls = useThree((s) => s.controls) as { target: THREE.Vector3; update: () => void } | null;
  useEffect(() => {
    if (!cameraStateRef) return;
    const write = () => {
      cameraStateRef.current = {
        position: [camera.position.x, camera.position.y, camera.position.z],
        target: controls ? [controls.target.x, controls.target.y, controls.target.z] : [0, 0, 0],
        zoom: (camera as THREE.OrthographicCamera).isOrthographicCamera ? (camera as THREE.OrthographicCamera).zoom : 1
      };
    };
    write();
    const onChange = () => write();
    (controls as any)?.addEventListener?.('change', onChange);
    return () => (controls as any)?.removeEventListener?.('change', onChange);
  }, [camera, controls, cameraStateRef]);
  return null;
}

function GlBridge({ glRef }: { glRef?: MutableRefObject<THREE.WebGLRenderer | null> }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    if (glRef) glRef.current = gl;
  }, [gl, glRef]);
  return null;
}

export default function Scene3D({
  items,
  view = 'free',
  ortho = false,
  showAxes = false,
  showGrid = true,
  picks,
  points,
  segments,
  planes,
  meshes,
  onPick,
  glRef,
  cameraState,
  cameraStateRef,
  className = '',
  overlay
}: Props) {
  const [rendering, setRendering] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let inView = true;
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        setRendering(inView && !document.hidden);
      },
      { threshold: 0.05 }
    );
    io.observe(el);
    const onVis = () => setRendering(inView && !document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const radius = useMemo(() => {
    let r = 1;
    for (const it of items) {
      const p = it.position ?? [0, 0, 0];
      r = Math.max(r, it.solid.radius + Math.hypot(p[0], p[1], p[2]));
    }
    for (const p of points ?? []) r = Math.max(r, Math.hypot(p.p[0], p.p[1], p.p[2]) * 1.15);
    return r;
  }, [items, points]);

  return (
    <div ref={containerRef} className={`relative h-full w-full ${className}`}>
      <Canvas
        key={ortho ? 'ortho' : 'persp'}
        orthographic={ortho}
        dpr={[1, 1.5]}
        frameloop={rendering ? 'always' : 'never'}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }}
        camera={
          ortho
            ? { position: [radius * 2.9, radius * 2.2, radius * 3.3], zoom: 60, near: -500, far: 900 }
            : { position: [radius * 2.9, radius * 2.2, radius * 3.3], fov: 42, near: 0.05, far: 800 }
        }
      >
        <ambientLight intensity={1.05} />
        <directionalLight position={[8, 12, 9]} intensity={2.1} color="#e6f8ff" />
        <directionalLight position={[-9, -3, -8]} intensity={1.15} color="#8b7cff" />
        <pointLight position={[0, -8, 2]} intensity={1.4} color="#25d6ff" distance={40} />
        <CameraController radius={radius} view={view} ortho={ortho} initialCamera={cameraState} />
        <CameraReporter cameraStateRef={cameraStateRef} />
        <GlBridge glRef={glRef} />
        {items.map((it) => (
          <ItemView key={it.id} item={it} onPick={onPick} />
        ))}
        {planes?.map((pl, i) => (
          <PlaneView key={`pl-${i}`} overlay={pl} radius={radius} />
        ))}
        {meshes?.map((m) => (
          <mesh key={m.id} geometry={m.geometry}>
            <meshStandardMaterial
              color={m.color}
              emissive={m.color}
              emissiveIntensity={0.16}
              transparent
              opacity={m.opacity ?? 0.66}
              roughness={0.45}
              metalness={0.1}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
        {segments?.length ? <Segments segments={segments} /> : null}
        {points?.length ? <Points points={points} radius={radius} /> : null}
        {picks?.map((p, i) => (
          <group key={`pick-${i}`} position={p}>
            <mesh>
              <sphereGeometry args={[Math.max(0.05, radius * 0.028), 14, 14]} />
              <meshBasicMaterial color="#fff0a8" />
            </mesh>
            <Html position={[0, radius * 0.075, 0]} center>
              <span
                style={{
                  color: '#ffe58a',
                  fontSize: 11,
                  fontWeight: 700,
                  textShadow: '0 1px 6px #000'
                }}
              >
                {['A', 'B', 'C'][i] ?? ''}
              </span>
            </Html>
          </group>
        ))}
        {showAxes ? <Axes size={radius * 1.25} /> : null}
        {showGrid ? (
          <gridHelper args={[radius * 6, 24, '#22405a', '#12202e']} position={[0, -radius * 1.05, 0]} />
        ) : null}
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.08}
          rotateSpeed={0.85}
          zoomSpeed={0.9}
          minDistance={radius * 1.05}
          maxDistance={radius * 12}
          enablePan={false}
        />
      </Canvas>
      {overlay}
    </div>
  );
}
