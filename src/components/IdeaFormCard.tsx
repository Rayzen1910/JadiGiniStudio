import { useState } from 'react';
import type { FormEvent } from 'react';
import type {
  AspectRatio,
  EngineMode,
  HookType,
  IdeaFormValues,
  PacingType,
  SeriesOption,
} from '../types/studio';
import { DURATION_PRESETS } from '../utils/studioGenerator';

interface IdeaFormCardProps {
  values: IdeaFormValues;
  includeVoTags: boolean;
  isGenerating: boolean;
  engineMode: EngineMode;
  serverHasKey: boolean | null;
  onChange: (patch: Partial<IdeaFormValues>) => void;
  onToggleVoTags: (checked: boolean) => void;
  onSubmit: (e: FormEvent) => void;
}

export function IdeaFormCard({
  values,
  includeVoTags,
  isGenerating,
  engineMode,
  serverHasKey,
  onChange,
  onToggleVoTags,
  onSubmit,
}: IdeaFormCardProps) {
  const isPresetDuration = DURATION_PRESETS.some((p) => p.value === values.durationSeconds);
  const [customMode, setCustomMode] = useState(!isPresetDuration);

  return (
    <article className="rounded-lg bg-surface-container-low text-on-surface border-2 border-outline shadow-[4px_4px_0px_#1E1F24] p-gutter-lg">
      <header className="flex flex-wrap items-center justify-between gap-gutter-sm mb-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-[20px] text-secondary" aria-hidden="true">
            lightbulb
          </span>
          <h2 className="font-headline text-headline-md text-on-surface">1. Ide &amp; Struktur Video</h2>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-label text-label-sm bg-surface-container text-on-surface-variant border border-outline/20 shrink-0">
          Anti-“Nahh” Aktif
        </span>
      </header>

      <form onSubmit={onSubmit} className="flex flex-col gap-gutter-md">
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-lg text-on-surface">Isi Topik Anda</span>
          <textarea
            rows={3}
            value={values.idea}
            onChange={(e) => onChange({ idea: e.target.value })}
            placeholder="Isi topik Anda..."
            className="w-full rounded-md border border-outline/30 bg-surface-container-low px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:border-outline focus:outline-none focus:ring-2 focus:ring-accent"
            required
          />
        </label>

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
            <strong>Gemini AI belum aktif:</strong> tambahkan <span className="font-mono text-mono-sm">GEMINI_API_KEY</span> di panel{' '}
            <strong>Settings &gt; Secrets</strong> agar naskah ditulis penuh oleh AI sesuai topik.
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
