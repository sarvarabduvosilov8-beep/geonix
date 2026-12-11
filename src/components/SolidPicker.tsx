import Glyph from './Glyph';
import { SOLID_SPECS, SolidKind } from '../lib/solids';

export default function SolidPicker({
  kind,
  onSelect,
  columns = 2
}: {
  kind: SolidKind;
  onSelect: (k: SolidKind) => void;
  columns?: 2 | 3;
}) {
  return (
    <div className={`grid gap-1.5 ${columns === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
      {SOLID_SPECS.map((s) => (
        <button
          key={s.kind}
          type="button"
          onClick={() => onSelect(s.kind)}
          title={s.name}
          className={`flex items-center gap-2 rounded-xl border px-2 py-2 text-left text-[11.5px] font-medium transition-all ${
            kind === s.kind
              ? 'border-cyan-300/40 bg-cyan-300/[0.14] text-cyan-50'
              : 'border-white/[0.07] bg-white/[0.03] text-slate-300 hover:bg-white/[0.07]'
          }`}
        >
          <span className={kind === s.kind ? 'text-cyan-200' : 'text-slate-400'}>
            <Glyph kind={s.kind} />
          </span>
          <span className="leading-tight">{s.short}</span>
        </button>
      ))}
    </div>
  );
}
