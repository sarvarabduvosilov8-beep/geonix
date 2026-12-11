export function fmt(n: number, maxDecimals = 3): string {
  if (!Number.isFinite(n)) return '—';
  const abs = Math.abs(n);
  if (abs !== 0 && (abs < 1e-4 || abs >= 1e7)) return n.toExponential(3).replace('.', ',');
  const rounded = Number(n.toFixed(maxDecimals));
  if (Object.is(rounded, -0)) return '0';
  return rounded.toLocaleString('ru-RU', { maximumFractionDigits: maxDecimals });
}

export function fmtShort(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 100) return fmt(n, 1);
  if (abs >= 10) return fmt(n, 2);
  return fmt(n, 3);
}
