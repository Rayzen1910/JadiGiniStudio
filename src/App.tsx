import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { EngineSettingsModal } from './components/EngineSettingsModal';
import { GuardrailAndHistory } from './components/GuardrailAndHistory';
import { IdeaFormCard } from './components/IdeaFormCard';
import { OutputHeaderCard } from './components/OutputHeaderCard';
import { OutputTabs } from './components/OutputTabs';
import { SkillZipCard } from './components/SkillZipCard';
import { StudioHeader } from './components/StudioHeader';
import { Toast } from './components/Toast';
import { VoPrepStageCard } from './components/VoPrepStageCard';
import type {
  EngineMode,
  GeminiModel,
  IdeaFormValues,
  StudioProject,
  StudioTab,
  StudioWorkflowStage,
  TrendingIdeaSuggestion,
  TrendingSearchPrefs,
  UploadedSkillBundle,
  UploadedVoAudio,
} from './types/studio';
import {
  clearPersistedSkillBundle,
  loadPersistedSkillBundle,
  readSyncSkillBundle,
  savePersistedSkillBundle,
} from './utils/skillStorage';
import {
  INITIAL_FORM_VALUES,
  buildClaudeReferenceTxt,
  buildInstantProject,
  willPromptFitClaudeUrl,
} from './utils/studioGenerator';

function cloneProject(project: StudioProject): StudioProject {
  return JSON.parse(JSON.stringify(project)) as StudioProject;
}

