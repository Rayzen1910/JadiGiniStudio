import type { EngineMode } from '../types/studio';

interface StudioHeaderProps {
  engineMode: EngineMode;
  onOpenSettings: () => void;
}

export function StudioHeader({ engineMode, onOpenSettings }: StudioHeaderProps) {
  const isGemini = engineMode === 'gemini';

  return (
    <header className="sticky top-0 z-30 bg-surface-container-low border-b border-outline/20">
      <div className="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg py-3 flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 shrink-0 rounded-md bg-primary flex items-center justify-center border border-outline shadow-[2px_2px_0px_#FFC107]">
            <svg viewBox="0 0 40 40" className="w-7 h-7" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path
                d="M8 8C8 5.79086 9.79086 4 12 4H28C30.2091 4 32 5.79086 32 8V24C32 26.2091 30.2091 28 28 28H17L10 34V28H12C9.79086 28 8 26.2091 8 24V8Z"
                fill="#FFFDF7"
              />
              <circle cx="20" cy="14.5" r="5.5" fill="#FFC107" />
              <path
                d="M17.5 19.5H22.5V21.5C22.5 22.3284 21.8284 23 21 23H19C18.1716 23 17.5 22.3284 17.5 21.5V19.5Z"
                fill="#FF8F00"
              />
              <path
                d="M19.2 12.2C19.2 11.5 19.8 11 20.4 11C21.1 11 21.6 11.5 21.6 12.1C21.6 12.6 21.2 12.9 20.7 13.3C20.2 13.7 20 14 20 14.7"
                stroke="#1E1F24"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <circle cx="20" cy="16.8" r="0.9" fill="#1E1F24" />
            </svg>
          </div>
          <div className="min-w-0 flex flex-col">
            <div className="flex items-center gap-gutter-sm">
              <h1 className="font-headline text-headline-md text-on-surface tracking-tight whitespace-nowrap">
                Jadi Gini Studio
              </h1>
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full font-label text-label-sm bg-accent text-on-accent border border-outline whitespace-nowrap">
                @jadi-gini-creator
              </span>
            </div>
            <p className="font-body text-body-md text-on-surface-variant hidden sm:block">
              Ide → Naskah Hook + “Jadi gini...” → Storyboard &amp;{' '}
              <span className="font-mono text-mono-sm">referensi video.txt</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-gutter-sm px-3 py-2 rounded-DEFAULT bg-surface-container text-on-surface border border-outline/25 hover:bg-surface-container-high hover:border-outline transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer whitespace-nowrap shrink-0"
            title="Pengaturan Engine AI"
          >
            <span className={`w-2 h-2 rounded-full ${isGemini ? 'bg-secondary' : 'bg-success'}`} aria-hidden="true" />
            <span className="font-label text-label-lg hidden sm:inline">
              {isGemini ? 'Gemini AI Live' : 'Mode Instan'}
            </span>
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
              tune
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
