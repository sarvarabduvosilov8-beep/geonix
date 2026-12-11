import { ReactNode } from 'react';

/** Small, safe renderer for AI answers: bold, inline code, formulas and lists. */
function inline(text: string, keyBase: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const token = m[0];
    if (token.startsWith('**')) {
      nodes.push(
        <strong key={`${keyBase}-b${i}`} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`')) {
      nodes.push(
        <code key={`${keyBase}-c${i}`} className="mono rounded bg-cyan-300/10 px-1 py-0.5 text-[11.5px] text-cyan-200">
          {token.slice(1, -1)}
        </code>
      );
    } else {
      nodes.push(
        <em key={`${keyBase}-i${i}`} className="text-slate-300">
          {token.slice(1, -1)}
        </em>
      );
    }
    last = m.index + token.length;
    i++;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

/** Formula-looking runs are shown in monospace so math reads clearly. */
function formulaSpan(text: string, keyBase: string): ReactNode[] {
  return text.split(/(\$[^$]+\$)/g).map((part, i) =>
    part.startsWith('$') && part.endsWith('$') && part.length > 2 ? (
      <span key={`${keyBase}-f${i}`} className="mono rounded bg-white/[0.06] px-1 py-0.5 text-[11.5px] text-emerald-200">
        {part.slice(1, -1)}
      </span>
    ) : (
      <span key={`${keyBase}-t${i}`}>{inline(part, `${keyBase}-${i}`)}</span>
    )
  );
}

export default function MarkdownLite({ text, className = '' }: { text: string; className?: string }) {
  const lines = text.split('\n');
  return (
    <div className={`space-y-1.5 text-[12.5px] leading-relaxed text-slate-200 ${className}`}>
      {lines.map((line, i) => {
        const t = line.trim();
        if (!t) return <div key={i} className="h-1" />;
        if (/^#{1,4}\s/.test(t)) {
          return (
            <div key={i} className="pt-1 text-[12.5px] font-semibold text-cyan-100">
              {formulaSpan(t.replace(/^#{1,4}\s/, ''), `h${i}`)}
            </div>
          );
        }
        if (/^[-*•]\s/.test(t)) {
          return (
            <div key={i} className="flex gap-1.5 pl-0.5">
              <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-cyan-300/70" />
              <span>{formulaSpan(t.replace(/^[-*•]\s/, ''), `l${i}`)}</span>
            </div>
          );
        }
        const num = t.match(/^(\d+)[.)]\s+(.*)$/);
        if (num) {
          return (
            <div key={i} className="flex gap-1.5">
              <span className="mono shrink-0 text-[11.5px] text-cyan-300">{num[1]}.</span>
              <span>{formulaSpan(num[2], `n${i}`)}</span>
            </div>
          );
        }
        return <p key={i}>{formulaSpan(t, `p${i}`)}</p>;
      })}
    </div>
  );
}
