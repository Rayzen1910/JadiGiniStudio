import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

interface ApiRequest {
  method?: string;
  body?: unknown;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => unknown;
}

const ALLOWED_MODELS = new Set(['gemini-4-hydrogen', 'gemini-3.1-flash-lite']);
const VALID_SERIES = new Set(['WHAT IF?', 'KENAPA?', 'CARA KERJA', 'AWAL MULA']);
const VALID_HOOKS = new Set(['pertanyaan', 'pernyataan']);
const VALID_RATIOS = new Set(['9:16', '16:9']);
const VALID_PACINGS = new Set(['shorts', 'kilat', 'deep']);

function clampDuration(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 45;
  return Math.max(15, Math.min(300, Math.round(n / 5) * 5));
}

function extractJsonText(raw: string): string {
  const stripped = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (stripped.startsWith('{') || stripped.startsWith('[')) {
    return stripped;
  }

  const objStart = stripped.indexOf('{');
  const objEnd = stripped.lastIndexOf('}');
  if (objStart !== -1 && objEnd > objStart) {
    return stripped.slice(objStart, objEnd + 1);
  }

  const arrStart = stripped.indexOf('[');
  const arrEnd = stripped.lastIndexOf(']');
  if (arrStart !== -1 && arrEnd > arrStart) {
    return stripped.slice(arrStart, arrEnd + 1);
  }

  return stripped;
}

