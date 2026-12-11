import { evaluate } from 'mathjs';
import { SolidKind } from './solids';

export type FormulaGroup = 'asosiy' | 'kesim' | 'balandlik' | 'burchak' | 'qoshimcha';

export const FORMULA_GROUPS: { id: FormulaGroup; name: string; hint: string }[] = [
  { id: 'asosiy', name: 'Asosiy', hint: 'Hajm, sirt, perimetr' },
  { id: 'kesim', name: 'Kesimlar', hint: 'Kesim yuzalari va balandliklari' },
  { id: 'balandlik', name: 'Balandlik va radius', hint: 'Chiziqli o‘lchamlar' },
  { id: 'burchak', name: 'Burchaklar', hint: 'Qirra, yoq va tekisliklar orasida' },
  { id: 'qoshimcha', name: 'Qo‘shimcha', hint: 'Xususiy hollar va tasdiqlar' }
];

export interface FormulaEntry {
  label: string;
  formula: string;
  value: number;
  unit: string;
  group: FormulaGroup;
  note?: string;
}

const U1 = 'birlik';
const U2 = 'kv. birlik';
const U3 = 'kub birlik';
const DEG = '°';

type Scope = Record<string, number>;

function build(kind: SolidKind, scope: Scope): FormulaEntry[] {
  const out: FormulaEntry[] = [];
  const add = (group: FormulaGroup, label: string, formula: string, expr: string, unit = U1, note?: string) => {
    let value = NaN;
    try {
      const r = evaluate(expr, scope);
      value = typeof r === 'number' ? r : Number(r);
    } catch {
      value = NaN;
    }
    out.push({ group, label, formula, value, unit, note });
  };
  const n = Math.max(3, Math.round(scope.n ?? 4));
  const p = scope;

  switch (kind) {
    case 'box': {
      const { a, b, c } = p;
      const d = Math.sqrt(a * a + b * b + c * c);
      add('asosiy', 'Hajm', 'V = a · b · c', 'a*b*c', U3);
      add('asosiy', 'To‘la sirt yuzasi', 'S = 2(ab + bc + ac)', '2*(a*b+b*c+a*c)', U2);
      add('asosiy', 'Yon sirt yuzasi', 'S_yon = 2c(a + b)', '2*c*(a+b)', U2);
      add('asosiy', 'Asos yuzasi', 'S_asos = a · b', 'a*b', U2);
      add('asosiy', 'Asos perimetri', 'P = 2(a + b)', '2*(a+b)', U1);
      add('asosiy', 'Fazoviy diagonal', 'd = √(a² + b² + c²)', 'sqrt(a^2+b^2+c^2)', U1);
      add('asosiy', 'Asos diagonali', 'd_asos = √(a² + b²)', 'sqrt(a^2+b^2)', U1);
      add('asosiy', 'Barcha qirralar yig‘indisi', 'L = 4(a + b + c)', '4*(a+b+c)', U1);

      add('kesim', 'Asosga parallel kesim', 'S∥ = a · b', 'a*b', U2, 'Balandlikdan qat’i nazar');
      add('kesim', 'Old yoqqa parallel kesim', 'S = a · c', 'a*c', U2);
      add('kesim', 'Yon yoqqa parallel kesim', 'S = b · c', 'b*c', U2);
      add('kesim', 'Diagonal kesim (asos bo‘ylab)', 'S_d = c · √(a² + b²)', 'c*sqrt(a^2+b^2)', U2, 'To‘g‘ri to‘rtburchak: c × d_asos');
      add('kesim', 'Diagonal kesim (old yoq bo‘ylab)', 'S = b · √(a² + c²)', 'b*sqrt(a^2+c^2)', U2);
      add('kesim', 'Diagonal kesim (yon yoq bo‘ylab)', 'S = a · √(b² + c²)', 'a*sqrt(b^2+c^2)', U2);
      add('kesim', 'Uch uchdan o‘tuvchi kesim', 'S = ½√(a²b² + b²c² + a²c²)', '0.5*sqrt(a^2*b^2+b^2*c^2+a^2*c^2)', U2, 'Uchburchak kesim');
      add('kesim', 'Kubning olti burchakli kesimi', 'S = (3√3/4)a²', 'kind_box_cube ? (3*sqrt(3)/4)*a^2 : 0', U2, 'Faqat kub, o‘rta nuqtalar orqali');

      add('balandlik', 'Balandlik', 'h = c', 'c', U1);
      add('balandlik', 'Kubning qirrasi (diagonaldan)', 'a = d / √3', 'sqrt(a^2+b^2+c^2)/sqrt(3)', U1);
      add('balandlik', 'Tashqi chizilgan shar radiusi', 'R = d / 2', 'sqrt(a^2+b^2+c^2)/2', U1);
      add('balandlik', 'Ichki chizilgan shar radiusi (kub)', 'r = a / 2', 'kind_box_cube ? a/2 : 0', U1, 'Faqat kub uchun');

      add('burchak', 'Fazoviy diagonal va asos orasidagi burchak', 'α = arcsin(c/d)', 'asin(c/sqrt(a^2+b^2+c^2))*180/pi', DEG);
      add('burchak', 'Fazoviy diagonal va vertikal qirra orasidagi burchak', 'β = arccos(c/d)', 'acos(c/sqrt(a^2+b^2+c^2))*180/pi', DEG);
      add('burchak', 'Asos diagonali va tomon orasidagi burchak', 'γ = arctan(b/a)', 'atan(b/a)*180/pi', DEG);
      add('burchak', 'Yon yoq diagonali va asos orasidagi burchak', 'δ = arcsin(c/√(a²+c²))', 'asin(c/sqrt(a^2+c^2))*180/pi', DEG);

      add('qoshimcha', 'Kub hajmi (a = b = c)', 'V = a³', 'kind_box_cube ? a^3 : 0', U3);
      add('qoshimcha', 'Kub sirti', 'S = 6a²', 'kind_box_cube ? 6*a^2 : 0', U2);
      add('qoshimcha', 'Kub dihedral burchagi', '90°', '90', DEG);
      add('qoshimcha', 'Yon yoqlar soni', '4 ta', '4', 'ta');
      break;
    }
    case 'prism': {
      const a = p.a;
      const h = p.h;
      const Sb = (n * a * a) / (4 * Math.tan(Math.PI / n));
      const R = a / (2 * Math.sin(Math.PI / n));
      const m = a / (2 * Math.tan(Math.PI / n));
      add('asosiy', 'Asos yuzasi', 'S_asos = n·a² / (4·tan(π/n))', 'prism_Sb', U2);
      add('asosiy', 'Hajm', 'V = S_asos · h', 'prism_Sb*h', U3);
      add('asosiy', 'Yon sirt yuzasi', 'S_yon = n · a · h', 'n*a*h', U2);
      add('asosiy', 'To‘la sirt yuzasi', 'S = 2S_asos + S_yon', '2*prism_Sb+n*a*h', U2);
      add('asosiy', 'Asos perimetri', 'P = n · a', 'n*a', U1);
      add('asosiy', 'Yon qirra uzunligi', 'l = h', 'h', U1);
      add('asosiy', 'Barcha qirralar yig‘indisi', 'L = 2na + nh', '2*n*a+n*h', U1);
      add('asosiy', 'Yon yoqlar soni', 'F_yon = n', 'n', 'ta');

      add('kesim', 'Asosga parallel kesim', 'S∥ = S_asos', 'prism_Sb', U2, 'Istalgan balandlikda');
      add('kesim', 'O‘qqa parallel kesim (n = 4)', 'S = a · h', 'n === 4 ? a*h : 0', U2, 'Faqat to‘rtburchakli prizma');
      add('kesim', 'Diagonal kesim (n = 4)', 'S = a√2 · h', 'n === 4 ? a*sqrt(2)*h : 0', U2);
      add('kesim', 'Diagonal kesim (n = 3)', 'S = a · h', 'n === 3 ? a*h : 0', U2, 'Yon qirra orqali');
      add('kesim', 'Eng katta diagonal kesim (n = 6)', 'S = 2R · h', 'n === 6 ? 2*(a/(2*sin(pi/n)))*h : 0', U2);
      add('kesim', 'Yon yoqqa perpendikulyar kesim', 'S = P · h', 'n*a*h', U2);
      add('kesim', 'Yarim balandlikdagi kesim', 'S = S_asos', 'prism_Sb', U2);

      add('balandlik', 'Balandlik', 'h = l', 'h', U1);
      add('balandlik', 'Asosga tashqi chizilgan aylana radiusi', 'R = a / (2sin(π/n))', 'a/(2*sin(pi/n))', U1);
      add('balandlik', 'Asos apofemasi', 'm = a / (2tan(π/n))', 'a/(2*tan(pi/n))', U1);
      add('balandlik', 'Asos diagonali', 'd = 2R', '2*(a/(2*sin(pi/n)))', U1);
      add('balandlik', 'Yon yoq diagonali', 'd_y = √(a² + h²)', 'sqrt(a^2+h^2)', U1);

      add('burchak', 'Yon yoq diagonali va asos orasidagi burchak', 'α = arctan(h/a)', 'atan(h/a)*180/pi', DEG);
      add('burchak', 'Yon qirra va asos diagonali orasidagi burchak', 'β = arctan(h/(2R))', 'atan(h/(2*(a/(2*sin(pi/n)))))*180/pi', DEG);
      add('burchak', 'Yon yoq va asos orasidagi burchak', 'γ = 90°', '90', DEG);
      add('burchak', 'Qo‘shni yon yoqlar orasidagi burchak', 'δ = 180° − 360°/n', '180-360/n', DEG);

      add('qoshimcha', 'Uchburchakli prizma asosi', 'S = (√3/4)a²', 'n === 3 ? (sqrt(3)/4)*a^2 : 0', U2);
      add('qoshimcha', 'To‘rtburchakli prizma asosi', 'S = a²', 'n === 4 ? a^2 : 0', U2);
      add('qoshimcha', 'Oltiburchakli prizma asosi', 'S = (3√3/2)a²', 'n === 6 ? (3*sqrt(3)/2)*a^2 : 0', U2);
      add('qoshimcha', 'Asos diagonallari soni', 'n(n − 3)/2', 'n*(n-3)/2', 'ta');
      add('qoshimcha', 'Eyler: V − E + F', '2n − 3n + (n + 2) = 2', '2', '');
      break;
    }
    case 'pyramid': {
      const a = p.a;
      const h = p.h;
      const m = a / (2 * Math.tan(Math.PI / n));
      const R = a / (2 * Math.sin(Math.PI / n));
      const l = Math.sqrt(h * h + m * m);
      const be = Math.sqrt(h * h + R * R);
      add('asosiy', 'Asos yuzasi', 'S_asos = n·a² / (4tan(π/n))', 'pyr_Sb', U2);
      add('asosiy', 'Hajm', 'V = ⅓ · S_asos · h', 'pyr_Sb*h/3', U3);
      add('asosiy', 'Yon sirt yuzasi', 'S_yon = ½ · P · l', '0.5*n*a*pyr_l', U2);
      add('asosiy', 'To‘la sirt yuzasi', 'S = S_asos + S_yon', 'pyr_Sb+0.5*n*a*pyr_l', U2);
      add('asosiy', 'Asos perimetri', 'P = n · a', 'n*a', U1);
      add('asosiy', 'Yon qirra uzunligi', 'b = √(h² + R²)', 'sqrt(h^2+(a/(2*sin(pi/n)))^2)', U1);
      add('asosiy', 'Yon yog‘ apofemasi', 'l = √(h² + m²)', 'sqrt(h^2+(a/(2*tan(pi/n)))^2)', U1);
      add('asosiy', 'Barcha qirralar yig‘indisi', 'L = n(a + b)', 'n*(a+sqrt(h^2+(a/(2*sin(pi/n)))^2))', U1);

      add('kesim', 'Asosga parallel kesim (tepadan h/2)', 'S = S_asos/4', 'pyr_Sb/4', U2, 'O‘xshashlik koeffitsiyenti 1/2');
      add('kesim', 'Asosga parallel kesim (tepadan h/3)', 'S = 4S_asos/9', '4*pyr_Sb/9', U2);
      add('kesim', 'O‘q kesimi (apotema bo‘ylab)', 'S = m · h', '(a/(2*tan(pi/n)))*h', U2);
      add('kesim', 'Diagonal kesim (n = 4)', 'S = a√2 · h / 2', 'n === 4 ? a*sqrt(2)*h/2 : 0', U2);
      add('kesim', 'Yon yoq yuzasi', 'S_yoq = ½ · a · l', '0.5*a*sqrt(h^2+(a/(2*tan(pi/n)))^2)', U2);
      add('kesim', 'Yon yoq uchidagi burchak', 'φ = 2arcsin(a/(2l))', '2*asin(a/(2*sqrt(h^2+(a/(2*tan(pi/n)))^2)))*180/pi', DEG);
      add('kesim', 'Kesik piramida hajmi (tepadan h/2)', 'V = 7V/8', 'pyr_Sb*h/3*7/8', U3);

      add('balandlik', 'Balandlik', 'h', 'h', U1);
      add('balandlik', 'Asosga tashqi chizilgan radius', 'R = a/(2sin(π/n))', 'a/(2*sin(pi/n))', U1);
      add('balandlik', 'Asos apofemasi', 'm = a/(2tan(π/n))', 'a/(2*tan(pi/n))', U1);
      add('balandlik', 'Balandlik yon qirra orqali', 'h = √(b² − R²)', 'sqrt(sqrt(h^2+(a/(2*sin(pi/n)))^2)^2-(a/(2*sin(pi/n)))^2)', U1);
      add('balandlik', 'Yon qirra proyeksiyasi', 'R', 'a/(2*sin(pi/n))', U1);

      add('burchak', 'Yon qirra va asos orasidagi burchak', 'α = arctan(h/R)', 'atan(h/(a/(2*sin(pi/n))))*180/pi', DEG);
      add('burchak', 'Yon yoq va asos orasidagi burchak', 'β = arctan(h/m)', 'atan(h/(a/(2*tan(pi/n))))*180/pi', DEG);
      add('burchak', 'Ikki qo‘shni yon yoq orasidagi burchak', 'γ = 2arctan(m/h)', '2*atan((a/(2*tan(pi/n)))/h)*180/pi', DEG);
      add('burchak', 'Apotema va balandlik orasidagi burchak', 'δ = arctan(m/h)', 'atan((a/(2*tan(pi/n)))/h)*180/pi', DEG);

      add('qoshimcha', 'Muntazam tetraedr (n = 3, h = a√(2/3))', 'V = a³/(6√2)', 'n === 3 ? a^3/(6*sqrt(2)) : 0', U3);
      add('qoshimcha', 'Kvadrat asosli piramida yon sirti', 'S_yon = 2a·l', 'n === 4 ? 2*a*sqrt(h^2+(a/2)^2) : 0', U2);
      add('qoshimcha', 'Piramida ichidagi kesik piramida hajmi', 'V_k = V(1 − k³)', 'pyr_Sb*h/3*(1-0.5^3)', U3, 'k = 1/2');
      add('qoshimcha', 'Yoqlar soni', 'F = n + 1', 'n+1', 'ta');
      add('qoshimcha', 'Qirralar soni', 'E = 2n', '2*n', 'ta');
      break;
    }
    case 'cylinder': {
      const r = p.r;
      const h = p.h;
      add('asosiy', 'Asos yuzasi', 'S_asos = πr²', 'pi*r^2', U2);
      add('asosiy', 'Hajm', 'V = πr²h', 'pi*r^2*h', U3);
      add('asosiy', 'Yon sirt yuzasi', 'S_yon = 2πrh', '2*pi*r*h', U2);
      add('asosiy', 'To‘la sirt yuzasi', 'S = 2πr(r + h)', '2*pi*r*(r+h)', U2);
      add('asosiy', 'Asos aylanasi', 'C = 2πr', '2*pi*r', U1);
      add('asosiy', 'Diametr', 'd = 2r', '2*r', U1);
      add('asosiy', 'Yoyilma to‘rtburchagi', 'S = 2πr · h', '2*pi*r*h', U2, 'Yon sirt yoyilmasi');

      add('kesim', 'Asosga parallel kesim', 'S∥ = πr²', 'pi*r^2', U2, 'Istalgan balandlikda');
      add('kesim', 'O‘q kesimi', 'S_o‘q = 2r · h', '2*r*h', U2, 'To‘g‘ri to‘rtburchak');
      add('kesim', 'O‘qdan d masofadagi kesim', 'S = 2h√(r² − d²)', '2*h*sqrt(r^2-d^2)', U2);
      add('kesim', 'O‘q kesimi diagonali', 'd_k = √(4r² + h²)', 'sqrt(4*r^2+h^2)', U1);
      add('kesim', 'O‘q kesimi perimetri', 'P = 4r + 2h', '4*r+2*h', U1);
      add('kesim', 'Yarim balandlikdagi kesim', 'S = πr²', 'pi*r^2', U2);
      add('kesim', 'Kesim aylanasi (d masofada)', 'C = 2π√(r² − d²)', '2*pi*sqrt(r^2-d^2)', U1);

      add('balandlik', 'Balandlik', 'h', 'h', U1);
      add('balandlik', 'Radius hajmdan', 'r = √(V/(πh))', 'sqrt((pi*r^2*h)/(pi*h))', U1);
      add('balandlik', 'Radius yon sirt orqali', 'r = S_yon/(2πh)', '(2*pi*r*h)/(2*pi*h)', U1);

      add('burchak', 'O‘q kesimi diagonali va asos orasidagi burchak', 'α = arctan(h/(2r))', 'atan(h/(2*r))*180/pi', DEG);
      add('burchak', 'Yon sirt yoyilmasi burchagi', 'φ = 360° · r / l', '360', DEG, 'To‘liq aylana');

      add('qoshimcha', 'Ichki chizilgan shar (h = 2r)', 'V_shar = 4/3πr³', '(4/3)*pi*r^3', U3);
      add('qoshimcha', 'Tashqi chizilgan shar radiusi', 'R = √(r² + h²/4)', 'sqrt(r^2+h^2/4)', U1);
      add('qoshimcha', 'Silindr kesimining eng katta yuzasi', 'S_max = 2rh', '2*r*h', U2);
      add('qoshimcha', 'Hajm va sirt nisbati', 'V/S = rh/(2(r + h))', 'r*h/(2*(r+h))', U1);
      break;
    }
    case 'cone': {
      const r = p.r;
      const h = p.h;
      const l = Math.sqrt(r * r + h * h);
      add('asosiy', 'Yasovchi', 'l = √(r² + h²)', 'sqrt(r^2+h^2)', U1);
      add('asosiy', 'Asos yuzasi', 'S_asos = πr²', 'pi*r^2', U2);
      add('asosiy', 'Hajm', 'V = ⅓πr²h', 'pi*r^2*h/3', U3);
      add('asosiy', 'Yon sirt yuzasi', 'S_yon = πrl', 'pi*r*sqrt(r^2+h^2)', U2);
      add('asosiy', 'To‘la sirt yuzasi', 'S = πr(r + l)', 'pi*r*(r+sqrt(r^2+h^2))', U2);
      add('asosiy', 'Asos aylanasi', 'C = 2πr', '2*pi*r', U1);
      add('asosiy', 'Yon sirt yoyilmasi burchagi', 'φ = 360° · r/l', '360*r/sqrt(r^2+h^2)', DEG);

      add('kesim', 'O‘q kesimi', 'S = r · h', 'r*h', U2, 'Teng yonli uchburchak');
      add('kesim', 'O‘q kesimi asosi', '2r', '2*r', U1);
      add('kesim', 'Asosga parallel kesim (tepadan h/2)', 'S = πr²/4', 'pi*r^2/4', U2);
      add('kesim', 'Asosga parallel kesim (tepadan h/3)', 'S = 4πr²/9', '4*pi*r^2/9', U2);
      add('kesim', 'O‘qdan d masofadagi kesim', 'S = h√(r² − d²)', 'h*sqrt(r^2-d^2)', U2);
      add('kesim', 'Kesik konus (tepadan h/2) yon sirti', 'S = 3πr·l/4', 'pi*(r/2+r)*sqrt(h^2+(r-r/2)^2)', U2);
      add('kesim', 'Yon sirt yoyilmasi radiusi', 'R = l', 'sqrt(r^2+h^2)', U1);

      add('balandlik', 'Balandlik', 'h', 'h', U1);
      add('balandlik', 'Radius hajmdan', 'r = √(3V/(πh))', 'sqrt(3*(pi*r^2*h/3)/(pi*h))', U1);
      add('balandlik', 'Balandlik yasovchi orqali', 'h = √(l² − r²)', 'sqrt(sqrt(r^2+h^2)^2-r^2)', U1);
      add('balandlik', 'O‘q kesimi balandligi', 'h', 'h', U1);

      add('burchak', 'Yasovchi va asos orasidagi burchak', 'α = arctan(h/r)', 'atan(h/r)*180/pi', DEG);
      add('burchak', 'Yasovchi va balandlik orasidagi burchak', 'β = arctan(r/h)', 'atan(r/h)*180/pi', DEG);
      add('burchak', 'O‘q kesimi uchidagi burchak', 'γ = 2arctan(r/h)', '2*atan(r/h)*180/pi', DEG);

      add('qoshimcha', 'Ichki chizilgan shar radiusi', 'r_sh = r·h/(r + l)', 'r*h/(r+sqrt(r^2+h^2))', U1);
      add('qoshimcha', 'Tashqi chizilgan shar radiusi', 'R = l²/(2h)', '(r^2+h^2)/(2*h)', U1);
      add('qoshimcha', 'Teng tomonli konus (l = 2r)', 'h = r√3', 'r*sqrt(3)', U1);
      add('qoshimcha', 'Hajm va sirt nisbati', 'V/S = rh/(3(r + l))', 'r*h/(3*(r+sqrt(r^2+h^2)))', U1);
      break;
    }
    case 'sphere': {
      const r = p.r;
      add('asosiy', 'Hajm', 'V = 4/3 · πr³', '(4/3)*pi*r^3', U3);
      add('asosiy', 'Sirt yuzasi', 'S = 4πr²', '4*pi*r^2', U2);
      add('asosiy', 'Diametr', 'd = 2r', '2*r', U1);
      add('asosiy', 'Katta aylana uzunligi', 'C = 2πr', '2*pi*r', U1);
      add('asosiy', 'Katta aylana yuzasi', 'S = πr²', 'pi*r^2', U2);
      add('asosiy', 'Sferik sirt elementi', 'dS = r² sinθ dθ dφ', 'r^2', U2);
      add('asosiy', 'Bitta bo‘lakning hajmi (yarim shar)', 'V = 2/3πr³', '(2/3)*pi*r^3', U3);

      add('kesim', 'Markaziy kesim', 'S = πr²', 'pi*r^2', U2);
      add('kesim', 'Markazdan d masofadagi kesim', 'S = π(r² − d²)', 'pi*(r^2-d^2)', U2);
      add('kesim', 'Kesim radiusi', 'ρ = √(r² − d²)', 'sqrt(r^2-d^2)', U1);
      add('kesim', 'Kesim aylanasi', 'C = 2π√(r² − d²)', '2*pi*sqrt(r^2-d^2)', U1);
      add('kesim', 'Sferik segment yuzasi', 'S = 2πrh', '2*pi*r*r', U2, 'h — segment balandligi; h = r');
      add('kesim', 'Sferik segment hajmi (h = r)', 'V = 5/6πr³', 'pi*r^2*(r-r/3)', U3);
      add('kesim', 'Sferik kamar yuzasi', 'S = 2πrh', '2*pi*r*r', U2);
      add('kesim', 'Ikkita parallel kesim orasidagi kamar', 'S = 2πr·Δh', '2*pi*r*(r/2)', U2, 'Δh = r/2');

      add('balandlik', 'Radius diametrdan', 'r = d/2', '2*r/2', U1);
      add('balandlik', 'Radius hajmdan', 'r = ∛(3V/(4π))', '(3*(4/3)*pi*r^3/(4*pi))^(1/3)', U1);
      add('balandlik', 'Radius sirtdan', 'r = √(S/(4π))', 'sqrt(4*pi*r^2/(4*pi))', U1);

      add('burchak', 'Katta aylana tekisligi va o‘q orasidagi burchak', '90°', '90', DEG);
      add('burchak', 'Urinma tekislik radiusga perpendikulyar', '90°', '90', DEG);

      add('qoshimcha', 'Tashqi chizilgan kub qirrasi', 'a = 2r/√3', '2*r/sqrt(3)', U1);
      add('qoshimcha', 'Ichki chizilgan kub qirrasi', 'a = 2r/√3', '2*r/sqrt(3)', U1);
      add('qoshimcha', 'Silindrga ichki chizilgan shar (h = 2r)', 'V = 4/3πr³', '(4/3)*pi*r^3', U3);
      add('qoshimcha', 'Shar va kub hajmlari nisbati', 'V_shar/V_kub = π/6', 'pi/6', '');
      add('qoshimcha', 'Yuzalar nisbati', 'S_shar/S_kub = π/6', 'pi/6', '');
      break;
    }
    case 'frustumCone': {
      const { r1, r2, h } = p;
      const l = Math.sqrt(h * h + (r1 - r2) * (r1 - r2));
      add('asosiy', 'Yasovchi', 'l = √(h² + (r₁ − r₂)²)', 'sqrt(h^2+(r1-r2)^2)', U1);
      add('asosiy', 'Pastki asos yuzasi', 'S₁ = πr₁²', 'pi*r1^2', U2);
      add('asosiy', 'Yuqori asos yuzasi', 'S₂ = πr₂²', 'pi*r2^2', U2);
      add('asosiy', 'Hajm', 'V = ⅓πh(r₁² + r₁r₂ + r₂²)', 'pi*h*(r1^2+r1*r2+r2^2)/3', U3);
      add('asosiy', 'Yon sirt yuzasi', 'S_yon = π(r₁ + r₂)l', 'pi*(r1+r2)*sqrt(h^2+(r1-r2)^2)', U2);
      add('asosiy', 'To‘la sirt yuzasi', 'S = S₁ + S₂ + S_yon', 'pi*r1^2+pi*r2^2+pi*(r1+r2)*sqrt(h^2+(r1-r2)^2)', U2);
      add('asosiy', 'Kesim perimetri (o‘q)', 'P = 2(r₁ + r₂ + l)', '2*(r1+r2+sqrt(h^2+(r1-r2)^2))', U1);

      add('kesim', 'O‘q kesimi (trapetsiya)', 'S = (r₁ + r₂)h', '(r1+r2)*h', U2);
      add('kesim', 'Asosga parallel kesim (o‘rtada)', 'r = (r₁ + r₂)/2', 'pi*((r1+r2)/2)^2', U2);
      add('kesim', 'Balandlikning k qismida kesim radiusi', 'r = r₁ − k(r₁ − r₂)', 'r1-0.5*(r1-r2)', U1, 'k = 1/2');
      add('kesim', 'O‘qdan d masofadagi kesim', 'S = h√(r₁² − d²) + h√(r₂² − d²)', 'h*sqrt(r1^2-d^2)+h*sqrt(r2^2-d^2)', U2);
      add('kesim', 'Yon sirt yoyilmasi halqasi', 'S = π(r₁ + r₂)l', 'pi*(r1+r2)*sqrt(h^2+(r1-r2)^2)', U2);

      add('balandlik', 'Balandlik', 'h', 'h', U1);
      add('balandlik', 'To‘liq konus balandligi', 'H = h·r₁/(r₁ − r₂)', 'h*r1/(r1-r2)', U1);
      add('balandlik', 'Kesilgan konus yasovchisi', 'l', 'sqrt(h^2+(r1-r2)^2)', U1);
      add('balandlik', 'O‘q kesimi diagonali', 'd = √(h² + (r₁ + r₂)²)', 'sqrt(h^2+(r1+r2)^2)', U1);

      add('burchak', 'Yasovchi va asos orasidagi burchak', 'α = arctan(h/(r₁ − r₂))', 'atan(h/(r1-r2))*180/pi', DEG);
      add('burchak', 'Yon sirt yoyilmasi burchagi', 'φ = 360°·(r₁ − r₂)/l', '360*(r1-r2)/sqrt(h^2+(r1-r2)^2)', DEG);

      add('qoshimcha', 'Kesik konusni to‘ldiruvchi konus hajmi', 'V = ⅓πr₂²(H − h)', 'pi*r2^2*(h*r1/(r1-r2)-h)/3', U3);
      add('qoshimcha', 'O‘rta kesim yuzasi', 'S = π((r₁ + r₂)/2)²', 'pi*((r1+r2)/2)^2', U2);
      add('qoshimcha', 'Ichki chizilgan shar (shartli)', 'r_sh = h/2', 'h/2', U1);
      add('qoshimcha', 'Hajm va sirt nisbati', 'V/S', '(pi*h*(r1^2+r1*r2+r2^2)/3)/(pi*r1^2+pi*r2^2+pi*(r1+r2)*sqrt(h^2+(r1-r2)^2))', U1);
      break;
    }
    case 'frustumPyramid': {
      const { a1, a2, h } = p;
      const S1 = (n * a1 * a1) / (4 * Math.tan(Math.PI / n));
      const S2 = (n * a2 * a2) / (4 * Math.tan(Math.PI / n));
      const m1 = a1 / (2 * Math.tan(Math.PI / n));
      const m2 = a2 / (2 * Math.tan(Math.PI / n));
      const l = Math.sqrt(h * h + (m1 - m2) * (m1 - m2));
      add('asosiy', 'Pastki asos yuzasi', 'S₁ = n·a₁²/(4tan(π/n))', 'fpy_S1', U2);
      add('asosiy', 'Yuqori asos yuzasi', 'S₂ = n·a₂²/(4tan(π/n))', 'fpy_S2', U2);
      add('asosiy', 'Hajm', 'V = (h/3)(S₁ + √(S₁S₂) + S₂)', 'h/3*(fpy_S1+sqrt(fpy_S1*fpy_S2)+fpy_S2)', U3);
      add('asosiy', 'Yon yog‘ apofemasi', 'l = √(h² + (m₁ − m₂)²)', 'sqrt(h^2+(a1/(2*tan(pi/n))-a2/(2*tan(pi/n)))^2)', U1);
      add('asosiy', 'Yon sirt yuzasi', 'S_yon = ½n(a₁ + a₂)l', '0.5*n*(a1+a2)*sqrt(h^2+(a1/(2*tan(pi/n))-a2/(2*tan(pi/n)))^2)', U2);
      add('asosiy', 'To‘la sirt yuzasi', 'S = S₁ + S₂ + S_yon', 'fpy_S1+fpy_S2+0.5*n*(a1+a2)*sqrt(h^2+(a1/(2*tan(pi/n))-a2/(2*tan(pi/n)))^2)', U2);
      add('asosiy', 'Barcha qirralar yig‘indisi', 'L = n(a₁ + a₂) + n·b', 'n*(a1+a2)+n*sqrt(h^2+(a1/(2*sin(pi/n))-a2/(2*sin(pi/n)))^2)', U1);

      add('kesim', 'O‘q kesimi (trapetsiya)', 'S = (m₁ + m₂)h', '(a1/(2*tan(pi/n))+a2/(2*tan(pi/n)))*h', U2);
      add('kesim', 'Asosga parallel kesim (o‘rtada)', 'a = (a₁ + a₂)/2', 'n*((a1+a2)/2)^2/(4*tan(pi/n))', U2);
      add('kesim', 'Yon yoq kesimi', 'S = ½(a₁ + a₂)l', '0.5*(a1+a2)*sqrt(h^2+(a1/(2*tan(pi/n))-a2/(2*tan(pi/n)))^2)', U2);
      add('kesim', 'Yarim balandlikdagi kesim yuzasi', 'S = S_o‘rta', 'n*((a1+a2)/2)^2/(4*tan(pi/n))', U2);

      add('balandlik', 'Balandlik', 'h', 'h', U1);
      add('balandlik', 'To‘liq piramida balandligi', 'H = h·a₁/(a₁ − a₂)', 'h*a1/(a1-a2)', U1);
      add('balandlik', 'Yon qirra uzunligi', 'b = √(h² + (R₁ − R₂)²)', 'sqrt(h^2+(a1/(2*sin(pi/n))-a2/(2*sin(pi/n)))^2)', U1);
      add('balandlik', 'Asos apofemalari', 'm₁, m₂', 'a1/(2*tan(pi/n))', U1);

      add('burchak', 'Yon yoq va asos orasidagi burchak', 'α = arctan(h/(m₁ − m₂))', 'atan(h/(a1/(2*tan(pi/n))-a2/(2*tan(pi/n))))*180/pi', DEG);
      add('burchak', 'Yon qirra va asos orasidagi burchak', 'β = arctan(h/(R₁ − R₂))', 'atan(h/(a1/(2*sin(pi/n))-a2/(2*sin(pi/n))))*180/pi', DEG);

      add('qoshimcha', 'O‘rta kesim yuzasi', 'S = S₁/4 + S₂/4 + √(S₁S₂)/2', 'fpy_S1/4+fpy_S2/4+sqrt(fpy_S1*fpy_S2)/2', U2);
      add('qoshimcha', 'To‘liq piramida hajmi', 'V = ⅓S₁H', 'fpy_S1*h*a1/(a1-a2)/3', U3);
      add('qoshimcha', 'Kesilgan qism hajmi', 'V = V_to‘liq − V_yuqori', 'fpy_S1*h*a1/(a1-a2)/3-fpy_S2*(h*a1/(a1-a2)-h)/3', U3);
      add('qoshimcha', 'Hajm va sirt nisbati', 'V/S', '(h/3*(fpy_S1+sqrt(fpy_S1*fpy_S2)+fpy_S2))/(fpy_S1+fpy_S2+0.5*n*(a1+a2)*sqrt(h^2+(a1/(2*tan(pi/n))-a2/(2*tan(pi/n)))^2))', U1);
      break;
    }
    default: {
      // Regular polyhedra
      const a = p.a;
      const idx = kind === 'tetra' ? 0 : kind === 'octa' ? 1 : kind === 'dodeca' ? 2 : 3;
      const faceArea = kind === 'dodeca' ? (a * a / 4) * Math.sqrt(25 + 10 * Math.sqrt(5)) : (Math.sqrt(3) / 4) * a * a;
      const S = [Math.sqrt(3) * a * a, 2 * Math.sqrt(3) * a * a, 3 * Math.sqrt(25 + 10 * Math.sqrt(5)) * a * a, 5 * Math.sqrt(3) * a * a][idx];
      const V = [
        a ** 3 / (6 * Math.SQRT2),
        (Math.SQRT2 / 3) * a ** 3,
        ((15 + 7 * Math.sqrt(5)) / 4) * a ** 3,
        ((5 * (3 + Math.sqrt(5))) / 12) * a ** 3
      ][idx];
      const R = [
        (a * Math.sqrt(6)) / 4,
        (a * Math.SQRT2) / 2,
        ((Math.sqrt(3) * (1 + Math.sqrt(5))) / 4) * a,
        (a / 4) * Math.sqrt(10 + 2 * Math.sqrt(5))
      ][idx];
      const ri = [
        (a * Math.sqrt(6)) / 12,
        (a * Math.sqrt(6)) / 6,
        (a / 2) * Math.sqrt((25 + 11 * Math.sqrt(5)) / 10),
        (a * Math.sqrt(3) * (3 + Math.sqrt(5))) / 12
      ][idx];
      const F = [4, 8, 12, 20][idx];
      const E = [6, 12, 30, 30][idx];
      const dihedral = [70.5288, 109.4712, 116.5651, 138.1897][idx];
      const name = kind === 'tetra' ? 'Tetraedr' : kind === 'octa' ? 'Oktaedr' : kind === 'dodeca' ? 'Dodekaedr' : 'Ikosaedr';
      const Vexpr = [
        'a^3/(6*sqrt(2))',
        '(sqrt(2)/3)*a^3',
        '((15+7*sqrt(5))/4)*a^3',
        '((5*(3+sqrt(5)))/12)*a^3'
      ][idx];
      const Sexpr = [
        'sqrt(3)*a^2',
        '2*sqrt(3)*a^2',
        '3*sqrt(25+10*sqrt(5))*a^2',
        '5*sqrt(3)*a^2'
      ][idx];

      add('asosiy', `${name} hajmi`, 'V = k·a³', Vexpr, U3);
      add('asosiy', 'To‘la sirt yuzasi', 'S = F·S_yoq', Sexpr, U2);
      add('asosiy', 'Bitta yoq yuzasi', 'S_yoq', `${faceArea.toFixed(8)}`, U2);
      add('asosiy', 'Yoqlar soni F', `${F}`, `${F}`, 'ta');
      add('asosiy', 'Qirralar soni E', `${E}`, `${E}`, 'ta');
      add('asosiy', 'Uchlar soni V', `${[4, 6, 20, 12][idx]}`, `${[4, 6, 20, 12][idx]}`, 'ta');
      add('asosiy', 'Barcha qirralar yig‘indisi', 'L = E · a', `a*${E}`, U1);
      add('asosiy', 'Bir uchdan chiquvchi qirralar', `${[3, 4, 3, 5][idx]} ta`, `${[3, 4, 3, 5][idx]}`, 'ta');

      add('kesim', 'O‘rta tekislik kesimi', 'Kesim — muntazam ko‘pburchak', `sqrt(3)/4*a^2*${[3, 4, 6, 10][idx]}`, U2, 'Qirralarning o‘rtalaridan');
      add('kesim', 'Qirraga parallel kesim', 'S = S_yoq', `${faceArea.toFixed(8)}`, U2);
      add('kesim', 'Uchdan o‘tuvchi kesim', 'S = ½a²sin(dihedral)', `0.5*a^2*sin(${dihedral}*pi/180)`, U2);
      add('kesim', 'Markazdan o‘tuvchi kesim yuzasi', 'S = ½·P_kesim·ri', `0.5*${[3, 4, 6, 10][idx]}*a*${ri.toFixed(6)}`, U2);
      add('kesim', 'Eng katta kesim (markaziy)', 'S_max', `${(0.5 * [3, 4, 6, 10][idx] * a * ri).toFixed(6)}`, U2);

      add('balandlik', 'Tashqi chizilgan shar radiusi R', 'R', `${R.toFixed(8)}`, U1);
      add('balandlik', 'Ichki chizilgan shar radiusi r', 'r', `${ri.toFixed(8)}`, U1);
      add('balandlik', 'O‘rta shar radiusi', 'r_m = (R + r)/2', `${((R + ri) / 2).toFixed(8)}`, U1);
      add('balandlik', 'Balandlik (asosga tushirilgan)', 'H', `${[Math.sqrt(2 / 3) * a, a, 0, 0][idx].toFixed(6)}`, U1, idx > 1 ? 'Yoqlar muntazam ko‘pburchak' : 'Bir uchdan asosga');

      add('burchak', 'Ikki yoq orasidagi burchak (dihedral)', 'φ', `${dihedral}`, DEG);
      add('burchak', 'Yuzalar orasidagi burchak', 'φ/2', `${(dihedral / 2).toFixed(4)}`, DEG);
      add('burchak', 'Qirra va radius orasidagi burchak', 'α', `${(Math.acos(ri / R) * 180 / Math.PI).toFixed(4)}`, DEG);

      add('qoshimcha', 'Eyler formulasi', 'V − E + F = 2', `${[4, 6, 20, 12][idx]} - ${E} + ${F}`, '');
      add('qoshimcha', 'Hajm va sirt nisbati', 'V/S = r/3', `${(V / S).toFixed(6)}`, U1);
      add('qoshimcha', 'Simmetriya tekisliklari', `${[6, 9, 15, 15][idx]} ta`, `${[6, 9, 15, 15][idx]}`, 'ta');
      add('qoshimcha', 'Tashqi shar hajmi', 'V = 4/3πR³', `(4/3)*pi*${R.toFixed(8)}^3`, U3);
      add('qoshimcha', 'Ichki shar hajmi', 'V = 4/3πr³', `(4/3)*pi*${ri.toFixed(8)}^3`, U3);
      break;
    }
  }
  return out;
}

