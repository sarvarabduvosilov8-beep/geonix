import React from 'react';
import { ComponentType, lazy, Suspense, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
const Lab = lazy(() => import('./pages/Lab'));
const Builder = lazy(() => import('./pages/Builder'));
const Problems = lazy(() => import('./pages/Problems'));
const Lessons = lazy(() => import('./pages/Lessons'));
const Games = lazy(() => import('./pages/Games'));
const Formulas = lazy(() => import('./pages/Formulas'));
const Projection = lazy(() => import('./pages/Projection'));
const Coordinates = lazy(() => import('./pages/Coordinates'));
const Slicer = lazy(() => import('./pages/Slicer'));
const ExoticGeometry = lazy(() => import('./pages/ExoticGeometry'));
const GeometryAI = lazy(() => import('./pages/GeometryAI'));
import Footer from './components/Footer';
const Admin = lazy(() => import('./pages/Admin'));
const Teacher = lazy(() => import('./pages/Teacher'));
const Student = lazy(() => import('./pages/Student'));
import { onLabRequest, readLabRequest, LabRequest } from './lib/labBridge';

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { error: string | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(err: any) {
    return { error: String(err?.message || err) };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="flex h-dvh items-center justify-center px-4 text-slate-100">
          <div className="glass max-w-md p-5 text-center">
            <h2 className="text-[14px] font-semibold text-rose-300">Xato</h2>
            <p className="mt-2 text-[12px] text-slate-300">{this.state.error}</p>
            <button type="button" className="mt-3 btn" onClick={() => window.location.assign('/')}>Bosh sahifaga</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

type PageId = 'lab' | 'projection' | 'coords' | 'slicer' | 'ai' | 'builder' | 'problems' | 'lessons' | 'games' | 'formulas' | 'exotic';

interface NavEntry {
  id: PageId;
  label: string;
  short: string;
  Comp: ComponentType<{ initial?: LabRequest | null }>;
  icon: JSX.Element;
}

const NAV: NavEntry[] = [
  {
    id: 'lab',
    label: 'Laboratoriya',
    short: 'Lab',
    Comp: Lab,
    icon: (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" strokeLinejoin="round" />
        <path d="M4 7.5l8 4.5 8-4.5M12 12v9" opacity="0.65" />
      </svg>
    )
  },
  {
    id: 'projection',
    label: 'Proyeksiya',
    short: '2D/3D',
    Comp: Projection,
    icon: (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6">
        <rect x="3" y="4" width="7.5" height="7.5" rx="1.2" />
        <rect x="13.5" y="4" width="7.5" height="7.5" rx="1.2" opacity="0.7" />
        <rect x="3" y="14" width="7.5" height="6" rx="1.2" opacity="0.7" />
        <path d="M13.5 17.5l3.2-6 4.3 6h-7.5z" strokeLinejoin="round" />
      </svg>
    )
  },
  {
    id: 'coords',
    label: 'Koordinatalar',
    short: 'XYZ',
    Comp: Coordinates,
    icon: (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M5 19V5M5 19h15M5 19l9 3" strokeLinecap="round" />
        <circle cx="13" cy="9" r="1.7" fill="currentColor" stroke="none" />
        <path d="M13 9l-5 7h9" opacity="0.55" strokeLinejoin="round" />
      </svg>
    )
  },
  {
    id: 'slicer',
    label: 'Qatlamlar',
    short: 'Qatlam',
    Comp: Slicer,
    icon: (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6">
        <ellipse cx="12" cy="6.5" rx="7.5" ry="2.6" />
        <ellipse cx="12" cy="12" rx="7.5" ry="2.6" opacity="0.7" />
        <ellipse cx="12" cy="17.5" rx="7.5" ry="2.6" opacity="0.5" />
      </svg>
    )
  },
  {
    id: 'ai',
    label: 'Geometry AI',
    short: 'AI',
    Comp: GeometryAI,
    icon: (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M12 3l1.9 4.4L18 9.3l-4.1 1.9L12 15.6l-1.9-4.4L6 9.3l4.1-1.9L12 3z" strokeLinejoin="round" />
        <path d="M18 15l.9 2.1 2.1.9-2.1.9L18 21l-.9-2.1-2.1-.9 2.1-.9L18 15z" strokeLinejoin="round" opacity="0.75" />
      </svg>
    )
  },
  {
    id: 'builder',
    label: 'Konstruktor',
    short: 'Konstruktor',
    Comp: Builder,
    icon: (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M4 17l6-10 4 6 2-3 4 7H4z" strokeLinejoin="round" />
        <path d="M14 5v4M12 7h4" strokeLinecap="round" />
      </svg>
    )
  },
  {
    id: 'lessons',
    label: 'Darslar',
    short: 'Dars',
    Comp: Lessons,
    icon: (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M4 5h16v14H4z" strokeLinejoin="round" />
        <path d="M8 9h8M8 13h5" strokeLinecap="round" opacity="0.7" />
      </svg>
    )
  },
  {
    id: 'games',
    label: "O'yinlar",
    short: "O'yin",
    Comp: Games,
    icon: (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M6 12h4m-2-2v4" strokeLinecap="round" />
        <circle cx="15" cy="11" r="1.2" fill="currentColor" stroke="none" />
        <circle cx="18" cy="13" r="1.2" fill="currentColor" stroke="none" />
        <rect x="3" y="7" width="18" height="10" rx="3" strokeLinejoin="round" />
      </svg>
    )
  },
  {
    id: 'problems',
    label: 'Masalalar',
    short: 'Masala',
    Comp: Problems,
    icon: (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M5 4h11l3 3v13H5z" strokeLinejoin="round" />
        <path d="M8 11h8M8 15h5" strokeLinecap="round" opacity="0.7" />
      </svg>
    )
  },
  {
    id: 'exotic',
    label: 'Exotic Geometry',
    short: 'Exotic',
    Comp: ExoticGeometry,
    icon: (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M12 3c4 0 7 3 7 7s-3 7-7 7-7-3-7-7 3-7 7-7z" strokeLinejoin="round" opacity="0.6" />
        <path d="M5 12h14" strokeLinecap="round" />
      </svg>
    )
  },
  {
    id: 'formulas',
    label: 'Formulalar',
    short: 'Formula',
    Comp: Formulas,
    icon: (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M6 6h12M12 6v12M8 18h8" strokeLinecap="round" />
        <circle cx="17" cy="14" r="2" opacity="0.5" />
      </svg>
    )
  }
];

const SITE_URL = 'https://geonix.freebuff.site';

const PAGE_META: Record<string, { title: string; description: string }> = {
  '/': { title: 'GEONIX — 3D geometriya laboratoriyasi', description: 'Interaktiv 3D geometriya laboratoriyasi: jismlar, kesimlar, formulalar va hisoblar.' },
  '/exotic': { title: 'Exotic geometriya — GEONIX geometriya labi', description: 'Exotic geometriya: gyroid, Sierpinski, Menger, Mandelbulb va boshqa fraktal hamda minimal sirtlar.' },
  '/problems': { title: 'Masalalar — GEONIX geometriya labi', description: 'Geometriya masalalari: mavzu va daraja bo\'yicha filter, javobni tekshirish va bosqichma-bosqich yechim.' },
  '/lessons': { title: 'Darslar — GEONIX geometriya labi', description: 'Geometriya darslari: qadamlar, formulalar va interaktiv 3D namunalar.' },
  '/games': { title: "O'yinlar — GEONIX geometriya labi", description: "Geometriya o'yinlari: ball to'plash va bilimni sinash." },
  '/lab': { title: 'Laboratoriya — GEONIX geometriya labi', description: '3D laboratoriya: jism tanlash, kesuvchi tekislik, kesim yuzasi va perimetri, hisoblar.' },
  '/admin': { title: 'Admin panel — GEONIX', description: 'Admin panel: o\'qituvchilar, sinflar va o\'quvchilar statistikasi.' },
  '/teacher': { title: "O'qituvchi paneli — GEONIX", description: "O'qituvchi paneli: sinflar, o'quvchilar va faoliyat statistikasi." }
};

function pathToPage(pathname: string): PageId {
  const p = pathname.replace(/\/+$/, '') || '/';
  if (p === '/exotic') return 'exotic';
  if (p === '/problems') return 'problems';
  if (p === '/lessons') return 'lessons';
  if (p === '/games') return 'games';
  return 'lab';
}

function metaForPath(pathname: string) {
  const p = pathname.replace(/\/+$/, '') || '/';
  if (p.startsWith('/admin')) return PAGE_META['/admin'];
  if (p.startsWith('/teacher')) return PAGE_META['/teacher'];
  if (p.startsWith('/s/')) return { title: "O'quvchi — GEONIX", description: "O'quvchi kabineti va saqlangan modellar." };
  return PAGE_META[p] || PAGE_META['/'];
}

const PAGE_TO_PATH: Partial<Record<PageId, string>> = {
  lab: '/lab',
  exotic: '/exotic',
  problems: '/problems',
  lessons: '/lessons',
  games: '/games'
};

const MOBILE_MAIN: PageId[] = ['lab', 'projection', 'coords', 'ai'];

export default function App() {
  const [path, setPath] = useState(() => (typeof window === 'undefined' ? '/' : window.location.pathname));
  const [page, setPage] = useState<PageId>(() => (typeof window === 'undefined' ? 'lab' : pathToPage(window.location.pathname)));
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [sheet, setSheet] = useState(false);
  const [labSeed, setLabSeed] = useState<LabRequest | null>(() => readLabRequest());
  useEffect(() => {
    const onPop = () => {
      const p = window.location.pathname;
      setPath(p);
      if (!p.startsWith('/admin') && !p.startsWith('/teacher') && !p.startsWith('/s/')) {
        setPage(pathToPage(p));
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const navigateTo = (to: string) => {
    if (to === path) return;
    window.history.pushState({}, '', to);
    setPath(to);
  };

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.removeEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  useEffect(() => {
    const off = onLabRequest((req) => {
      setLabSeed(req);
      setPage('lab');
    });
    return off;
  }, []);

  useEffect(() => {
    const m = metaForPath(path);
    document.title = m.title;
    document.documentElement.lang = 'uz';
    let desc = document.head.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    if (!desc) { desc = document.createElement('meta'); desc.name = 'description'; document.head.appendChild(desc); }
    desc.content = m.description;
    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = `${SITE_URL}${path === '/' ? '/' : path}`;
    const og = (name: string, value: string) => {
      let el = document.head.querySelector(`meta[property="${name}"]`) as HTMLMetaElement | null;
      if (!el) { el = document.createElement('meta'); el.setAttribute('property', name); document.head.appendChild(el); }
      el.content = value;
    };
    og('og:title', m.title);
    og('og:description', m.description);
    og('og:url', `${SITE_URL}${path === '/' ? '/' : path}`);
    og('og:type', 'website');
    og('og:image', `${SITE_URL}/og.png`);
    og('og:site_name', 'GEONIX');
    og('og:locale', 'uz_UZ');
    const tw = (name: string, value: string) => {
      let el = document.head.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
      if (!el) { el = document.createElement('meta'); el.name = name; document.head.appendChild(el); }
      el.content = value;
    };
    tw('twitter:card', 'summary_large_image');
    tw('twitter:title', m.title);
    tw('twitter:description', m.description);
    tw('twitter:image', `${SITE_URL}/og.png`);
  }, [path]);

  const entry = NAV.find((n) => n.id === page) ?? NAV[0];
  const PageComp = entry.Comp;

  const go = (id: PageId) => {
    setPage(id);
    setSheet(false);
    const to = PAGE_TO_PATH[id];
    if (to && to !== path) {
      window.history.pushState({}, '', to);
      setPath(to);
    }
  };

  if (path.startsWith('/admin')) {
    return (
      <Suspense fallback={<div className="flex h-full items-center justify-center text-[12px] text-slate-400">Yuklanmoqda…</div>}>
        <ErrorBoundary><Admin /></ErrorBoundary>
      </Suspense>
    );
  }
  if (path.startsWith('/teacher')) {
    return (
      <Suspense fallback={<div className="flex h-full items-center justify-center text-[12px] text-slate-400">Yuklanmoqda…</div>}>
        <ErrorBoundary><Teacher /></ErrorBoundary>
      </Suspense>
    );
  }
  if (path.startsWith('/s/')) {
    return (
      <Suspense fallback={<div className="flex h-full items-center justify-center text-[12px] text-slate-400">Yuklanmoqda…</div>}>
        <ErrorBoundary><Student /></ErrorBoundary>
      </Suspense>
    );
  }

  return (
    <div className="flex h-dvh flex-col">
      <div className="app-bg" />

      <header className="z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-white/[0.07] bg-[#05070d]/70 px-3 backdrop-blur-2xl lg:h-16 lg:px-4">
        <button type="button" onClick={() => go('lab')} className="flex min-w-0 items-center gap-2.5 text-left">
          <img src="/logo.svg" alt="GEONIX logo" className="h-9 w-9 shrink-0 rounded-xl lg:h-10 lg:w-10" />
          <div className="min-w-0">
            <h1 className="truncate text-[15px] font-semibold tracking-[0.16em] text-white lg:text-[16px]">
              GEONIX
            </h1>
            <p className="hidden truncate text-[9.5px] uppercase tracking-[0.2em] text-cyan-300/70 sm:block">
              geometry lab
            </p>
          </div>
        </button>

        <nav className="no-scrollbar hidden items-center gap-0.5 overflow-x-auto rounded-xl border border-white/[0.07] bg-white/[0.03] p-1 lg:flex">
          {NAV.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => go(n.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] font-medium transition-colors xl:px-2.5 xl:text-[12px] ${
                page === n.id ? 'bg-white/[0.13] text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {n.icon}
              <span className="hidden xl:inline">{n.label}</span>
              <span className="xl:hidden">{n.short}</span>
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <span
            className={`hidden items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-medium sm:flex ${
              online
                ? 'border-emerald-300/25 bg-emerald-400/10 text-emerald-300'
                : 'border-amber-300/25 bg-amber-400/10 text-amber-300'
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${online ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            {online ? 'Online' : 'Offline'}
          </span>
        </div>
      </header>

      <main className="relative min-h-0 flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={page}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="h-full"
          >
            <Suspense fallback={<div className="flex h-full items-center justify-center text-[12px] text-slate-400">Yuklanmoqda…</div>}>
              <PageComp initial={page === 'lab' ? labSeed : undefined} />
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer />

      <nav className="z-30 flex h-[58px] shrink-0 items-stretch gap-0.5 border-t border-white/[0.08] bg-[#05070d]/85 px-1.5 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl lg:hidden">
        {MOBILE_MAIN.map((id) => {
          const n = NAV.find((x) => x.id === id)!;
          return (
            <button
              key={id}
              type="button"
              onClick={() => go(id)}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[9.5px] font-medium transition-colors ${
                page === id ? 'text-cyan-300' : 'text-slate-500'
              }`}
            >
              {n.icon}
              {n.short}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setSheet(true)}
          className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[9.5px] font-medium transition-colors ${
            sheet ? 'text-cyan-300' : 'text-slate-500'
          }`}
        >
          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M4 7h16M4 12h16M4 17h10" strokeLinecap="round" />
          </svg>
          Yana
        </button>
      </nav>

      <AnimatePresence>
        {sheet ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-end bg-black/60 backdrop-blur-sm lg:hidden"
            onClick={() => setSheet(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0.6 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 30, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="glass w-full rounded-b-none p-3 pb-[calc(18px+env(safe-area-inset-bottom))]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/20" />
              <div className="grid grid-cols-2 gap-1.5">
                {NAV.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => go(n.id)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-[12.5px] ${
                      page === n.id
                        ? 'border-cyan-300/40 bg-cyan-300/[0.12] text-cyan-100'
                        : 'border-white/[0.07] bg-white/[0.03] text-slate-200'
                    }`}
                  >
                    {n.icon}
                    {n.label}
                  </button>
                ))}
              </div>
              <p className="mt-2 px-1 text-center text-[10px] text-slate-500">
                GEONIX · Abduvosilov Sarvar · © {new Date().getFullYear()}
              </p>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
