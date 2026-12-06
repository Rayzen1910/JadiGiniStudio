export type SeriesOption = 'AUTO' | 'WHAT IF?' | 'KENAPA?' | 'CARA KERJA' | 'AWAL MULA';
export type SeriesType = 'WHAT IF?' | 'KENAPA?' | 'CARA KERJA' | 'AWAL MULA';
export type HookType = 'pertanyaan' | 'pernyataan';
export type AspectRatio = '9:16' | '16:9';
export type PacingType = 'shorts' | 'kilat' | 'deep';
export type EngineMode = 'instant' | 'gemini';
export type GeminiModel = 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite';
export type StudioTab = 'script' | 'storyboard' | 'claude' | 'assets';
export type StudioWorkflowStage = 'vo_prep' | 'full_prompt';

export interface UploadedVoAudio {
  fileName: string;
  fileSizeBytes: number;
  durationSeconds: number;
  mimeType: string;
  objectUrl: string;
}

export interface SceneItem {
  id: number;
  label: string;
  voText: string;
  voTagPrefix: string;
  visual: string;
  animasi: string;
  teksLayar: string;
  sfx: string;
}

export interface StudioProject {
  title: string;
  series: SeriesType | string;
  ratio: AspectRatio;
  hookType: HookType;
  targetDuration: number;
  generatedBy?: 'gemini' | 'instant';
  modelUsed?: string;
  scenes: SceneItem[];
  assetsVisual: string[];
  assetsSfx: string[];
  accuracyNote: string;
}

export interface IdeaFormValues {
  idea: string;
  series: SeriesOption;
  hookType: HookType;
  ratio: AspectRatio;
  pacing: PacingType;
  durationSeconds: number;
  notes: string;
}

export interface PresetItem {
  key: 'whatif' | 'kenapa' | 'carakerja' | 'awalmula';
  chipLabel: string;
  idea: string;
  series: SeriesOption;
  hookType: HookType;
  notes: string;
}

export interface PaletteColor {
  name: string;
  hex: string;
  darkText: boolean;
}

export interface SkillFileEntry {
  path: string;
  content: string;
}

export interface UploadedSkillBundle {
  fileName: string;
  uploadedAt: string;
  files: SkillFileEntry[];
  totalChars: number;
}

export interface TrendingYoutubeExample {
  title: string;
  channel: string;
  url: string;
  isDirectVideo?: boolean;
}

export interface TrendingIdeaSuggestion {
  idea: string;
  whyViral: string;
  viralRate: number;
  youtubeExamples: TrendingYoutubeExample[];
  series: SeriesType;
  hookType: HookType;
  ratio: AspectRatio;
  pacing: PacingType;
  durationSeconds: number;
  notes: string;
}

export interface TrendingSearchPrefs {
  durationSeconds: number | 'auto';
  ratio: AspectRatio | 'auto';
  series: SeriesOption;
}