export default function App() {
  const [formValues, setFormValues] = useState<IdeaFormValues>(INITIAL_FORM_VALUES);
  const [includeVoTags, setIncludeVoTags] = useState(true);
  const [activeTab, setActiveTab] = useState<StudioTab>('claude');
  const [engineMode, setEngineMode] = useState<EngineMode>(() => {
    try {
      const saved = localStorage.getItem('jg_engine_mode');
      return saved === 'instant' ? 'instant' : 'gemini';
    } catch {
      return 'gemini';
    }
  });
  const [geminiModel, setGeminiModel] = useState<GeminiModel>(() => {
    try {
      const saved = localStorage.getItem('jg_gemini_model');
      return saved === 'gemini-3.1-flash-lite' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';
    } catch {
      return 'gemini-4-hydrogen';
    }
  });
  const [serverHasKey, setServerHasKey] = useState<boolean | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [isFetchingIdeas, setIsFetchingIdeas] = useState(false);
  const [trendingIdeas, setTrendingIdeas] = useState<TrendingIdeaSuggestion[]>([]);
  const [trendingError, setTrendingError] = useState<string | null>(null);
  const [trendingPrefs, setTrendingPrefs] = useState<TrendingSearchPrefs>({
    durationSeconds: 'auto',
    ratio: 'auto',
    series: 'AUTO',
  });
  const seenTrendingRef = useRef<string[]>([]);

  const [project, setProject] = useState<StudioProject | null>(null);
  const [workflowStage, setWorkflowStage] = useState<StudioWorkflowStage>('vo_prep');
  const [voAudio, setVoAudio] = useState<UploadedVoAudio | null>(null);
  const [history, setHistory] = useState<StudioProject[]>([]);
  const [skillBundle, setSkillBundle] = useState<UploadedSkillBundle | null>(() => readSyncSkillBundle());
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const outputSectionRef = useRef<HTMLElement | null>(null);

  const scrollToOutputSection = useCallback(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        outputSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadPersistedSkillBundle().then((persisted) => {
      if (!cancelled && persisted) {
        setSkillBundle(persisted);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (voAudio?.objectUrl) {
        URL.revokeObjectURL(voAudio.objectUrl);
      }
    };
  }, [voAudio]);

  const checkHealth = useCallback(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.hasGeminiKey === 'boolean') {
          setServerHasKey(data.hasGeminiKey);
        }
      })
      .catch(() => {
        setServerHasKey(null);
      });
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2200);
  }, []);

  const copyText = useCallback(
    (text: string, successMsg: string) => {
      let copiedSync = false;
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.left = '-9999px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ta.setSelectionRange(0, text.length);
        copiedSync = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        copiedSync = false;
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(text)
          .then(() => showToast(successMsg))
          .catch(() => {
            showToast(copiedSync ? successMsg : 'Gagal menyalin teks.');
          });
      } else {
        showToast(copiedSync ? successMsg : 'Gagal menyalin teks.');
      }
    },
    [showToast]
  );

  const runGeneration = useCallback(
    async (params: IdeaFormValues) => {
      const trimmedIdea = params.idea.trim();
      if (!trimmedIdea) {
        showToast('Masukkan ide video terlebih dahulu!');
        return;
      }

      setIsGenerating(true);
      setGenerationError(null);
      try {
        let result: StudioProject;

        if (engineMode === 'gemini') {
          const response = await fetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...params, idea: trimmedIdea, model: geminiModel }),
          });
          const rawBody = await response.text();
          let data: Record<string, unknown> | null = null;
          try {
            data = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : null;
          } catch {
            data = null;
          }
          if (!response.ok) {
            const errMsg =
              (data && typeof data.error === 'string' && data.error) ||
              `Server merespons HTTP ${response.status}. Silakan coba lagi sebentar.`;
            throw new Error(errMsg);
          }
          if (!data || !Array.isArray(data.scenes)) {
            throw new Error('Respons server tidak valid. Silakan coba generate ulang.');
          }
          setServerHasKey(true);
          result = data as unknown as StudioProject;
        } else {
          result = buildInstantProject({ ...params, idea: trimmedIdea });
        }

        setProject(result);
        setVoAudio((prev) => {
          if (prev?.objectUrl) URL.revokeObjectURL(prev.objectUrl);
          return null;
        });
        setWorkflowStage('vo_prep');
        setHistory((prev) => [cloneProject(result), ...prev].slice(0, 12));
        showToast('Naskah VO siap! Buat & upload audio di AI Studio TTS dulu ya.');
        scrollToOutputSection();
      } catch (err) {
        const reason = err instanceof Error ? err.message : 'Gagal menghubungi Gemini AI';
        setGenerationError(reason);
        showToast(reason);
      } finally {
        setIsGenerating(false);
      }
    },
    [engineMode, geminiModel, scrollToOutputSection, showToast]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runGeneration(formValues);
  };

  const handleSceneVoChange = (sceneIndex: number, voText: string) => {
    setProject((prev) =>
      prev
        ? {
            ...prev,
            scenes: prev.scenes.map((sc, idx) => (idx === sceneIndex ? { ...sc, voText } : sc)),
          }
        : prev
    );
  };

  const handleDownloadTxt = () => {
    if (!project) return;
    const content = buildClaudeReferenceTxt(project, includeVoTags, skillBundle, voAudio);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'referensi video.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Mengunduh referensi video.txt...');
  };

  const handleCopyAndOpenClaude = useCallback(
    (masterPrompt: string) => {
      const fitsUrl = willPromptFitClaudeUrl(masterPrompt);
      copyText(
        masterPrompt,
        fitsUrl
          ? 'Semua prompt disalin & langsung tertempel di Claude!'
          : 'Prompt + isi skill .zip disalin LENGKAP! Tekan Ctrl+V di Claude untuk menempel semuanya.'
      );
    },
    [copyText]
  );

  const handleCopyVoAndOpenTts = useCallback(
    (voText: string) => {
      copyText(voText, 'Teks VO disalin! Tinggal Ctrl+V di Google AI Studio Text-to-Speech.');
    },
    [copyText]
  );

  const handleSaveSettings = (mode: EngineMode, model: GeminiModel) => {
    setEngineMode(mode);
    setGeminiModel(model);
    try {
      localStorage.setItem('jg_engine_mode', mode);
      localStorage.setItem('jg_gemini_model', model);
    } catch {
      // Ignore storage errors in sandboxed frames
    }
    setSettingsOpen(false);
    showToast(mode === 'gemini' ? 'Gemini AI Live aktif!' : 'Mode Instan aktif');
  };

  const handleSelectHistory = (item: StudioProject) => {
    setProject(cloneProject(item));
    setVoAudio((prev) => {
      if (prev?.objectUrl) URL.revokeObjectURL(prev.objectUrl);
      return null;
    });
    setWorkflowStage('vo_prep');
    showToast('Memuat proyek dari riwayat');
    scrollToOutputSection();
  };

  const handleVoAudioLoaded = useCallback(
    (audio: UploadedVoAudio) => {
      setVoAudio((prev) => {
        if (prev?.objectUrl) URL.revokeObjectURL(prev.objectUrl);
        return audio;
      });
      setWorkflowStage('full_prompt');
      setActiveTab('claude');
      showToast(
        audio.durationSeconds > 0
          ? `Audio VO terbaca (${audio.durationSeconds} dtk)! Prompt lengkap siap untuk Claude.`
          : `Audio VO "${audio.fileName}" siap! Prompt lengkap dibuka.`
      );
    },
    [showToast]
  );

  const handleClearVoAudio = useCallback(() => {
    setVoAudio((prev) => {
      if (prev?.objectUrl) URL.revokeObjectURL(prev.objectUrl);
      return null;
    });
    showToast('File audio VO dihapus.');
  }, [showToast]);

  const handleSkillLoaded = useCallback(
    (bundle: UploadedSkillBundle) => {
      setSkillBundle(bundle);
      void savePersistedSkillBundle(bundle);
      showToast(`Skill "${bundle.fileName}" tersimpan permanen & otomatis ikut ke Claude!`);
    },
    [showToast]
  );

  const handleClearSkill = useCallback(() => {
    setSkillBundle(null);
    void clearPersistedSkillBundle();
    showToast('File skill dihapus.');
  }, [showToast]);

  const handleFetchTrendingIdeas = useCallback(async () => {
    setIsFetchingIdeas(true);
    setTrendingError(null);
    try {
      const response = await fetch('/api/trending-ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: geminiModel,
          excludeIdeas: seenTrendingRef.current,
          durationSeconds: trendingPrefs.durationSeconds === 'auto' ? undefined : trendingPrefs.durationSeconds,
          ratio: trendingPrefs.ratio === 'auto' ? undefined : trendingPrefs.ratio,
          series: trendingPrefs.series === 'AUTO' ? undefined : trendingPrefs.series,
        }),
      });
      const rawBody = await response.text();
      let data: Record<string, unknown> | null = null;
      try {
        data = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : null;
      } catch {
        data = null;
      }
      if (!response.ok) {
        const errMsg =
          (data && typeof data.error === 'string' && data.error) ||
          `Gagal mengambil ide viral (HTTP ${response.status}).`;
        throw new Error(errMsg);
      }
      const list =
        data && Array.isArray(data.suggestions) ? (data.suggestions as TrendingIdeaSuggestion[]) : [];
      if (list.length === 0) {
        throw new Error('Gemini belum mengembalikan ide viral. Coba klik lagi.');
      }
      seenTrendingRef.current = [...seenTrendingRef.current, ...list.map((s) => s.idea)].slice(-18);
      setTrendingIdeas(list);
      showToast('3 rekomendasi topik viral terbaru dari Gemini siap dipilih!');
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Gagal menghubungi Gemini AI.';
      setTrendingError(reason);
      showToast(reason);
    } finally {
      setIsFetchingIdeas(false);
    }
  }, [geminiModel, showToast, trendingPrefs]);

  const handleSelectTrendingIdea = useCallback(
    (item: TrendingIdeaSuggestion) => {
      setFormValues({
        idea: item.idea,
        series: item.series,
        hookType: item.hookType,
        ratio: item.ratio,
        pacing: item.pacing,
        durationSeconds: item.durationSeconds,
        notes: item.notes,
      });
      setTrendingIdeas([]);
      setTrendingError(null);
      showToast(`Topik & setting (${item.durationSeconds} dtk • ${item.series}) otomatis terisi!`);
    },
    [showToast]
  );

  return (
    <div className="min-h-screen flex flex-col">
      <StudioHeader engineMode={engineMode} onOpenSettings={() => setSettingsOpen(true)} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md sm:px-gutter-lg py-gutter-md lg:py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section className="lg:col-span-5 flex flex-col gap-gutter-md">
          <IdeaFormCard
            values={formValues}
            includeVoTags={includeVoTags}
            isGenerating={isGenerating}
            isFetchingIdeas={isFetchingIdeas}
            trendingIdeas={trendingIdeas}
            trendingError={trendingError}
            trendingPrefs={trendingPrefs}
            engineMode={engineMode}
            serverHasKey={serverHasKey}
            onChange={(patch) => setFormValues((prev) => ({ ...prev, ...patch }))}
            onToggleVoTags={setIncludeVoTags}
            onTrendingPrefsChange={(patch) => setTrendingPrefs((prev) => ({ ...prev, ...patch }))}
            onFetchTrendingIdeas={() => void handleFetchTrendingIdeas()}
            onSelectTrendingIdea={handleSelectTrendingIdea}
            onDismissTrendingIdeas={() => {
              setTrendingIdeas([]);
              setTrendingError(null);
            }}
            onSubmit={handleSubmit}
          />
          {project && (
            <>
              <SkillZipCard
                skillBundle={skillBundle}
                onSkillLoaded={handleSkillLoaded}
                onClearSkill={handleClearSkill}
                onCopySkill={(skillText) => copyText(skillText, 'Isi file skill disalin ke clipboard!')}
                onError={showToast}
              />
              <GuardrailAndHistory history={history} onSelectHistory={handleSelectHistory} />
            </>
          )}
        </section>

        <section ref={outputSectionRef} className="lg:col-span-7 flex flex-col gap-gutter-md scroll-mt-20">
          {generationError && (
            <div
              role="alert"
              className="rounded-lg bg-error-container text-on-error-container border-2 border-error p-gutter-md flex flex-col gap-gutter-sm"
            >
              <div className="flex items-start gap-gutter-sm">
                <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5" aria-hidden="true">
                  error
                </span>
                <div className="flex flex-col gap-gutter-xs flex-1">
                  <h3 className="font-title text-title-md">Gagal Menghasilkan Naskah Gemini AI</h3>
                  <p className="font-body text-body-md">{generationError}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-gutter-sm pl-7">
                <button
                  type="button"
                  onClick={() => {
                    checkHealth();
                    void runGeneration(formValues);
                  }}
                  className="px-3 py-1.5 rounded-DEFAULT bg-primary text-on-primary border border-outline hover:opacity-90 transition-opacity font-label text-label-sm cursor-pointer"
                >
                  Coba Lagi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGenerationError(null);
                    handleSaveSettings('instant', geminiModel);
                  }}
                  className="px-3 py-1.5 rounded-DEFAULT bg-surface-container-low text-on-surface border border-outline/40 hover:bg-surface-container transition-colors font-label text-label-sm cursor-pointer"
                >
                  Pakai Mode Instan (Template Lokal)
                </button>
              </div>
            </div>
          )}

          {project ? (
            <>
              <div className="rounded-md border-2 border-outline bg-surface-container-low p-1.5 flex flex-wrap gap-gutter-xs shadow-[3px_3px_0px_#1E1F24]">
                <button
                  type="button"
                  onClick={() => setWorkflowStage('vo_prep')}
                  className={`flex-1 min-w-[200px] inline-flex items-center justify-center gap-gutter-xs px-3 py-2 rounded-DEFAULT transition-colors cursor-pointer ${
                    workflowStage === 'vo_prep'
                      ? 'bg-primary text-on-primary'
                      : 'bg-transparent text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                      voAudio
                        ? 'bg-success text-on-success'
                        : workflowStage === 'vo_prep'
                          ? 'bg-accent text-on-accent'
                          : 'bg-surface-container-high text-on-surface'
                    }`}
                  >
                    {voAudio ? '✓' : '1'}
                  </span>
                  <span className="font-label text-label-lg">1. Buat &amp; Upload VO (AI Studio TTS)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWorkflowStage('full_prompt')}
                  className={`flex-1 min-w-[200px] inline-flex items-center justify-center gap-gutter-xs px-3 py-2 rounded-DEFAULT transition-colors cursor-pointer ${
                    workflowStage === 'full_prompt'
                      ? 'bg-primary text-on-primary'
                      : 'bg-transparent text-on-surface hover:bg-surface-container'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                      workflowStage === 'full_prompt'
                        ? 'bg-accent text-on-accent'
                        : 'bg-surface-container-high text-on-surface'
                    }`}
                  >
                    2
                  </span>
                  <span className="font-label text-label-lg">2. Prompt Lengkap &amp; Buka Claude</span>
                </button>
              </div>

              {workflowStage === 'vo_prep' ? (
                <VoPrepStageCard
                  project={project}
                  includeVoTags={includeVoTags}
                  voAudio={voAudio}
                  onSceneVoChange={handleSceneVoChange}
                  onVoAudioLoaded={handleVoAudioLoaded}
                  onClearVoAudio={handleClearVoAudio}
                  onCopy={copyText}
                  onCopyVoAndOpenTts={handleCopyVoAndOpenTts}
                  onProceedToFullPrompt={() => {
                    setWorkflowStage('full_prompt');
                    setActiveTab('claude');
                  }}
                  onError={showToast}
                />
              ) : (
                <>
                  <OutputHeaderCard
                    project={project}
                    includeVoTags={includeVoTags}
                    skillBundle={skillBundle}
                    voAudio={voAudio}
                    onDownloadTxt={handleDownloadTxt}
                    onCopyAndOpenClaude={handleCopyAndOpenClaude}
                    onCopyVoAndOpenTts={handleCopyVoAndOpenTts}
                  />
                  <OutputTabs
                    project={project}
                    activeTab={activeTab}
                    includeVoTags={includeVoTags}
                    skillBundle={skillBundle}
                    voAudio={voAudio}
                    onTabChange={setActiveTab}
                    onSceneVoChange={handleSceneVoChange}
                    onCopy={copyText}
                    onCopyAndOpenClaude={handleCopyAndOpenClaude}
                    onCopyVoAndOpenTts={handleCopyVoAndOpenTts}
                    onBackToVoPrep={() => setWorkflowStage('vo_prep')}
                  />
                </>
              )}
            </>
          ) : (
            <div className="flex flex-col gap-gutter-md">
              <article className="rounded-lg bg-surface-container-low text-on-surface border-2 border-outline shadow-[4px_4px_0px_#1E1F24] p-gutter-lg min-h-[250px] flex flex-col items-center justify-center text-center gap-gutter-md">
                <div className="w-14 h-14 rounded-md bg-accent border-2 border-outline shadow-[3px_3px_0px_#1E1F24] flex items-center justify-center">
                  <span className="material-symbols-outlined text-[28px] text-on-accent" aria-hidden="true">
                    edit_note
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs max-w-md">
                  <h2 className="font-headline text-headline-lg text-on-surface">
                    Siap Buat Naskah &amp; Referensi Video
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant text-pretty">
                    Isi topik Anda pada kolom di sebelah kiri untuk menyusun naskah hook, bridge{' '}
                    <strong className="text-on-surface">“Jadi gini...”</strong>, storyboard motion, dan file{' '}
                    <span className="font-mono text-mono-sm">referensi video.txt</span>.
                  </p>
                </div>
              </article>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
                <SkillZipCard
                  skillBundle={skillBundle}
                  onSkillLoaded={handleSkillLoaded}
                  onClearSkill={handleClearSkill}
                  onCopySkill={(skillText) => copyText(skillText, 'Isi file skill disalin ke clipboard!')}
                  onError={showToast}
                />
                <GuardrailAndHistory history={history} onSelectHistory={handleSelectHistory} />
              </div>
            </div>
          )}
        </section>
      </main>

      <EngineSettingsModal
        open={settingsOpen}
        engineMode={engineMode}
        geminiModel={geminiModel}
        serverHasKey={serverHasKey}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
      />

      <Toast message={toastMsg} />
    </div>
  );
}
