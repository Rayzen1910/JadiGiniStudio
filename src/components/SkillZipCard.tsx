import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import type { UploadedSkillBundle } from '../types/studio';
import { formatSkillBundleForPrompt, parseSkillZip } from '../utils/skillZipParser';

interface SkillZipCardProps {
  skillBundle: UploadedSkillBundle | null;
  onSkillLoaded: (bundle: UploadedSkillBundle) => void;
  onClearSkill: () => void;
  onCopySkill: (skillText: string) => void;
  onError: (msg: string) => void;
}

export function SkillZipCard({
  skillBundle,
  onSkillLoaded,
  onClearSkill,
  onCopySkill,
  onError,
}: SkillZipCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [showFiles, setShowFiles] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.zip')) {
      onError('Mohon unggah file berformat .zip (berisi SKILL.md / aset instruksi).');
      return;
    }

    setIsParsing(true);
    try {
      const parsed = await parseSkillZip(file);
      onSkillLoaded(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal membaca file .zip.';
      onError(message);
    } finally {
      setIsParsing(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    void handleFile(e.target.files?.[0]);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    void handleFile(e.dataTransfer.files?.[0]);
  };

  return (
    <article className="rounded-lg bg-surface-container-low text-on-surface border-2 border-outline shadow-[4px_4px_0px_#1E1F24] p-gutter-md h-full flex flex-col">
      <header className="flex flex-wrap items-center justify-between gap-gutter-sm mb-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <span className="material-symbols-outlined text-[20px] text-secondary" aria-hidden="true">
            folder_zip
          </span>
          <h3 className="font-headline text-headline-md text-on-surface">2. Skill Motion Graphic (.zip)</h3>
        </div>
        {skillBundle && (
          <span className="font-label text-label-sm px-2 py-0.5 rounded-DEFAULT bg-success-container text-on-success-container border border-success/40">
            Tersimpan Permanen
          </span>
        )}
      </header>

      <input
        ref={inputRef}
        type="file"
        accept=".zip,application/zip"
        onChange={handleInputChange}
        className="hidden"
        aria-label="Unggah file skill motion graphic (.zip)"
      />

      {skillBundle ? (
        <div className="flex flex-col gap-gutter-sm">
          <div className="rounded-md border border-outline/25 bg-surface-container p-3 flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="min-w-0 flex flex-col gap-0.5">
              <div className="font-title text-title-md text-on-surface truncate">{skillBundle.fileName}</div>
              <div className="font-body text-body-md text-on-surface-variant tabular-nums">
                {skillBundle.files.length} file teks • {skillBundle.totalChars.toLocaleString('id-ID')} karakter • tidak
                hilang saat refresh
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
              <button
                type="button"
                onClick={() => onCopySkill(formatSkillBundleForPrompt(skillBundle))}
                className="px-2.5 py-1.5 rounded-DEFAULT bg-accent text-on-accent border border-outline hover:opacity-90 font-label text-label-sm cursor-pointer whitespace-nowrap"
              >
                Copy Skill
              </button>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="px-2.5 py-1.5 rounded-DEFAULT bg-surface-container-low text-on-surface border border-outline/25 hover:border-outline font-label text-label-sm cursor-pointer whitespace-nowrap"
              >
                Ganti .zip
              </button>
              <button
                type="button"
                onClick={onClearSkill}
                aria-label="Hapus file skill"
                className="px-2.5 py-1.5 rounded-DEFAULT bg-error-container text-on-error-container border border-error/30 hover:opacity-90 font-label text-label-sm cursor-pointer whitespace-nowrap"
              >
                Hapus
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowFiles((prev) => !prev)}
            className="self-start inline-flex items-center gap-1 font-label text-label-sm text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {showFiles ? 'expand_less' : 'expand_more'}
            </span>
            <span>{showFiles ? 'Sembunyikan daftar file skill' : 'Lihat daftar file di dalam .zip'}</span>
          </button>

          {showFiles && (
            <ul className="rounded-DEFAULT border border-outline/20 bg-surface-container-low p-2.5 max-h-36 overflow-y-auto custom-scroll flex flex-col gap-1">
              {skillBundle.files.map((f) => (
                <li
                  key={f.path}
                  className="flex items-center justify-between gap-2 font-mono text-mono-sm text-on-surface"
                >
                  <span className="truncate">{f.path}</span>
                  <span className="text-on-surface-variant shrink-0 tabular-nums">
                    {f.content.length.toLocaleString('id-ID')} kar
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-md border-2 border-dashed px-4 py-5 text-center transition-colors duration-state-change ease-state-change cursor-pointer flex flex-col items-center gap-gutter-xs ${
            isDragging
              ? 'border-outline bg-accent/25'
              : 'border-outline/35 bg-surface-container/60 hover:border-outline hover:bg-surface-container'
          }`}
        >
          <span className="material-symbols-outlined text-[24px] text-secondary" aria-hidden="true">
            upload_file
          </span>
          <span className="font-title text-title-md text-on-surface">
            {isParsing ? 'Membaca isi file .zip...' : 'Masukkan file skill motion graphic (.zip)'}
          </span>
          <span className="font-body text-body-md text-on-surface-variant text-pretty">
            Klik atau tarik file <span className="font-mono text-mono-sm">.zip</span> ke sini. Isi skill otomatis ikut
            di dalam <strong>1 Prompt Besar</strong> untuk Claude.
          </span>
        </div>
      )}
    </article>
  );
}
