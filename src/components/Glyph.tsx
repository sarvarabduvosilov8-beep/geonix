import { SolidKind } from '../lib/solids';

export default function Glyph({ kind, className = 'h-5 w-5' }: { kind: SolidKind; className?: string }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.3,
    strokeLinejoin: 'round' as const,
    strokeLinecap: 'round' as const
  };
  switch (kind) {
    case 'box':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
          <path {...common} d="M12 3l7.5 4.2v9.6L12 21l-7.5-4.2V7.2L12 3z" />
          <path {...common} d="M4.5 7.2L12 11.4l7.5-4.2M12 11.4V21" opacity="0.65" />
        </svg>
      );
    case 'prism':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
          <path {...common} d="M12 2.6l8 4v10.8l-8 4-8-4V6.6l8-4z" />
          <path {...common} d="M4 6.6l8 4 8-4M12 10.6v10.8" opacity="0.6" />
        </svg>
      );
    case 'pyramid':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
          <path {...common} d="M12 2.5L21 19H3L12 2.5z" />
          <path {...common} d="M12 2.5V13M12 13l9 6M12 13l-9 6" opacity="0.6" />
        </svg>
      );
    case 'cylinder':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
          <ellipse {...common} cx="12" cy="6" rx="7" ry="2.6" />
          <path {...common} d="M5 6v12c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6" />
        </svg>
      );
    case 'cone':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
          <ellipse {...common} cx="12" cy="19" rx="7" ry="2.6" />
          <path {...common} d="M12 3l7 16M12 3L5 19" />
        </svg>
      );
    case 'sphere':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
          <circle {...common} cx="12" cy="12" r="8.5" />
          <ellipse {...common} cx="12" cy="12" rx="8.5" ry="3.4" opacity="0.6" />
        </svg>
      );
    case 'frustumCone':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
          <ellipse {...common} cx="12" cy="5.5" rx="4" ry="1.6" />
          <ellipse {...common} cx="12" cy="19" rx="7.5" ry="2.6" />
          <path {...common} d="M8 5.5L4.5 19M16 5.5L19.5 19" />
        </svg>
      );
    case 'frustumPyramid':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
          <path {...common} d="M12 4.5l5 3v3l-5 3-5-3v-3l5-3z" />
          <path {...common} d="M12 13.5L4 19h16l-8-5.5z" opacity="0.7" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden>
          <path {...common} d="M12 2.8l8 4.6v9.2l-8 4.6-8-4.6V7.4l8-4.6z" />
          <path {...common} d="M8.2 5.1h7.6M4.5 8.6l12 6.8M7.5 18.4l9-11.2" opacity="0.55" />
      </svg>
      );
  }
}
