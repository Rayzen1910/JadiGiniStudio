import type { UploadedVoAudio } from '../types/studio';

const AUDIO_EXT_RE = /\.(wav|mp3|m4a|ogg|aac|flac|webm|opus)$/i;

export function formatAudioFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

async function readDurationWithHtmlAudio(objectUrl: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const audio = document.createElement('audio');
    audio.preload = 'metadata';

    const cleanup = () => {
      audio.onloadedmetadata = null;
      audio.onerror = null;
      audio.src = '';
    };

    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error('Timeout membaca durasi audio'));
    }, 4000);

    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const dur = audio.duration;
      cleanup();
      if (Number.isFinite(dur) && dur > 0) {
        resolve(dur);
      } else {
        reject(new Error('Durasi audio tidak terbaca dari metadata'));
      }
    };

    audio.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      reject(new Error('Format audio tidak didukung browser'));
    };

    audio.src = objectUrl;
  });
}

async function readDurationWithWebAudio(file: File): Promise<number> {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('AudioContext tidak tersedia');
  }
  const ctx = new AudioCtx();
  try {
    const buffer = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(buffer);
    return decoded.duration;
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

export async function parseVoAudioFile(file: File): Promise<UploadedVoAudio> {
  const isAudioMime = file.type.startsWith('audio/');
  const hasAudioExt = AUDIO_EXT_RE.test(file.name);
  if (!isAudioMime && !hasAudioExt) {
    throw new Error('Mohon unggah file audio VO (.wav, .mp3, .m4a, .ogg, atau .webm).');
  }

  const objectUrl = URL.createObjectURL(file);
  let durationSeconds = 0;

  try {
    durationSeconds = await readDurationWithHtmlAudio(objectUrl);
  } catch {
    try {
      durationSeconds = await readDurationWithWebAudio(file);
    } catch {
      durationSeconds = 0;
    }
  }

  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    durationSeconds: Number.isFinite(durationSeconds) && durationSeconds > 0 ? Number(durationSeconds.toFixed(1)) : 0,
    mimeType: file.type || 'audio/wav',
    objectUrl,
  };
}
