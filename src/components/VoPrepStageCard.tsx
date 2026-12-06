import { useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import type { StudioProject, UploadedVoAudio } from '../types/studio';
import { AutoResizeTextarea } from './AutoResizeTextarea';
import { formatAudioFileSize, parseVoAudioFile } from '../utils/audioVoParser';
import {
  GOOGLE_AI_STUDIO_TTS_URL,
  buildPlainScript,
  buildTaggedVo,
  computeMetrics,
  computeSceneSeconds,
} from '../utils/studioGenerator';

interface VoPrepStageCardProps {
  project: StudioProject;
  includeVoTags: boolean;
  voAudio: UploadedVoAudio | null;
  onSceneVoChange: (sceneIndex: number, voText: string) => void;
  onVoAudioLoaded: (audio: UploadedVoAudio) => void;
  onClearVoAudio: () => void;
  onCopy: (text: string, successMessage: string) => void;
  onCopyVoAndOpenTts: (voText: string) => void;
  onProceedToFullPrompt: () => void;
  onError: (msg: string) => void;
}

export function VoPrepStageCard({
  project,
  includeVoTags,
  voAudio,
  onSceneVoChange,
  onVoAudioLoaded,
  onClearVoAudio,
  onCopy,
  onCopyVoAndOpenTts,
  onProceedToFullPrompt,
  onError,
}: VoPrepStageCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [showSceneEditor, setShowSceneEditor] = useState(false);

  const { words, estSeconds, targetDuration } = computeMetrics(project);
  const taggedVo = buildTaggedVo(project);
  const plainScript = buildPlainScript(project);
  const voForTts = includeVoTags ? taggedVo : plainScript;

  const handleAudioFile = async (file: File | undefined) => {
    if (!file) return;
    setIsReading(true);
    try {
      const parsed = await parseVoAudioFile(file);
      onVoAudioLoaded(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membaca file audio VO.';
      onError(msg);
    } finally {
      setIsReading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    void handleAudioFile(e.target.files?.[0]);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    void handleAudioFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      {/* Header Proyek Ringkas */}
      <article className="rounded-lg bg-surface-container-low text-on-surface border-2 border-outline shadow-[4px_4px_0px_#1E1F24] p-gutter-md sm:p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs min-w-0">
          <h2 className="font-headline text-headline-lg text-on-surface text-balance">{project.title}</h2>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="px-2.5 py-0.5 rounded-DEFAULT font-label text-label-sm bg-accent text-on-accent border border-outline">
              {project.series}
            </span>
            <span className="font-body text-body-md text-on-surface-variant tabular-nums">
              Target {targetDuration} dtk • Estimasi VO: ~{estSeconds} dtk ({words} kata)
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onProceedToFullPrompt}
          className="inline-flex items-center justify-center gap-gutter-xs px-3.5 py-2 rounded-DEFAULT bg-surface-container text-on-surface border border-outline/40 hover:border-outline font-label text-label-lg cursor-pointer w-full sm:w-auto max-w-full"
        >
          <span>{voAudio ? 'Lanjut ke Prompt Lengkap' : 'Lewati ke Prompt Lengkap'}</span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </article>

      {/* Step 1A: Copy VO & Buka Google AI Studio Text-to-Speech */}
      <article className="rounded-lg bg-surface-container-low text-on-surface border-2 border-outline shadow-[4px_4px_0px_#1E1F24] p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center gap-gutter-xs">
              <span className="px-2 py-0.5 rounded-sm bg-primary text-accent font-label text-label-sm uppercase">
                TAHAP 1
              </span>
              <h3 className="font-headline text-headline-md text-on-surface">
                Buat &amp; Download Audio Voiceover di Google AI Studio TTS
              </h3>
            </div>
            <p className="font-body text-body-md text-on-surface-variant text-pretty max-w-prose">
              Klik <strong>Copy VO &amp; Buka AI Studio TTS</strong>, tempel teksnya di Speech Playground, generate
              suaranya, lalu <strong>download audionya</strong> (.wav/.mp3).
            </p>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-gutter-sm w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onCopy(voForTts, 'Teks VO disalin ke clipboard!')}
              className="inline-flex items-center justify-center gap-gutter-xs px-3 py-2 rounded-DEFAULT bg-surface-container text-on-surface border border-outline/30 hover:border-outline font-label text-label-lg cursor-pointer max-w-full"
            >
              <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                content_copy
              </span>
              <span>Copy VO</span>
            </button>
            <a
              href={GOOGLE_AI_STUDIO_TTS_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onCopyVoAndOpenTts(voForTts)}
              className="inline-flex items-center justify-center gap-gutter-xs px-4 py-2 rounded-DEFAULT bg-accent text-on-accent border-2 border-outline shadow-[3px_3px_0px_#1E1F24] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform duration-state-change ease-state-change cursor-pointer max-w-full"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                record_voice_over
              </span>
              <span className="font-label text-label-lg">Copy VO &amp; Buka AI Studio TTS</span>
              <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">
                open_in_new
              </span>
            </a>
          </div>
        </div>

        <pre className="font-mono text-mono-md text-on-surface whitespace-pre-wrap leading-relaxed bg-surface-container p-3.5 rounded-md border border-outline/20 max-h-56 overflow-y-auto custom-scroll">
          {voForTts}
        </pre>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={() => setShowSceneEditor((prev) => !prev)}
            className="inline-flex items-center gap-1 font-label text-label-sm text-secondary hover:underline cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {showSceneEditor ? 'expand_less' : 'edit_note'}
            </span>
            <span>{showSceneEditor ? 'Tutup edit naskah per scene' : 'Edit teks VO per scene sebelum TTS'}</span>
          </button>
          <span className="font-body text-body-md text-on-surface-variant">
            {includeVoTags ? 'Termasuk tag ekspresi (<gasp>, <pause>, <chuckle>)' : 'Format naskah bersih'}
          </span>
        </div>

        {showSceneEditor && (
          <div className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-outline/15">
            {project.scenes.map((sc, idx) => (
              <div
                key={sc.id}
                className="rounded-DEFAULT border border-outline/20 bg-surface-container p-2.5 flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-sm text-on-surface">
                    SCENE {idx + 1} • {sc.label}
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    ~{computeSceneSeconds(sc.voText)} dtk
                  </span>
                </div>
                <AutoResizeTextarea
                  rows={idx === 1 ? 1 : 2}
                  value={sc.voText}
                  onChange={(e) => onSceneVoChange(idx, e.target.value)}
                  className="w-full rounded-DEFAULT border border-outline/25 bg-surface-container-low px-2.5 py-1.5 font-body text-body-md text-on-surface focus:border-outline focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            ))}
          </div>
        )}
      </article>

      {/* Step 1B: Upload File Audio VO Hasil Download -> Masuk ke Prompt Lengkap */}
      <article className="rounded-lg bg-surface-container-low text-on-surface border-2 border-outline shadow-[4px_4px_0px_#1E1F24] p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-xs">
            <span className="px-2 py-0.5 rounded-sm bg-primary text-accent font-label text-label-sm uppercase">
              TAHAP 2
            </span>
            <h3 className="font-headline text-headline-md text-on-surface">
              Upload Audio VO dari Google AI Studio untuk Masuk ke Prompt Lengkap
            </h3>
          </div>
          <p className="font-body text-body-md text-on-surface-variant text-pretty max-w-prose">
            Setelah selesai download audio VO, unggah filenya di sini. Website otomatis membaca durasi asli audio
            tersebut, menyisipkannya ke dalam <strong>1 Prompt Besar (Claude)</strong>, lalu menampilkan prompt lengkap
            &amp; storyboard.
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="audio/*,.wav,.mp3,.m4a,.ogg,.aac,.webm,.flac"
          onChange={handleInputChange}
          className="hidden"
          aria-label="Unggah file audio voiceover"
        />

        {voAudio ? (
          <div className="rounded-md border-2 border-success/50 bg-success-container/40 p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm min-w-0">
                <span className="material-symbols-outlined text-[24px] text-success shrink-0" aria-hidden="true">
                  audio_file
                </span>
                <div className="min-w-0">
                  <div className="font-title text-title-md text-on-surface truncate">{voAudio.fileName}</div>
                  <div className="font-body text-body-md text-on-surface-variant tabular-nums">
                    {voAudio.durationSeconds > 0 ? `Durasi asli: ${voAudio.durationSeconds} detik • ` : ''}
                    {formatAudioFileSize(voAudio.fileSizeBytes)}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="px-3 py-1.5 rounded-DEFAULT bg-surface-container-low text-on-surface border border-outline/30 hover:border-outline font-label text-label-sm cursor-pointer"
                >
                  Ganti File VO
                </button>
                <button
                  type="button"
                  onClick={onClearVoAudio}
                  className="px-3 py-1.5 rounded-DEFAULT bg-error-container text-on-error-container border border-error/30 hover:opacity-90 font-label text-label-sm cursor-pointer"
                >
                  Hapus
                </button>
              </div>
            </div>

            <audio controls src={voAudio.objectUrl} className="w-full h-10" />

            <button
              type="button"
              onClick={onProceedToFullPrompt}
              className="self-end inline-flex items-center gap-gutter-xs px-4 py-2.5 rounded-md bg-primary text-on-primary border-2 border-outline shadow-[3px_3px_0px_#FFC107] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform duration-state-change ease-state-change font-label text-label-lg cursor-pointer"
            >
              <span>Buka Prompt Lengkap &amp; Storyboard</span>
              <span className="material-symbols-outlined text-[18px] text-accent" aria-hidden="true">
                arrow_forward
              </span>
            </button>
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
            className={`rounded-md border-2 border-dashed px-4 py-7 text-center transition-colors duration-state-change ease-state-change cursor-pointer flex flex-col items-center gap-gutter-xs ${
              isDragging
                ? 'border-outline bg-accent/25'
                : 'border-outline/40 bg-surface-container/70 hover:border-outline hover:bg-surface-container'
            }`}
          >
            <span className="material-symbols-outlined text-[28px] text-secondary" aria-hidden="true">
              upload_file
            </span>
            <span className="font-title text-title-md text-on-surface">
              {isReading ? 'Membaca durasi audio VO...' : 'Upload file audio VO (.wav / .mp3 / .m4a)'}
            </span>
            <span className="font-body text-body-md text-on-surface-variant text-pretty max-w-md">
              Klik atau tarik file audio hasil download dari Google AI Studio ke sini — setelah diunggah, prompt lengkap
              untuk Claude otomatis terbuka.
            </span>
          </div>
        )}
      </article>
    </div>
  );
}
