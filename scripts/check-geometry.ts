import { buildSolid, hullFaces } from '../src/lib/solids';
import { computeSection, planeFromAngles, planeFromPoints, describeSection } from '../src/lib/section';
import { computeSolidMath } from '../src/lib/metrics';
import { V3 } from '../src/lib/vec';

let fails = 0;
function check(name: string, got: number, want: number, tol = 0.02) {
  const ok = Math.abs(got - want) <= Math.max(tol, Math.abs(want) * 0.01);
  if (!ok) fails++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: got ${got.toFixed(4)} want ${want.toFixed(4)}`);
}

let cube = buildSolid('box', { a: 4, b: 4, c: 4 });
let sec = computeSection(cube, planeFromAngles(0, 0, 0));
check('kub gorizontal kesim yuzasi', sec[0].area, 16, 0.001);
check('kub gorizontal kesim qirralari', sec[0].sides, 4, 0.001);
console.log('   shakl:', describeSection(sec[0], false).name);

sec = computeSection(cube, planeFromAngles(90, 45, 0));
check('kub diagonal kesim yuzasi', sec[0].area, 4 * 4 * Math.SQRT2, 0.001);
check('kub diagonal kesim perimetri', sec[0].perimeter, 2 * (4 + 4 * Math.SQRT2), 0.001);
console.log('   shakl:', describeSection(sec[0], false).name, '| yoqlar:', sec[0].sides);

const a = 2;
const c2 = buildSolid('box', { a, b: a, c: a });
const p = planeFromPoints([a / 2, 0, -a / 2], [0, a / 2, -a / 2], [a / 2, -a / 2, 0]);
if (!p) throw new Error('plane null');
sec = computeSection(c2, p);
const hexSide = (a * Math.SQRT2) / 2;
const hexArea = (3 * Math.sqrt(3) * hexSide * hexSide) / 2;
check('kub 3 nuqta tekisligi (olti burchak) yuzasi', sec[0].area, hexArea, 0.002);
check('olti burchak qirralari', sec[0].sides, 6, 0.001);
console.log('   shakl:', describeSection(sec[0], false).name);

const cyl = buildSolid('cylinder', { r: 2, h: 6 });
sec = computeSection(cyl, planeFromAngles(0, 0, 0));
check('silindr kesim yuzasi (pi r^2)', sec[0].area, Math.PI * 4, 0.06);
sec = computeSection(cyl, planeFromAngles(90, 0, 0));
check('silindr oq kesimi (2r*h)', sec[0].area, 2 * 2 * 6, 0.06);

const cone = buildSolid('cone', { r: 3, h: 6 });
sec = computeSection(cone, planeFromAngles(90, 0, 0));
check('konus oq kesimi', sec[0].area, 18, 0.15);

const sph = buildSolid('sphere', { r: 3 });
sec = computeSection(sph, planeFromAngles(0, 0, 0));
check('shar markaziy kesimi', sec[0].area, Math.PI * 9, 0.2);
sec = computeSection(sph, planeFromAngles(0, 0, 1.5));
check('shar siljigan kesimi', sec[0].area, Math.PI * (9 - 2.25), 0.2);

const pyr = buildSolid('pyramid', { n: 4, a: 4, h: 5 });
sec = computeSection(pyr, planeFromAngles(0, 0, 0));
check('piramida o‘rta kesimi', sec[0].area, 4, 0.02);

const expected: Record<string, [number, number, number]> = {
  tetra: [4, 6, 4],
  octa: [8, 12, 6],
  dodeca: [12, 30, 20],
  icosa: [20, 30, 12]
};
for (const kind of Object.keys(expected)) {
  const s = buildSolid(kind as any, { a: 3 });
  const [F, E, V] = expected[kind];
  check(`${kind} yoqlar`, s.faces.length, F, 0);
  check(`${kind} qirralar`, s.edges.length, E, 0);
  check(`${kind} uchlar`, s.vertices.length, V, 0);
}

check('kub hajmi', computeSolidMath(cube).measures[0].value, 64, 1e-9);
check('shar hajmi', computeSolidMath(sph).measures[0].value, (4 / 3) * Math.PI * 27, 1e-9);
const cylM = computeSolidMath(cyl).measures;
check('silindr to‘la sirti', cylM.find((m) => m.key === 'S')!.value, 2 * Math.PI * 2 * 8, 1e-9);
const pyrM = computeSolidMath(pyr).measures;
check('piramida hajmi', pyrM.find((m) => m.key === 'V')!.value, (16 * 5) / 3, 1e-9);

const fc = buildSolid('frustumCone', { r1: 4, r2: 2, h: 6 });
const fcV = (Math.PI * 6 * (16 + 8 + 4)) / 3;
check('kesik konus hajmi', computeSolidMath(fc).measures.find((m) => m.key === 'V')!.value, fcV, 1e-9);

let bad = 0;
for (const kind of ['box', 'prism', 'pyramid', 'cylinder', 'cone', 'sphere', 'frustumPyramid', 'icosa', 'dodeca'] as const) {
  const s = buildSolid(kind, { a: 3, b: 4, c: 5, n: 5, h: 6, r: 2.5, r1: 3, r2: 1.5, a1: 4, a2: 2 });
  for (let i = 0; i < 12; i++) {
    const th = (i * 29) % 180;
    const ph = (i * 53) % 360;
    const off = ((i % 5) - 2) * (s.radius / 3);
    const loops = computeSection(s, planeFromAngles(th, ph, off));
    for (const l of loops) {
      if (l.sides < 3 || l.area <= 0 || !Number.isFinite(l.area) || !Number.isFinite(l.perimeter)) bad++;
    }
  }
}
check('noto‘g‘ri kesimlar soni', bad, 0, 0);

const t0 = Date.now();
hullFaces(
  Array.from({ length: 20 }, (_, i) => [Math.sin(i * 1.1) * 3, Math.cos(i * 1.7) * 3, Math.sin(i * 0.6) * 3] as V3)
);
console.log(`INFO  hull 20 nuqta: ${Date.now() - t0} ms`);

console.log(fails === 0 ? '\nALL CHECKS PASSED' : `\n${fails} CHECK(S) FAILED`);
process.exit(fails === 0 ? 0 : 1);
