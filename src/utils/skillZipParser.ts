import JSZip from 'jszip';
import type { SkillFileEntry, UploadedSkillBundle } from '../types/studio';

const TEXT_EXT_RE = /\.(md|mdx|txt|json|ts|tsx|js|jsx|mjs|cjs|mts|css|scss|html|yaml|yml|toml|py|sh|xml|svg|csv|skill|prompt|example)$/i;
const IGNORE_PATH_RE = /(^|\/)(__MACOSX|\.git|node_modules|dist|build|\.DS_Store)(\/|$)/i;
const MAX_FILE_CHARS = 180_000;

function isLikelyTextFile(path: string): boolean {
  if (IGNORE_PATH_RE.test(path)) return false;
  if (TEXT_EXT_RE.test(path)) return true;
  const baseName = path.split('/').pop() || '';
  return /^(SKILL|README|LICENSE|PROMPT|INSTRUCTIONS|CLAUDE)$/i.test(baseName);
}

function sortPriority(path: string): number {
  const lower = path.toLowerCase();
  if (lower === 'skill.md' || lower.endsWith('/skill.md')) return 0;
  if (lower.includes('reference') || lower.includes('guide')) return 1;
  if (lower.endsWith('.md') || lower.endsWith('.txt')) return 2;
  return 3;
}

export async function parseSkillZip(file: File): Promise<UploadedSkillBundle> {
  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);

  const entries: SkillFileEntry[] = [];
  const fileEntries = Object.values(zip.files).filter((entry) => !entry.dir && isLikelyTextFile(entry.name));

  for (const entry of fileEntries) {
    const raw = await entry.async('string');
    const trimmed = raw.replace(/\u0000/g, '').trim();
    if (!trimmed) continue;
    entries.push({
      path: entry.name,
      content: trimmed.length > MAX_FILE_CHARS ? `${trimmed.slice(0, MAX_FILE_CHARS)}\n...[terpotong karena terlalu panjang]` : trimmed,
    });
  }

  if (entries.length === 0) {
    throw new Error('File .zip tidak berisi dokumen skill teks/markdown (seperti SKILL.md atau .txt).');
  }

  entries.sort((a, b) => {
    const pa = sortPriority(a.path);
    const pb = sortPriority(b.path);
    if (pa !== pb) return pa - pb;
    return a.path.localeCompare(b.path);
  });

  const totalChars = entries.reduce((sum, item) => sum + item.content.length, 0);

  return {
    fileName: file.name,
    uploadedAt: new Date().toISOString(),
    files: entries,
    totalChars,
  };
}

export function formatSkillBundleForPrompt(bundle: UploadedSkillBundle): string {
  const fileBlocks = bundle.files
    .map((f) => `### File Skill: ${f.path}\n\`\`\`\n${f.content}\n\`\`\``)
    .join('\n\n');

  return `## Skill Motion Graphic Terlampir (${bundle.fileName})
Ikuti 100% aturan teknis, struktur kode, komponen, dan konvensi dari file skill di bawah ini saat mengeksekusi video:

${fileBlocks}`;
}