/** Full 20+ formula catalog for one solid with the current parameters filled in. */
export function formulaCatalog(kind: SolidKind, params: Record<string, number>): FormulaEntry[] {
  const scope: Record<string, number> = { ...params };
  scope.pi = Math.PI;
  const n = Math.max(3, Math.round(params.n ?? 4));
  scope.n = n;
  scope.kind_box_cube = Math.abs((params.a ?? 0) - (params.b ?? -1)) < 1e-9 && Math.abs((params.b ?? 0) - (params.c ?? -2)) < 1e-9 ? 1 : 0;
  scope.prism_Sb = (n * (params.a ?? 0) ** 2) / (4 * Math.tan(Math.PI / n));
  scope.pyr_Sb = (n * (params.a ?? 0) ** 2) / (4 * Math.tan(Math.PI / n));
  scope.pyr_l = Math.sqrt((params.h ?? 0) ** 2 + ((params.a ?? 0) / (2 * Math.tan(Math.PI / n))) ** 2);
  scope.fpy_S1 = (n * (params.a1 ?? 0) ** 2) / (4 * Math.tan(Math.PI / n));
  scope.fpy_S2 = (n * (params.a2 ?? 0) ** 2) / (4 * Math.tan(Math.PI / n));
  return build(kind, scope);
}
