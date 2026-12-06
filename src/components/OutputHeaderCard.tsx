import type { StudioProject, UploadedSkillBundle, UploadedVoAudio } from '../types/studio';
import {
  GOOGLE_AI_STUDIO_TTS_URL,
  buildClaudeRedirectUrl,
  buildClaudeReferenceTxt,
  buildPlainScript,
  buildTaggedVo,
  computeMetrics,
  hasNahViolation,
} from '../utils/studioGenerator';

interface OutputHeaderCardProps {
  project: StudioProject;
  includeVoTags: boolean;
  skillBundle: UploadedSkillBundle | null;
  voAudio: UploadedVoAudio | null;
  onDownloadTxt: () => void;
  onCopyAndOpenClaude: (masterPrompt: string) => void;
  onCopyVoAndOpenTts: (voText: string) => void;
}

function formatDurationLabel(seconds: number): string {
  if (seconds >= 60 && seconds % 60 === 0) {
    return `${seconds / 60} menit`;
  }
  return `${seconds} detik`;
}

export function OutputHeaderCard({
  project,
  includeVoTags,
  skillBundle,
  voAudio,
  onDownloadTxt,
  onCopyAndOpenClaude,
  onCopyVoAndOpenTts,
}: OutputHeaderCardProps) {
  const { words, estSeconds, targetDuration } = computeMetrics(project);
  const nahViolation = hasNahViolation(project);
  const masterPrompt = buildClaudeReferenceTxt(project, includeVoTags, skillBundle, voAudio);
  const claudeUrl = buildClaudeRedirectUrl(masterPrompt);
  const voForTts = includeVoTags ? buildTaggedVo(project) : buildPlainScript(project);

  return (
    <article className="rounded-lg bg-surface-container-low text-on-surface border-2 border-outline shadow-[4px_4px_0px_#1E1F24] p-gutter-md sm:p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
      <div className="flex flex-col gap-gutter-sm min-w-0">
        <h2 className="font-headline text-headline-lg text-on-surface text-balance">{project.title}</h2>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <span className="px-2.5 py-1 rounded-DEFAULT font-label text-label-sm bg-accent text-on-accent border border-outline">
            {project.series}
          </span>
          <span className="px-2.5 py-1 rounded-DEFAULT font-label text-label-sm bg-surface-container text-on-surface border border-outline/25">
            {project.ratio}
          </span>
          <span className="px-2.5 py-1 rounded-DEFAULT font-label text-label-sm bg-surface-container text-on-surface border border-outline/25 tabular-nums">
            Target {formatDurationLabel(targetDuration)}
          </span>
          {nahViolation ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-DEFAULT bg-error-container text-on-error-container border border-error/40">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                warning
              </span>
              <span className="font-label text-label-sm">Terdeteksi kata “Nah”!</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-DEFAULT bg-success-container text-on-success-container border border-success/40">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                shield
              </span>
              <span className="font-label text-label-sm">Bebas “Nahh”</span>
            </span>
          )}
          {skillBundle && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-DEFAULT bg-surface-container-high text-on-surface border border-outline/40">
              <span className="material-symbols-outlined text-[15px] text-secondary" aria-hidden="true">
                folder_zip
              </span>
              <span className="font-label text-label-sm">Skill: {skillBundle.fileName}</span>
            </span>
          )}
          {voAudio && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-DEFAULT bg-success-container text-on-success-container border border-success/40 tabular-nums">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                audio_file
              </span>
              <span className="font-label text-label-sm">
                VO: {voAudio.fileName}
                {voAudio.durationSeconds > 0 ? ` (${voAudio.durationSeconds} dtk)` : ''}
              </span>
            </span>
          )}
          <span className="font-body text-body-md text-on-surface-variant tabular-nums">
            Estimasi VO: ~{estSeconds} detik • {words} kata
          </span>
          <span className="font-body text-body-md text-on-surface-variant">
            • {project.generatedBy === 'gemini' ? 'Gemini AI Live' : 'Template Mode Instan'}
          </span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-gutter-sm w-full sm:w-auto">
        <a
          href={claudeUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onCopyAndOpenClaude(masterPrompt)}
          className="inline-flex items-center justify-center gap-gutter-sm px-4 py-2.5 rounded-md bg-accent text-on-accent border-2 border-outline shadow-[3px_3px_0px_#1E1F24] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 transition-transform duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary cursor-pointer max-w-full"
        >
          <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
            content_copy
          </span>
          <span className="font-label text-label-lg">Copy &amp; Buka Claude</span>
          <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
            open_in_new
          </span>
        </a>

        <a
          href={GOOGLE_AI_STUDIO_TTS_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onCopyVoAndOpenTts(voForTts)}
          className="inline-flex items-center justify-center gap-gutter-xs px-3.5 py-2.5 rounded-md bg-surface-container text-on-surface border-2 border-outline shadow-[3px_3px_0px_#1E1F24] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 transition-transform duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer max-w-full"
        >
          <span className="material-symbols-outlined text-[18px] text-secondary shrink-0" aria-hidden="true">
            record_voice_over
          </span>
          <span className="font-label text-label-lg">Copy VO &amp; Buka TTS</span>
          <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">
            open_in_new
          </span>
        </a>

        <button
          type="button"
          onClick={onDownloadTxt}
          className="inline-flex items-center justify-center gap-gutter-sm px-4 py-2.5 rounded-md bg-primary text-on-primary border-2 border-outline shadow-[3px_3px_0px_#FFC107] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 transition-transform duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent cursor-pointer max-w-full"
        >
          <span className="material-symbols-outlined text-[18px] text-accent shrink-0" aria-hidden="true">
            download
          </span>
          <span className="font-label text-label-lg">Unduh .txt</span>
        </button>
      </div>
    </article>
  );
}
