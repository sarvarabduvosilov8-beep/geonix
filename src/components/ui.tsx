import { ReactNode } from 'react';
import { motion } from 'framer-motion';

export function Glass({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`glass ${className}`}>{children}</div>;
}

export function PanelTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h3 className="label">{children}</h3>
      {right}
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  unit,
  integer,
  hint
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  unit?: string;
  integer?: boolean;
  hint?: string;
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min || 1)) * 100));
  const shown = integer ? Math.round(value) : Number(value.toFixed(step < 0.1 ? 2 : 1));
  return (
    <div className="py-1.5">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="text-[12px] text-slate-300">{label}</span>
        <span className="mono flex items-baseline gap-1 text-[12px] font-semibold text-cyan-200">
          {shown.toLocaleString('ru-RU')}
          {unit ? <span className="text-[10px] font-normal text-slate-400">{unit}</span> : null}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        style={{ ['--fill' as string]: `${pct}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint ? <p className="mt-0.5 text-[10px] leading-tight text-slate-500">{hint}</p> : null}
    </div>
  );
}

export function Chip({
  active,
  onClick,
  children,
  className = '',
  title
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`btn px-2.5 py-1.5 text-[12px] ${active ? 'btn-active' : ''} ${className}`}
    >
      {children}
    </button>
  );
}

export function Toggle({
  label,
  checked,
  onChange
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-xl px-1 py-2 text-left transition-colors hover:bg-white/[0.03]"
    >
      <span className="text-[12px] text-slate-300">{label}</span>
      <span
        className={`relative h-[22px] w-[38px] shrink-0 rounded-full border transition-colors duration-200 ${
          checked ? 'border-cyan-300/50 bg-cyan-400/30' : 'border-white/10 bg-white/[0.08]'
        }`}
      >
        <span
          className={`absolute top-[2px] h-[16px] w-[16px] rounded-full bg-white shadow transition-all duration-200 ${
            checked ? 'left-[19px]' : 'left-[2px]'
          }`}
        />
      </span>
    </button>
  );
}

export function Btn({
  children,
  onClick,
  active,
  primary,
  className = '',
  disabled,
  type = 'button'
}: {
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
  primary?: boolean;
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`btn ${primary ? 'btn-primary' : active ? 'btn-active' : ''} ${
        disabled ? 'cursor-not-allowed opacity-40' : ''
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function Stat({
  label,
  value,
  unit,
  accent
}: {
  label: string;
  value: string;
  unit?: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2">
      <div className="label normal-case tracking-normal text-[10px] text-slate-400">{label}</div>
      <div className={`mono mt-0.5 text-[15px] font-semibold ${accent ? 'text-cyan-200' : 'text-white'}`}>
        {value}
        {unit ? <span className="ml-1 text-[10px] font-normal text-slate-400">{unit}</span> : null}
      </div>
    </div>
  );
}

export function Fade({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex rounded-xl border border-white/10 bg-black/25 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded-lg px-2 py-1.5 text-[12px] font-medium transition-all ${
            value === o.value ? 'bg-white/[0.14] text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}