import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type {
  AspectRatio,
  EngineMode,
  HookType,
  IdeaFormValues,
  PacingType,
  SeriesOption,
  TrendingIdeaSuggestion,
  TrendingSearchPrefs,
} from '../types/studio';
import { DURATION_PRESETS } from '../utils/studioGenerator';

interface IdeaFormCardProps {
  values: IdeaFormValues;
  includeVoTags: boolean;
  isGenerating: boolean;
  isFetchingIdeas: boolean;
  trendingIdeas: TrendingIdeaSuggestion[];
  trendingError: string | null;
  trendingPrefs: TrendingSearchPrefs;
  engineMode: EngineMode;
  serverHasKey: boolean | null;
  onChange: (patch: Partial<IdeaFormValues>) => void;
  onToggleVoTags: (checked: boolean) => void;
  onTrendingPrefsChange: (patch: Partial<TrendingSearchPrefs>) => void;
  onFetchTrendingIdeas: () => void;
  onSelectTrendingIdea: (item: TrendingIdeaSuggestion) => void;
  onDismissTrendingIdeas: () => void;
  onSubmit: (e: FormEvent) => void;
}

export function IdeaFormCard({
  values,
  includeVoTags,
  isGenerating,
  isFetchingIdeas,
  trendingIdeas,
  trendingError,
  trendingPrefs,
  engineMode,
  serverHasKey,
  onChange,
  onToggleVoTags,
  onTrendingPrefsChange,
  onFetchTrendingIdeas,
  onSelectTrendingIdea,
  onDismissTrendingIdeas,
  onSubmit,
}: IdeaFormCardProps) {
  const isPresetDuration = DURATION_PRESETS.some((p) => p.value === values.durationSeconds);
  const [customMode, setCustomMode] = useState(!isPresetDuration);
  const [showTrendingPrefs, setShowTrendingPrefs] = useState(false);

  useEffect(() => {
    const matchesPreset = DURATION_PRESETS.some((p) => p.value === values.durationSeconds);
    setCustomMode(!matchesPreset);
  }, [values.durationSeconds]);

  return (
    <article className="rounded-lg bg-surface-container-low text-on-surface border-2 border-outline shadow-[4px_4px_0px_#1E1F24] p-gutter-md sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-gutter-sm mb-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-[20px] text-secondary" aria-hidden="true">
            lightbulb
          </span>
          <h2 className="font-headline text-headline-md text-on-surface">1. Ide &amp; Struktur Video</h2>
        </div>
      </header>

      <form onSubmit={onSubmit} className="flex flex-col gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
            <label htmlFor="topic-idea-input" className="font-label text-label-lg text-on-surface">
              Isi Topik Anda
            </label>
            <button
              type="button"
              onClick={() => setShowTrendingPrefs((prev) => !prev)}
              disabled={isFetchingIdeas || isGenerating}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-DEFAULT bg-surface-container text-on-surface border border-outline/40 hover:border-outline hover:bg-accent/30 transition-colors font-label text-label-sm cursor-pointer disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[15px] text-secondary" aria-hidden="true">
                trending_up
              </span>
              <span>{isFetchingIdeas ? 'Mencari Ide Viral...' : 'Cari Ide Viral (Gemini)'}</span>
            </button>
          </div>
          <textarea
            id="topic-idea-input"
            rows={2}
            value={values.idea}
            onChange={(e) => onChange({ idea: e.target.value })}
            placeholder="Isi topik Anda atau klik Cari Ide Viral..."
            className="w-full rounded-md border border-outline/30 bg-surface-container-low px-3.5 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-outline focus:outline-none focus:ring-2 focus:ring-accent"
            required
          />

          {showTrendingPrefs && (
            <div className="rounded-md border-2 border-outline bg-surface-container p-3 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-sm text-on-surface flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px] text-secondary" aria-hidden="true">
                    tune
                  </span>
                  Setting Pencarian Ide Viral
                </span>
                <button
                  type="button"
                  onClick={() => setShowTrendingPrefs(false)}
                  className="px-2 py-0.5 rounded-sm bg-surface-container-low border border-outline/30 hover:border-outline font-label text-label-sm text-on-surface-variant cursor-pointer"
                >
                  Tutup
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant">Durasi</span>
                  <select
                    value={String(trendingPrefs.durationSeconds)}
                    onChange={(e) => {
                      const val = e.target.value;
                      onTrendingPrefsChange({
                        durationSeconds: val === 'auto' ? 'auto' : Number(val),
                      });
                    }}
                    className="w-full rounded-DEFAULT border border-outline/30 bg-surface-container-low px-2.5 py-1.5 font-body text-body-md text-on-surface focus:border-outline focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="auto">Bebas (Campur)</option>
                    <option value="30">30 detik</option>
                    <option value="45">45 detik</option>
                    <option value="60">60 detik</option>
                    <option value="90">90 detik</option>
                    <option value="120">120 detik</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant">Aspek Rasio</span>
                  <select
                    value={trendingPrefs.ratio}
                    onChange={(e) =>
                      onTrendingPrefsChange({ ratio: e.target.value as AspectRatio | 'auto' })
                    }
                    className="w-full rounded-DEFAULT border border-outline/30 bg-surface-container-low px-2.5 py-1.5 font-body text-body-md text-on-surface focus:border-outline focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="auto">Bebas</option>
                    <option value="9:16">9:16 (Shorts/Reels)</option>
                    <option value="16:9">16:9 (Landscape)</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-variant">Seri Konten</span>
                  <select
                    value={trendingPrefs.series}
                    onChange={(e) =>
                      onTrendingPrefsChange({ series: e.target.value as SeriesOption })
                    }
                    className="w-full rounded-DEFAULT border border-outline/30 bg-surface-container-low px-2.5 py-1.5 font-body text-body-md text-on-surface focus:border-outline focus:outline-none focus:ring-2 focus:ring-accent"
                  >
                    <option value="AUTO">Otomatis</option>
                    <option value="WHAT IF?">WHAT IF?</option>
                    <option value="KENAPA?">KENAPA?</option>
                    <option value="CARA KERJA">CARA KERJA</option>
                    <option value="AWAL MULA">AWAL MULA</option>
                  </select>
                </label>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowTrendingPrefs(false);
                  onFetchTrendingIdeas();
                }}
                disabled={isFetchingIdeas || isGenerating}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-DEFAULT bg-accent text-on-accent border-2 border-outline shadow-[2px_2px_0px_#1E1F24] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform font-label text-label-md cursor-pointer disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                  auto_awesome
                </span>
                <span>{isFetchingIdeas ? 'Mencari Ide Viral...' : 'Cari Ide Sekarang'}</span>
              </button>
            </div>
          )}

          {trendingError && (
            <div className="rounded-DEFAULT border border-error/40 bg-error-container text-on-error-container px-3 py-2 font-body text-body-md">
              {trendingError}
            </div>
          )}

          {trendingIdeas.length > 0 && (
            <div className="rounded-md border-2 border-outline bg-surface-container p-2.5 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label text-label-sm text-on-surface flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px] text-secondary" aria-hidden="true">
                    whatshot
                  </span>
                  Pilih Ide Viral (setting otomatis terisi):
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onFetchTrendingIdeas}
                    disabled={isFetchingIdeas}
                    className="px-2 py-0.5 rounded-sm bg-surface-container-low border border-outline/30 hover:border-outline font-label text-label-sm text-on-surface cursor-pointer disabled:opacity-50"
                  >
                    Acak Lagi
                  </button>
                  <button
                    type="button"
                    onClick={onDismissTrendingIdeas}
                    className="px-2 py-0.5 rounded-sm bg-surface-container-low border border-outline/30 hover:border-outline font-label text-label-sm text-on-surface-variant cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2 max-h-96 overflow-y-auto custom-scroll pr-0.5">
                {trendingIdeas.map((item, idx) => {
                  const rate = Number.isFinite(item.viralRate) ? item.viralRate : 85;
                  const rateLabel = rate >= 90 ? 'Sangat Viral' : rate >= 80 ? 'Tinggi' : 'Naik Daun';
                  return (
                    <div
                      key={`${item.idea}-${idx}`}
                      className="w-full rounded-DEFAULT border border-outline/30 bg-surface-container-low p-2.5 flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectTrendingIdea(item)}
                          className="text-left flex-1 font-title text-title-md text-on-surface hover:text-secondary leading-snug cursor-pointer"
                        >
                          {item.idea}
                        </button>
                        <div
                          className="shrink-0 px-2 py-0.5 rounded-sm bg-accent text-on-accent border border-outline flex items-center gap-1"
                          title={`Estimasi Viral Rate: ${rate}% (${rateLabel})`}
                        >
                          <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                            local_fire_department
                          </span>
                          <span className="font-mono text-mono-sm font-bold tabular-nums">{rate}%</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 rounded-sm bg-surface-container overflow-hidden border border-outline/15">
                          <div
                            className="h-full bg-secondary transition-all"
                            style={{ width: `${Math.min(100, Math.max(10, rate))}%` }}
                          />
                        </div>
                        <span className="font-label text-label-sm text-secondary shrink-0">
                          Viral Rate: {rateLabel}
                        </span>
                      </div>

                      <p className="font-body text-body-md text-on-surface-variant">{item.whyViral}</p>

                      {Array.isArray(item.youtubeExamples) && item.youtubeExamples.length > 0 && (
                        <div className="rounded-sm bg-surface-container border border-outline/20 p-2 flex flex-col gap-1.5">
                          <span className="font-label text-label-sm text-on-surface flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px] text-error" aria-hidden="true">
                              smart_display
                            </span>
                            Contoh Tema Serupa di YouTube:
                          </span>
                          {item.youtubeExamples.map((ex, exIdx) => (
                            <div
                              key={`${ex.title}-${exIdx}`}
                              className="flex items-center justify-between gap-2 text-left"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="font-body text-body-md text-on-surface truncate" title={ex.title}>
                                  {ex.title}
                                </div>
                                <div className="font-label text-label-sm text-on-surface-variant truncate">
                                  {ex.channel}
                                </div>
                              </div>
                              <a
                                href={ex.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-surface-container-low border border-outline/30 hover:border-outline font-label text-label-sm text-on-surface transition-colors"
                              >
                                <span>{ex.isDirectVideo ? 'Tonton' : 'Cari'}</span>
                                <span className="material-symbols-outlined text-[12px]" aria-hidden="true">
                                  open_in_new
                                </span>
                              </a>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded-sm bg-primary text-accent font-label text-label-sm">
                            {item.series}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-sm bg-surface-container border border-outline/20 font-mono text-mono-sm text-on-surface">
                            {item.durationSeconds} dtk
                          </span>
                          <span className="px-1.5 py-0.5 rounded-sm bg-surface-container border border-outline/20 font-label text-label-sm text-on-surface">
                            {item.ratio}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-sm bg-surface-container border border-outline/20 font-label text-label-sm text-on-surface">
                            {item.pacing === 'kilat' ? 'Kilat' : item.pacing === 'deep' ? 'Mendalam' : 'Shorts'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectTrendingIdea(item)}
                          className="px-2.5 py-1 rounded-sm bg-primary text-on-primary hover:opacity-90 font-label text-label-sm cursor-pointer transition-opacity"
                        >
                          Pakai Topik Ini
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-on-surface">Seri Konten</span>
            <select
              value={values.series}
              onChange={(e) => onChange({ series: e.target.value as SeriesOption })}
              className="w-full rounded-md border border-outline/30 bg-surface-container-low px-3 py-2 font-body text-body-md text-on-surface focus:border-outline focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="AUTO">Auto-Deteksi dari Ide</option>
              <option value="WHAT IF?">WHAT IF?</option>
              <option value="KENAPA?">KENAPA?</option>
              <option value="CARA KERJA">CARA KERJA</option>
              <option value="AWAL MULA">AWAL MULA</option>
            </select>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-on-surface">Gaya Hook Awal</span>
            <select
              value={values.hookType}
              onChange={(e) => onChange({ hookType: e.target.value as HookType })}
              className="w-full rounded-md border border-outline/30 bg-surface-container-low px-3 py-2 font-body text-body-md text-on-surface focus:border-outline focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="pertanyaan">Pertanyaan Pemancing</option>
              <option value="pernyataan">Pernyataan Mengejutkan</option>
            </select>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-on-surface">Rasio Layar</span>
            <select
              value={values.ratio}
              onChange={(e) => onChange({ ratio: e.target.value as AspectRatio })}
              className="w-full rounded-md border border-outline/30 bg-surface-container-low px-3 py-2 font-body text-body-md text-on-surface focus:border-outline focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="9:16">9:16 Vertikal (Shorts)</option>
              <option value="16:9">16:9 Horizontal (YouTube)</option>
            </select>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-on-surface">Kedalaman Isi</span>
            <select
              value={values.pacing}
              onChange={(e) => onChange({ pacing: e.target.value as PacingType })}
              className="w-full rounded-md border border-outline/30 bg-surface-container-low px-3 py-2 font-body text-body-md text-on-surface focus:border-outline focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <option value="shorts">Standar Shorts (4-5 Scene)</option>
              <option value="kilat">Kilat / Padat (3 Scene)</option>
              <option value="deep">Mendalam (6+ Scene)</option>
            </select>
          </label>

          <div className="sm:col-span-2 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-lg text-on-surface">Durasi Video</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <select
                aria-label="Durasi Video"
                value={customMode ? 'custom' : String(values.durationSeconds)}
                onChange={(e) => {
                  if (e.target.value === 'custom') {
                    setCustomMode(true);
                  } else {
                    setCustomMode(false);
                    onChange({ durationSeconds: Number(e.target.value) });
                  }
                }}
                className="w-full rounded-md border border-outline/30 bg-surface-container-low px-3 py-2 font-body text-body-md text-on-surface focus:border-outline focus:outline-none focus:ring-2 focus:ring-accent"
              >
                {DURATION_PRESETS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
                <option value="custom">Atur Sendiri (Detik)...</option>
              </select>

              {customMode ? (
                <div className="relative flex items-center">
                  <input
                    type="number"
                    min={15}
                    max={600}
                    step={5}
                    aria-label="Durasi custom dalam detik"
                    value={values.durationSeconds}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      onChange({ durationSeconds: Number.isFinite(val) ? val : 45 });
                    }}
                    className="w-full rounded-md border border-outline/30 bg-surface-container-low pl-3.5 pr-14 py-2 font-mono text-mono-md text-on-surface focus:border-outline focus:outline-none focus:ring-2 focus:ring-accent tabular-nums"
                  />
                  <span className="font-label text-label-sm text-on-surface-variant absolute right-3 pointer-events-none">
                    detik
                  </span>
                </div>
              ) : (
                <div className="rounded-md border border-outline/15 bg-surface-container px-3 py-2 flex items-center justify-between">
                  <span className="font-body text-body-md text-on-surface-variant">Target Naskah</span>
                  <span className="font-mono text-mono-md text-on-surface tabular-nums">
                    ~{Math.round((values.durationSeconds / 60) * 140)} kata
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-lg text-on-surface">
            Poin Khusus / Fakta Wajib <span className="font-body text-body-md text-on-surface-variant">(Opsional)</span>
          </span>
          <input
            type="text"
            value={values.notes}
            onChange={(e) => onChange({ notes: e.target.value })}
            placeholder="Tambahkan poin khusus atau fakta wajib (opsional)..."
            className="w-full rounded-md border border-outline/30 bg-surface-container-low px-3.5 py-2 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-outline focus:outline-none focus:ring-2 focus:ring-accent"
          />
        </label>

        <label className="inline-flex items-center gap-gutter-sm cursor-pointer select-none">
          <input
            type="checkbox"
            checked={includeVoTags}
            onChange={(e) => onToggleVoTags(e.target.checked)}
            className="w-4 h-4 rounded-sm border-outline/40 text-primary focus:ring-accent cursor-pointer accent-primary"
          />
          <span className="font-body text-body-md text-on-surface">
            Sertakan tag VO AI Studio (<span className="font-mono text-mono-sm">&lt;gasp&gt;</span>,{' '}
            <span className="font-mono text-mono-sm">&lt;pause&gt;</span>)
          </span>
        </label>

        {engineMode === 'gemini' && serverHasKey === false && (
          <div className="rounded-md border border-error/40 bg-error-container text-on-error-container px-3 py-2.5 font-body text-body-md">
            <strong>AI Server belum aktif:</strong> tambahkan <span className="font-mono text-mono-sm">GEMINI_API_KEY</span> atau{' '}
            <span className="font-mono text-mono-sm">APINEX_API_KEY</span> di panel <strong>Environment Variables / Secrets</strong>.
          </div>
        )}

        <button
          type="submit"
          disabled={isGenerating}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-5 py-3 rounded-md bg-accent text-on-accent border-2 border-outline shadow-[3px_3px_0px_#1E1F24] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#1E1F24] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0px_#1E1F24] transition-transform duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            auto_awesome
          </span>
          <span className="font-label text-label-lg">
            {isGenerating
              ? engineMode === 'gemini'
                ? 'Menghubungi Gemini AI...'
                : 'Menyusun Naskah & Storyboard...'
              : 'Generate Naskah & Referensi Video'}
          </span>
        </button>
      </form>
    </article>
  );
}
