import type { StudioProject, StudioTab, UploadedSkillBundle, UploadedVoAudio } from '../types/studio';
import { AutoResizeTextarea } from './AutoResizeTextarea';
import {
  GOOGLE_AI_STUDIO_TTS_URL,
  PALETTE,
  buildClaudeRedirectUrl,
  buildClaudeReferenceTxt,
  buildPlainScript,
  buildStoryboardText,
  buildTaggedVo,
  computeSceneSeconds,
  willPromptFitClaudeUrl,
} from '../utils/studioGenerator';

interface OutputTabsProps {
  project: StudioProject;
  activeTab: StudioTab;
  includeVoTags: boolean;
  skillBundle: UploadedSkillBundle | null;
  voAudio: UploadedVoAudio | null;
  onTabChange: (tab: StudioTab) => void;
  onSceneVoChange: (sceneIndex: number, voText: string) => void;
  onCopy: (text: string, successMessage: string) => void;
  onCopyAndOpenClaude: (masterPrompt: string) => void;
  onCopyVoAndOpenTts: (voText: string) => void;
  onBackToVoPrep: () => void;
}

const TAB_ITEMS: { id: StudioTab; label: string; icon: string }[] = [
  { id: 'claude', label: '1 Prompt Besar (Claude)', icon: 'terminal' },
  { id: 'script', label: 'Edit Naskah & VO', icon: 'description' },
  { id: 'storyboard', label: 'Storyboard Motion', icon: 'movie_edit' },
  { id: 'assets', label: 'Aset & Style Guide', icon: 'palette' },
];