export async function handleTrendingIdeas(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Gunakan POST.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    res.status(503).json({
      error:
        'GEMINI_API_KEY belum dikonfigurasi pada server. Tambahkan key di Settings > Secrets / Environment Variables untuk mencari ide viral real-time.',
    });
    return;
  }

  let body: Record<string, unknown> = {};
  if (typeof req.body === 'string') {
    try {
      body = JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      body = {};
    }
  } else if (req.body && typeof req.body === 'object') {
    body = req.body as Record<string, unknown>;
  }

  const { model, excludeIdeas } = body;
  const chosenModel = typeof model === 'string' && ALLOWED_MODELS.has(model) ? model : 'gemini-4-hydrogen';
  const excludedList = Array.isArray(excludeIdeas)
    ? excludeIdeas
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .slice(-15)
    : [];

  const anglePool = [
    'fenomena internet/sosial media yang lagi ramai dibahas di Indonesia',
    'tren teknologi, AI, atau gadget unik yang sedang viral',
    'fakta sains, luar angkasa, atau fenomena alam yang lagi ramai jadi perbincangan',
    'misteri sejarah, ekonomi sehari-hari, atau budaya pop yang baru-baru ini viral',
  ];
  const randomAngle = anglePool[Math.floor(Math.random() * anglePool.length)];
  const todayStr = new Date().toISOString().slice(0, 10);

  const excludeSection =
    excludedList.length > 0
      ? `\nHINDARI topik-topik berikut karena sudah pernah ditampilkan:\n${excludedList.map((i) => `- ${i}`).join('\n')}`
      : '';

  const prompt = `Tanggal hari ini: ${todayStr}.
Gunakan Google Search untuk mencari topik, fenomena, berita unik, atau pembahasan video yang SEDANG VIRAL atau ramai dibicarakan di YouTube Shorts, TikTok, Reels, atau internet (Indonesia & global) saat ini, khususnya di sekitar sudut pandang: ${randomAngle} dan topik viral lintas kategori lainnya.${excludeSection}

Buat TEPAT 3 rekomendasi topik video untuk kreator edukasi/edutainment "Jadi Gini" yang masing-masing BERBEDA tema dan BERBEDA format durasinya (jangan seragam!):
- Rekomendasi 1: format kilat / cepat (mis. 30 atau 45 detik, 9:16, cocok untuk tren viral/mitos cepat).
- Rekomendasi 2: format standar Shorts/Reels (mis. 45 atau 60 detik, 9:16, penjelasan fenomena/cara kerja yang lagi ramai).
- Rekomendasi 3: format penjelasan lebih dalam / cerita viral (mis. 90 atau 120 detik, boleh 16:9 atau 9:16 sesuai gaya video viralnya).

Balas HANYA dalam format JSON valid (tanpa teks tambahan di luar JSON) dengan struktur:
{
  "suggestions": [
    {
      "idea": "Judul/topik video spesifik dan menarik dalam bahasa Indonesia",
      "whyViral": "Alasan singkat kenapa topik/sudut ini lagi ramai atau viral sekarang (maks 16 kata)",
      "series": "WHAT IF? | KENAPA? | CARA KERJA | AWAL MULA",
      "hookType": "pertanyaan | pernyataan",
      "ratio": "9:16 | 16:9",
      "pacing": "kilat | shorts | deep",
      "durationSeconds": 45,
      "notes": "2-3 poin fakta kunci atau konteks viral yang wajib masuk ke naskah"
    }
  ]
}`;

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    let response;
    let usedSearchGrounding = false;

    try {
      response = await ai.models.generateContent({
        model: chosenModel,
        contents: prompt,
        config: {
          systemInstruction:
            'Kamu adalah periset tren konten YouTube Shorts, TikTok, dan Reels berbahasa Indonesia. Selalu gunakan hasil pencarian terbaru agar topik bervariasi sesuai apa yang sedang viral, dan kembalikan hanya JSON valid.',
          tools: [{ googleSearch: {} }],
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });
      usedSearchGrounding = true;
    } catch (groundErr) {
      const groundMsg = groundErr instanceof Error ? groundErr.message : '';
      if (!/RESOURCE_EXHAUSTED|429|FAILED_PRECONDITION|grounding|search/i.test(groundMsg)) {
        throw groundErr;
      }

      response = await ai.models.generateContent({
        model: chosenModel,
        contents: prompt,
        config: {
          systemInstruction:
            'Kamu adalah periset tren konten YouTube Shorts, TikTok, dan Reels berbahasa Indonesia. Hasilkan ide topik video edukasi/edutainment yang relevan dengan tren viral internet dan media sosial, dengan variasi tema dan durasi berbeda.',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              suggestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    idea: { type: Type.STRING },
                    whyViral: { type: Type.STRING },
                    series: { type: Type.STRING },
                    hookType: { type: Type.STRING },
                    ratio: { type: Type.STRING },
                    pacing: { type: Type.STRING },
                    durationSeconds: { type: Type.INTEGER },
                    notes: { type: Type.STRING },
                  },
                  required: ['idea', 'whyViral', 'series', 'hookType', 'ratio', 'pacing', 'durationSeconds', 'notes'],
                },
              },
            },
            required: ['suggestions'],
          },
        },
      });
    }

    const rawText = response.text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Respon kosong dari Gemini saat mencari ide viral.' });
      return;
    }

    const jsonText = extractJsonText(rawText);
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      res.status(502).json({ error: 'Format rekomendasi ide dari Gemini kurang rapi. Silakan klik cari ulang.' });
      return;
    }

    const rawList = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { suggestions?: unknown }).suggestions)
        ? (parsed as { suggestions: unknown[] }).suggestions
        : [];

    const suggestions = rawList
      .slice(0, 3)
      .map((item) => {
        const row = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const idea = typeof row.idea === 'string' ? row.idea.trim() : '';
        if (!idea) return null;

        const durationSeconds = clampDuration(row.durationSeconds);
        const series =
          typeof row.series === 'string' && VALID_SERIES.has(row.series.toUpperCase())
            ? row.series.toUpperCase()
            : 'KENAPA?';
        const hookType =
          typeof row.hookType === 'string' && VALID_HOOKS.has(row.hookType.toLowerCase())
            ? row.hookType.toLowerCase()
            : 'pertanyaan';
        const ratio =
          typeof row.ratio === 'string' && VALID_RATIOS.has(row.ratio)
            ? row.ratio
            : durationSeconds >= 100
              ? '16:9'
              : '9:16';
        let pacing =
          typeof row.pacing === 'string' && VALID_PACINGS.has(row.pacing.toLowerCase())
            ? row.pacing.toLowerCase()
            : durationSeconds <= 35
              ? 'kilat'
              : durationSeconds >= 85
                ? 'deep'
                : 'shorts';

        if (durationSeconds <= 30 && pacing === 'deep') pacing = 'kilat';
        if (durationSeconds >= 90 && pacing === 'kilat') pacing = 'deep';

        return {
          idea,
          whyViral:
            typeof row.whyViral === 'string' && row.whyViral.trim()
              ? row.whyViral.trim()
              : 'Topik ramai dibahas di video pendek terbaru.',
          series,
          hookType,
          ratio,
          pacing,
          durationSeconds,
          notes: typeof row.notes === 'string' ? row.notes.trim() : '',
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (suggestions.length === 0) {
      res.status(502).json({ error: 'Gemini belum mengembalikan daftar topik viral. Coba klik sekali lagi.' });
      return;
    }

    res.status(200).json({ suggestions, modelUsed: chosenModel, grounded: usedSearchGrounding });
  } catch (err) {
    const rawMessage = err instanceof Error ? err.message : 'Gagal mengambil rekomendasi topik viral dari Gemini.';
    if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(rawMessage)) {
      res.status(403).json({
        error: 'GEMINI_API_KEY tidak valid atau belum memiliki izin. Periksa kunci Anda di Settings > Secrets.',
      });
      return;
    }
    if (/RESOURCE_EXHAUSTED|429/i.test(rawMessage)) {
      res.status(429).json({
        error: 'Kuota Gemini API terlampaui (429). Coba lagi beberapa saat lagi.',
      });
      return;
    }
    res.status(500).json({ error: rawMessage });
  }
}

export default handleTrendingIdeas;
