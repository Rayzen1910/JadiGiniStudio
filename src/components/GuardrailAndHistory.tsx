import type { StudioProject } from '../types/studio';

interface GuardrailAndHistoryProps {
  history: StudioProject[];
  onSelectHistory: (project: StudioProject) => void;
}

export function GuardrailAndHistory({ history, onSelectHistory }: GuardrailAndHistoryProps) {
  return (
    <>
      <article className="rounded-md bg-surface-container-low text-on-surface border border-outline/25 p-gutter-md">
        <div className="flex items-start gap-3">
          <span className="material-symbols-outlined text-[20px] text-secondary shrink-0 mt-0.5" aria-hidden="true">
            verified_user
          </span>
          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-title text-title-md text-on-surface">Aturan Baku Jadi Gini Terkunci</h3>
            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              Hook langsung → Bridge wajib <strong className="text-on-surface">“Jadi gini...”</strong> → Blokir kata{' '}
              <span className="line-through text-error">“Nahh”</span> → Siap ekspor ke{' '}
              <span className="font-mono text-mono-sm">referensi video.txt</span>.
            </p>
          </div>
        </div>
      </article>

      <article className="rounded-md bg-surface-container-low text-on-surface border border-outline/25 p-gutter-md">
        <header className="flex items-center justify-between gap-gutter-sm mb-gutter-sm">
          <div className="flex items-center gap-gutter-xs">
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant" aria-hidden="true">
              history
            </span>
            <h3 className="font-title text-title-md text-on-surface">Riwayat Sesi Ini</h3>
          </div>
          <span className="font-label text-label-sm tabular-nums px-2 py-0.5 rounded-full bg-surface-container text-on-surface">
            {history.length}
          </span>
        </header>
        <div className="flex flex-col gap-gutter-xs max-h-40 overflow-y-auto custom-scroll">
          {history.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant">Belum ada riwayat tambahan.</p>
          ) : (
            history.map((item, idx) => (
              <button
                key={`${item.title}-${idx}`}
                type="button"
                onClick={() => onSelectHistory(item)}
                className="w-full text-left px-3 py-2 rounded-DEFAULT border border-outline/20 bg-surface-container hover:bg-surface-container-high hover:border-outline flex items-center justify-between gap-gutter-sm cursor-pointer transition-colors duration-state-change ease-state-change"
              >
                <span className="font-label text-label-lg text-on-surface truncate">{item.title}</span>
                <span className="font-label text-label-sm px-2 py-0.5 rounded-sm bg-primary text-accent shrink-0">
                  {item.series}
                </span>
              </button>
            ))
          )}
        </div>
      </article>
    </>
  );
}
