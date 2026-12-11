const IG = 'https://instagram.com/justlsarvar';
const TG = 'https://t.me/abduvosilovs';

function InstagramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[15px] w-[15px]" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5.2" />
      <circle cx="12" cy="12" r="4.1" />
      <circle cx="17.1" cy="6.9" r="1.05" fill="currentColor" stroke="none" />
    </svg>
  );
}

function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[15px] w-[15px]" fill="currentColor" aria-hidden>
      <path d="M21.6 4.3c-.3-.3-.8-.4-1.3-.2L3.5 10.5c-.5.2-.8.7-.7 1.2.1.5.5.8 1 .9l4.1.9 1.4 5.1c.1.5.5.9 1 .9.4 0 .8-.2 1-.6l2.2-2.9 4.1 3c.3.2.6.3.9.3.2 0 .4-.1.6-.2.4-.2.6-.6.6-1L22 5.6c.1-.5-.1-1-.4-1.3zM9.1 13.1l8.4-5.2-6.9 6.4-.3 2.8-1.2-4z" />
    </svg>
  );
}

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="z-10 shrink-0 border-t border-white/[0.07] bg-[#05070d]/70 px-3 py-2 backdrop-blur-2xl lg:px-5 lg:py-3">
      <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <img src="/logo.svg" alt="GEONIX" className="h-7 w-7 rounded-lg lg:h-8 lg:w-8" />
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[12px] font-semibold tracking-[0.14em] text-white">GEONIX</span>
              <span className="hidden text-[9px] uppercase tracking-[0.18em] text-cyan-300/70 sm:inline">geometry lab</span>
            </div>
            <p className="hidden truncate text-[10px] text-slate-500 sm:block">
              Fazoviy geometriya laboratoriyasi · kesimlar, koordinatalar, qatlamlar va geometry AI
            </p>
            <p className="text-[9.5px] text-slate-500 sm:hidden">
              Muallif: Abduvosilov Sarvar · © {year}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={IG}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram: @justlsarvar"
            className="group flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2 py-1.5 text-slate-300 transition-colors hover:border-pink-300/40 hover:bg-pink-400/10 hover:text-pink-200"
          >
            <InstagramIcon />
            <span className="hidden text-[10.5px] font-medium lg:inline">@justlsarvar</span>
          </a>
          <a
            href={TG}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Telegram: @abduvosilovs"
            className="group flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2 py-1.5 text-slate-300 transition-colors hover:border-sky-300/40 hover:bg-sky-400/10 hover:text-sky-200"
          >
            <TelegramIcon />
            <span className="hidden text-[10.5px] font-medium lg:inline">@abduvosilovs</span>
          </a>
          <div className="hidden text-right text-[9.5px] leading-tight text-slate-500 sm:block">
            <div>© {year} GEONIX</div>
            <div className="text-slate-400">Abduvosilov Sarvar</div>
          </div>
        </div>
      </div>
    </footer>
  );
}