export function OutputTabs({
  project,
  activeTab,
  includeVoTags,
  skillBundle,
  voAudio,
  onTabChange,
  onSceneVoChange,
  onCopy,
  onCopyAndOpenClaude,
  onCopyVoAndOpenTts,
  onBackToVoPrep,
}: OutputTabsProps) {
  const taggedVo = buildTaggedVo(project);
  const plainScript = buildPlainScript(project);
  const claudeTxt = buildClaudeReferenceTxt(project, includeVoTags, skillBundle, voAudio);
  const claudeUrl = buildClaudeRedirectUrl(claudeTxt);
  const fitsInClaudeUrl = willPromptFitClaudeUrl(claudeTxt);

  return (
    <div className="flex flex-col gap-gutter-md">
      <div
        role="tablist"
        aria-label="Panel Output Studio"
        className="inline-flex flex-wrap gap-gutter-xs p-1.5 rounded-md bg-surface-container border border-outline/25 self-start"
      >
        {TAB_ITEMS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onTabChange(tab.id)}
              className={
                isActive
                  ? 'inline-flex items-center gap-gutter-xs px-3.5 py-2 rounded-DEFAULT bg-primary text-on-primary transition-colors duration-state-change ease-state-change cursor-pointer whitespace-nowrap shrink-0'
                  : 'inline-flex items-center gap-gutter-xs px-3.5 py-2 rounded-DEFAULT bg-transparent text-on-surface hover:bg-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer whitespace-nowrap shrink-0'
              }
            >
              <span
                className={`material-symbols-outlined text-[17px] ${isActive ? 'text-accent' : ''}`}
                aria-hidden="true"
              >
                {tab.icon}
              </span>
              <span className="font-label text-label-lg">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="rounded-lg bg-surface-container-low text-on-surface border-2 border-outline shadow-[4px_4px_0px_#1E1F24] p-gutter-lg min-h-[500px]">
        {activeTab === 'script' && (
          <div id="panel-script" role="tabpanel" aria-labelledby="tab-script" className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline/15">
              <p className="font-body text-body-md text-on-surface-variant text-pretty max-w-prose">
                Edit teks di bawah jika ingin menyesuaikan gaya bicaramu — storyboard &amp; file referensi otomatis
                tersinkron.
              </p>
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-gutter-sm w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => onCopy(plainScript, 'Naskah disalin!')}
                  className="inline-flex items-center justify-center gap-gutter-xs px-3.5 py-2 rounded-DEFAULT bg-surface-container text-on-surface border border-outline/25 hover:bg-surface-container-high hover:border-outline transition-colors duration-state-change ease-state-change cursor-pointer max-w-full"
                >
                  <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                    content_copy
                  </span>
                  <span className="font-label text-label-lg">Copy Naskah</span>
                </button>
                <a
                  href={GOOGLE_AI_STUDIO_TTS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onCopyVoAndOpenTts(includeVoTags ? taggedVo : plainScript)}
                  className="inline-flex items-center justify-center gap-gutter-xs px-3.5 py-2 rounded-DEFAULT bg-accent text-on-accent border-2 border-outline shadow-[2px_2px_0px_#1E1F24] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform duration-state-change ease-state-change cursor-pointer max-w-full"
                >
                  <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                    record_voice_over
                  </span>
                  <span className="font-label text-label-lg">Copy VO &amp; Buka AI Studio TTS</span>
                  <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">
                    open_in_new
                  </span>
                </a>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {project.scenes.map((sc, idx) => {
                const isBridge = idx === 1;
                return (
                  <div
                    key={sc.id}
                    className={
                      isBridge
                        ? 'rounded-md border-2 border-accent bg-surface-container-high p-3.5 flex flex-col gap-gutter-xs'
                        : 'rounded-md border border-outline/25 bg-surface-container-low p-3.5 flex flex-col gap-gutter-xs'
                    }
                  >
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                      <span className="font-label text-label-sm uppercase tracking-wider flex items-center gap-gutter-xs text-on-surface">
                        <span className="px-2 py-0.5 rounded-sm bg-primary text-on-primary font-label text-label-sm">
                          SCENE {idx + 1}
                        </span>
                        {sc.label}
                      </span>
                      <div className="flex items-center gap-gutter-sm">
                        <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                          ~{computeSceneSeconds(sc.voText)} dtk
                        </span>
                        <span className="font-label text-label-sm text-on-surface-variant">{sc.teksLayar}</span>
                      </div>
                    </div>
                    <AutoResizeTextarea
                      rows={isBridge ? 1 : 2}
                      value={sc.voText}
                      onChange={(e) => onSceneVoChange(idx, e.target.value)}
                      className="w-full rounded-DEFAULT border border-outline/25 bg-surface-container-low px-3 py-2 font-body text-body-lg text-on-surface focus:border-outline focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                );
              })}
            </div>

            {includeVoTags && (
              <div className="rounded-md border border-outline/30 bg-surface-container p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="px-2 py-0.5 rounded-sm bg-primary text-accent font-label text-label-sm uppercase shrink-0">
                      AI Studio VO
                    </span>
                    <span className="font-title text-title-md text-on-surface">
                      Siap Tempel ke Speech Playground (Friendly)
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-gutter-xs w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => onCopy(taggedVo, 'Teks VO AI Studio disalin!')}
                      className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-DEFAULT bg-surface-container-low text-on-surface border border-outline/25 hover:border-outline transition-colors duration-state-change ease-state-change cursor-pointer max-w-full"
                    >
                      <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">
                        content_copy
                      </span>
                      <span className="font-label text-label-sm">Copy VO</span>
                    </button>
                    <a
                      href={GOOGLE_AI_STUDIO_TTS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onCopyVoAndOpenTts(taggedVo)}
                      className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-DEFAULT bg-accent text-on-accent border border-outline hover:-translate-y-0.5 transition-transform duration-state-change ease-state-change cursor-pointer max-w-full"
                    >
                      <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">
                        record_voice_over
                      </span>
                      <span className="font-label text-label-sm">Copy &amp; Buka Speech Playground</span>
                      <span className="material-symbols-outlined text-[14px] shrink-0" aria-hidden="true">
                        open_in_new
                      </span>
                    </a>
                  </div>
                </div>
                <pre className="font-mono text-mono-md text-on-surface whitespace-pre-wrap leading-relaxed bg-surface-container-low p-3 rounded-DEFAULT border border-outline/15 max-h-52 overflow-y-auto custom-scroll">
                  {taggedVo}
                </pre>
              </div>
            )}
          </div>
        )}

        {activeTab === 'storyboard' && (
          <div
            id="panel-storyboard"
            role="tabpanel"
            aria-labelledby="tab-storyboard"
            className="flex flex-col gap-gutter-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline/15">
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-headline-md text-on-surface">Storyboard Cutout Motion Graphic</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  Gaya gabungan <strong className="text-on-surface">@ginibree</strong> &amp;{' '}
                  <strong className="text-on-surface">@nahhjadi</strong> dengan pemicu kalimat VO (<em>VO Trigger</em>).
                </p>
              </div>
              <button
                type="button"
                onClick={() => onCopy(buildStoryboardText(project), 'Storyboard disalin!')}
                className="inline-flex items-center gap-gutter-xs px-3.5 py-2 rounded-DEFAULT bg-surface-container text-on-surface border border-outline/25 hover:bg-surface-container-high hover:border-outline transition-colors duration-state-change ease-state-change cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  content_copy
                </span>
                <span className="font-label text-label-lg">Copy Storyboard</span>
              </button>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {project.scenes.map((sc, idx) => (
                <article
                  key={sc.id}
                  className="rounded-md border border-outline/25 bg-surface-container-low p-gutter-md flex flex-col gap-gutter-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <span className="px-2.5 py-0.5 rounded-DEFAULT bg-primary text-accent font-label text-label-sm tabular-nums">
                      SCENE {idx + 1} • {sc.label} • ~{computeSceneSeconds(sc.voText)} dtk
                    </span>
                    <span className="px-2.5 py-0.5 rounded-DEFAULT bg-surface-container border border-outline/20 font-label text-label-sm text-on-surface">
                      SFX: {sc.sfx}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-on-surface bg-surface-container p-2.5 rounded-DEFAULT border border-outline/15">
                    <strong>VO Trigger:</strong> “{sc.voText}”
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm items-stretch">
                    <div className="p-2.5 rounded-DEFAULT bg-surface-container-high/50 border border-outline/15 flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm uppercase text-secondary">Visual Cutout</span>
                      <span className="font-body text-body-md text-on-surface">{sc.visual}</span>
                    </div>
                    <div className="p-2.5 rounded-DEFAULT bg-surface-container-high/50 border border-outline/15 flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm uppercase text-secondary">Animasi &amp; Interaksi</span>
                      <span className="font-body text-body-md text-on-surface">{sc.animasi}</span>
                    </div>
                    <div className="p-2.5 rounded-DEFAULT bg-surface-container-high/50 border border-outline/15 flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm uppercase text-secondary">Teks Layar</span>
                      <span className="font-title text-title-md text-on-surface">{sc.teksLayar}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'claude' && (
          <div id="panel-claude" role="tabpanel" aria-labelledby="tab-claude" className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-outline/15">
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-headline-md text-on-surface">
                  Prompt Lengkap (Naskah VO + Storyboard + Referensi + Aset &amp; Style Guide)
                </h3>
                <p className="font-body text-body-md text-on-surface-variant text-pretty max-w-prose">
                  Semua instruksi sudah digabung dalam 1 prompt. Klik <strong>Copy &amp; Buka Claude</strong> untuk
                  menyalin seluruh prompt {skillBundle ? '+ seluruh isi file skill .zip ' : ''}secara utuh lalu buka
                  Claude.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-gutter-sm w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => onCopy(claudeTxt, 'Semua prompt disalin ke clipboard!')}
                  className="inline-flex items-center justify-center gap-gutter-xs px-3 py-2 rounded-DEFAULT bg-surface-container text-on-surface border border-outline/25 hover:bg-surface-container-high hover:border-outline transition-colors duration-state-change ease-state-change cursor-pointer max-w-full"
                >
                  <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                    content_copy
                  </span>
                  <span className="font-label text-label-lg">Copy Saja</span>
                </button>
                <a
                  href={claudeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onCopyAndOpenClaude(claudeTxt)}
                  className="inline-flex items-center justify-center gap-gutter-xs px-3.5 py-2 rounded-DEFAULT bg-accent text-on-accent border-2 border-outline shadow-[2px_2px_0px_#1E1F24] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform duration-state-change ease-state-change cursor-pointer max-w-full"
                >
                  <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                    content_copy
                  </span>
                  <span className="font-label text-label-lg">Copy &amp; Buka Claude</span>
                  <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">
                    open_in_new
                  </span>
                </a>
              </div>
            </div>
            <div className="flex flex-col gap-gutter-xs px-3 py-2.5 rounded-DEFAULT border border-outline/25 bg-surface-container">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                {skillBundle ? (
                  <div className="flex items-start gap-gutter-xs text-on-surface">
                    <span
                      className="material-symbols-outlined text-[18px] text-success shrink-0 mt-0.5"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <span className="font-body text-body-md text-pretty">
                      Skill <strong>{skillBundle.fileName}</strong> ({skillBundle.files.length} file,{' '}
                      {skillBundle.totalChars.toLocaleString('id-ID')} kar) otomatis masuk di dalam prompt.{' '}
                      {!fitsInClaudeUrl && (
                        <strong>
                          Karena ukuran prompt + skill melebihi batas URL browser, klik Copy &amp; Buka Claude lalu
                          tekan Ctrl+V / Cmd+V di chat Claude agar seluruh isi skill ikut tertempel utuh.
                        </strong>
                      )}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-gutter-xs text-on-surface-variant">
                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                      folder_zip
                    </span>
                    <span className="font-body text-body-md">
                      Belum ada skill <span className="font-mono text-mono-sm">.zip</span> diunggah — masukkan file
                      skill motion graphic di panel kiri agar otomatis ikut ke Claude.
                    </span>
                  </div>
                )}
                <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums shrink-0">
                  {claudeTxt.length.toLocaleString('id-ID')} karakter total
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline/15">
                {voAudio ? (
                  <div className="flex items-center gap-gutter-xs text-on-surface">
                    <span className="material-symbols-outlined text-[18px] text-success shrink-0" aria-hidden="true">
                      audio_file
                    </span>
                    <span className="font-body text-body-md text-pretty">
                      Audio VO <strong>{voAudio.fileName}</strong>
                      {voAudio.durationSeconds > 0 ? ` (${voAudio.durationSeconds} detik)` : ''} sudah tercatat di
                      spesifikasi prompt. Lampirkan juga file audio tersebut di chat Claude saat menempel prompt.
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-gutter-xs text-on-surface-variant">
                    <span className="material-symbols-outlined text-[18px] text-secondary shrink-0" aria-hidden="true">
                      graphic_eq
                    </span>
                    <span className="font-body text-body-md">
                      Belum ada file audio VO diunggah (Claude akan memakai estimasi durasi per scene).
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={onBackToVoPrep}
                  className="font-label text-label-sm text-secondary hover:underline cursor-pointer shrink-0"
                >
                  {voAudio ? 'Ganti / Putar Audio VO' : 'Upload Audio VO'}
                </button>
              </div>
            </div>
            <pre className="font-mono text-mono-md whitespace-pre-wrap leading-relaxed bg-primary text-on-primary p-4 rounded-md border border-outline max-h-[480px] overflow-y-auto custom-scroll">
              {claudeTxt}
            </pre>
          </div>
        )}

        {activeTab === 'assets' && (
          <div id="panel-assets" role="tabpanel" aria-labelledby="tab-assets" className="flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <div>
                <h3 className="font-headline text-headline-md text-on-surface">Palet Warna Resmi Jadi Gini</h3>
                <p className="font-body text-body-md text-on-surface-variant">Klik warna untuk menyalin kode hex.</p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-sm">
                {PALETTE.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => onCopy(c.hex, `Kode warna ${c.hex} disalin!`)}
                    className="rounded-md border border-outline p-3 text-left hover:-translate-y-0.5 transition-transform duration-state-change ease-state-change cursor-pointer"
                    style={{
                      backgroundColor: c.hex,
                      color: c.darkText ? '#1E1F24' : '#FFFDF7',
                    }}
                  >
                    <div className="font-title text-title-md">{c.name}</div>
                    <div className="font-mono text-mono-md opacity-85 mt-0.5">{c.hex}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-md border border-outline/25 bg-surface-container p-gutter-md flex flex-col gap-gutter-xs">
              <h4 className="font-title text-title-md text-on-surface flex items-center gap-gutter-xs">
                <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                  auto_awesome_motion
                </span>
                Patokan Style Motion Graphic Referensi Jadi Gini
              </h4>
              <ul className="flex flex-col gap-gutter-xs font-body text-body-md text-on-surface list-disc list-inside">
                <li>
                  <strong>Bingkai &amp; Ornamen Sudut:</strong> Latar Warm Cream (<code>#F3DFC1</code>) berbingkai
                  garis dalam membulat Dark Charcoal (<code>2px solid #1E1F24</code>) + ikon mengambang (<code>+</code>,{' '}
                  <code>×</code>, cincin amber, titik halftone).
                </li>
                <li>
                  <strong>Kartu Foto &amp; Jendela Vektor:</strong> Foto dibingkai kartu putih dengan 2 selotip kertas
                  kuning (<code>#FFC107</code>) di sudut atas; penjelasan pakai jendela vektor datar (peta + pin merah,
                  koran berita, atau kartu istilah).
                </li>
                <li>
                  <strong>Signature Bridge &amp; Closing:</strong> Balon bicara bohlam + <code>JADI GINI</code> saat
                  bridge, lalu maskot balon bicara + banner <code>DI KOMEN!</code> + panah bawah (<code>↓</code>) di
                  akhir video.
                </li>
              </ul>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <div className="rounded-md border border-outline/25 bg-surface-container p-gutter-md flex flex-col gap-gutter-sm">
                <h4 className="font-title text-title-md text-on-surface flex items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                    layers
                  </span>
                  Daftar Aset Visual Cutout
                </h4>
                <ul className="flex flex-col gap-gutter-xs font-body text-body-md text-on-surface list-disc list-inside">
                  {project.assetsVisual.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-md border border-outline/25 bg-surface-container p-gutter-md flex flex-col gap-gutter-sm">
                <h4 className="font-title text-title-md text-on-surface flex items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                    graphic_eq
                  </span>
                  Arahan Audio &amp; SFX
                </h4>
                <ul className="flex flex-col gap-gutter-xs font-body text-body-md text-on-surface list-disc list-inside">
                  {project.assetsSfx.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
