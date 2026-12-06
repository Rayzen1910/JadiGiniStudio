import { useEffect, useState } from 'react';
import type { EngineMode, GeminiModel } from '../types/studio';

interface EngineSettingsModalProps {
  open: boolean;
  engineMode: EngineMode;
  geminiModel: GeminiModel;
  serverHasKey: boolean | null;
  onClose: () => void;
  onSave: (mode: EngineMode, model: GeminiModel) => void;
}

export function EngineSettingsModal({
  open,
  engineMode,
  geminiModel,
  serverHasKey,
  onClose,
  onSave,
}: EngineSettingsModalProps) {
  const [draftMode, setDraftMode] = useState<EngineMode>(engineMode);
  const [draftModel, setDraftModel] = useState<GeminiModel>(geminiModel);

  useEffect(() => {
    if (open) {
      setDraftMode(engineMode);
      setDraftModel(geminiModel);
    }
  }, [open, engineMode, geminiModel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-primary/60 p-gutter-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="rounded-lg bg-surface-container-low text-on-surface border-2 border-outline shadow-[4px_4px_0px_#1E1F24] max-w-md w-full p-gutter-lg flex flex-col gap-gutter-md animate-pop">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h3
            id="settings-modal-title"
            className="font-headline text-headline-md text-on-surface flex items-center gap-gutter-sm"
          >
            <span className="material-symbols-outlined text-[20px] text-secondary" aria-hidden="true">
              memory
            </span>
            Pengaturan Engine Generator
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT bg-surface-container text-on-surface border border-outline/20 hover:bg-surface-container-high transition-colors duration-state-change ease-state-change cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-md text-on-surface-variant text-pretty">
          Pilih <strong className="text-on-surface">Mode Instan</strong> untuk penyusunan kerangka instan di browser,
          atau aktifkan <strong className="text-on-surface">Gemini AI Live</strong> untuk riset topik bebas melalui
          server studio.
        </p>

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-lg text-on-surface">Mode Generator</span>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              onClick={() => setDraftMode('instant')}
              className={`px-3 py-2.5 rounded-md border text-left transition-colors duration-state-change ease-state-change cursor-pointer ${
                draftMode === 'instant'
                  ? 'bg-accent text-on-accent border-2 border-outline shadow-[2px_2px_0px_#1E1F24]'
                  : 'bg-surface-container text-on-surface border-outline/25 hover:bg-surface-container-high'
              }`}
            >
              <div className="font-label text-label-lg">Mode Instan</div>
              <div className="font-body text-body-md opacity-80">Lokal &amp; cepat</div>
            </button>

            <button
              type="button"
              onClick={() => setDraftMode('gemini')}
              className={`px-3 py-2.5 rounded-md border text-left transition-colors duration-state-change ease-state-change cursor-pointer ${
                draftMode === 'gemini'
                  ? 'bg-accent text-on-accent border-2 border-outline shadow-[2px_2px_0px_#1E1F24]'
                  : 'bg-surface-container text-on-surface border-outline/25 hover:bg-surface-container-high'
              }`}
            >
              <div className="font-label text-label-lg">Gemini AI Live</div>
              <div className="font-body text-body-md opacity-80">Riset topik bebas</div>
            </button>
          </div>
        </div>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-lg text-on-surface">Model Gemini</span>
          <select
            value={draftModel}
            onChange={(e) => setDraftModel(e.target.value as GeminiModel)}
            disabled={draftMode !== 'gemini'}
            className="w-full rounded-md border border-outline/30 bg-surface-container-low px-3 py-2 font-body text-body-md text-on-surface focus:border-outline focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-50"
          >
            <option value="gemini-4-hydrogen">Gemini 4 Flash (Cepat &amp; Cerdas)</option>
            <option value="gemini-3.1-flash-lite">Gemini Flash Lite (Ringan &amp; Kilat)</option>
          </select>
        </label>

        {serverHasKey === false && draftMode === 'gemini' && (
          <p className="font-body text-body-md text-on-error-container bg-error-container border border-error/30 rounded-DEFAULT px-3 py-2">
            Secrets server belum memiliki <span className="font-mono text-mono-sm">GEMINI_API_KEY</span> atau{' '}
            <span className="font-mono text-mono-sm">APINEX_API_KEY</span>. Atur di panel{' '}
            <strong>Environment Variables / Secrets</strong> untuk menjalankan AI Live.
          </p>
        )}

        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <button
            type="button"
            onClick={() => onSave('instant', draftModel)}
            className="px-3.5 py-2 rounded-DEFAULT bg-surface-container text-on-surface border border-outline/25 hover:bg-surface-container-high transition-colors duration-state-change ease-state-change cursor-pointer whitespace-nowrap"
          >
            <span className="font-label text-label-lg">Pakai Mode Instan</span>
          </button>
          <button
            type="button"
            onClick={() => onSave(draftMode, draftModel)}
            className="px-4 py-2 rounded-DEFAULT bg-accent text-on-accent border-2 border-outline shadow-[2px_2px_0px_#1E1F24] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform duration-state-change ease-state-change cursor-pointer whitespace-nowrap"
          >
            <span className="font-label text-label-lg">Simpan</span>
          </button>
        </div>
      </div>
    </div>
  );
}
