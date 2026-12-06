import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { ApinexHttpError, callApinexChat, resolveAiCredentials } from './_aiClient.ts';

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

function clampViralRate(val: unknown, fallbackIdx: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return Math.max(72, 92 - fallbackIdx * 6);
  return Math.max(40, Math.min(99, Math.round(n)));
}

function isDirectYoutubeVideoUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be' && parsed.pathname.length > 1) return true;
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch' && Boolean(parsed.searchParams.get('v'))) return true;
      if (parsed.pathname.startsWith('/shorts/') && parsed.pathname.length > 8) return true;
    }
    return false;
  } catch {
    return false;
  }
}

function buildYoutubeSearchUrl(title: string, channel: string): string {
  const q = `${title} ${channel}`.trim();
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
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

  const creds = resolveAiCredentials();
  if (!creds) {
    res.status(503).json({
      error:
        'API key belum dikonfigurasi pada server (isi GEMINI_API_KEY atau APINEX_API_KEY di Settings > Environment Variables).',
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

  const { model, excludeIdeas, durationSeconds: rawReqDuration, ratio: rawReqRatio, series: rawReqSeries } = body;
  const chosenModel = typeof model === 'string' && ALLOWED_MODELS.has(model) ? model : 'gemini-4-hydrogen';
  const excludedList = Array.isArray(excludeIdeas)
    ? excludeIdeas
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .slice(-15)
    : [];

  const requestedDuration =
    typeof rawReqDuration === 'number' && Number.isFinite(rawReqDuration) ? clampDuration(rawReqDuration) : null;
  const requestedRatio =
    typeof rawReqRatio === 'string' && VALID_RATIOS.has(rawReqRatio) ? rawReqRatio : null;
  const requestedSeries =
    typeof rawReqSeries === 'string' && VALID_SERIES.has(rawReqSeries.toUpperCase())
      ? rawReqSeries.toUpperCase()
      : null;

  const anglePool = [
    'skenario ekstrem WHAT IF dari berita sains, luar angkasa, biologi, atau AI terbaru (gaya: Apa yang terjadi jika...)',
    'pertanyaan KENAPA & misteri alam/sains sehari-hari yang dekat dengan kehidupan atau Indonesia',
    'fakta plot-twist, mitos populer, atau hal yang terdengar mustahil dari sejarah, olahraga, museum, atau teknologi',
    'fenomena ekonomi, uang, hukum, atau teknologi yang sedang ramai di Indonesia dan cocok dibedah ringan',
  ];
  const randomAngle = anglePool[Math.floor(Math.random() * anglePool.length)];
  const todayStr = new Date().toISOString().slice(0, 10);

  const excludeSection =
    excludedList.length > 0
      ? `\nHINDARI topik-topik berikut karena sudah pernah ditampilkan:\n${excludedList.map((i) => `- ${i}`).join('\n')}`
      : '';

  const prefLines: string[] = [];
  if (requestedDuration) {
    prefLines.push(`- Target Durasi WAJIB untuk ke-3 rekomendasi: sekitar ${requestedDuration} detik.`);
  }
  if (requestedRatio) {
    prefLines.push(`- Aspek Rasio WAJIB untuk ke-3 rekomendasi: ${requestedRatio}.`);
  }
  if (requestedSeries) {
    prefLines.push(`- Seri Konten WAJIB untuk ke-3 rekomendasi: ${requestedSeries}.`);
  }

  const formatInstruction =
    prefLines.length > 0
      ? `Buat TEPAT 3 rekomendasi topik video untuk kreator edukasi/edutainment "Jadi Gini" (@JadiGinii12) yang masing-masing BERBEDA temanya sesuai pengaturan user berikut:\n${prefLines.join('\n')}`
      : `Buat TEPAT 3 rekomendasi topik video untuk kreator edukasi/edutainment "Jadi Gini" (@JadiGinii12) yang masing-masing BERBEDA tema dan BERBEDA format durasinya (jangan seragam!):
- Rekomendasi 1: format kilat / cepat (mis. 30 atau 45 detik, 9:16, cocok untuk fakta plot-twist atau mitos cepat).
- Rekomendasi 2: format standar Shorts/Reels (mis. 45 atau 60 detik, 9:16, cocok untuk pertanyaan KENAPA? atau WHAT IF? yang lagi ramai).
- Rekomendasi 3: format penjelasan lebih dalam / cerita viral (mis. 90 atau 120 detik, boleh 9:16 atau 16:9 sesuai gaya video viralnya).`;

  const prompt = `Tanggal hari ini: ${todayStr}.
Gunakan Google Search untuk mencari topik, fenomena, berita unik, atau pembahasan yang SEDANG VIRAL atau ramai dibicarakan di YouTube Shorts, TikTok, Reels, atau internet (Indonesia & global) saat ini, lalu kurasi khusus untuk gaya kanal YouTube "@JadiGinii12" (edukasi animasi cutout 2D santai dengan hook penasaran seperti "Apa yang terjadi jika...", "Kenapa...", "Tau nggak sih...", dan "Ternyata...").

Fokus sudut pandang utama kali ini: ${randomAngle}, sambil tetap memadukan pilar terkuat kanal:
1. Skenario ekstrem (WHAT IF?) di sains, luar angkasa, biologi, AI, atau ekonomi.
2. Fenomena alam & sains dekat sehari-hari (KENAPA?) termasuk konteks lokal Indonesia.
3. Fakta plot-twist / terdengar mustahil (counter-intuitive) dari hal populer.
4. Isu uang, hukum, atau teknologi di Indonesia yang lagi ramai dibahas (hindari gosip selebriti/drama receh yang tidak ada unsur edukasinya).${excludeSection}

${formatInstruction}

Balas HANYA dalam format JSON valid (tanpa teks tambahan di luar JSON) dengan struktur:
{
  "suggestions": [
    {
      "idea": "Judul/topik video spesifik dan menarik dalam bahasa Indonesia",
      "whyViral": "Alasan singkat kenapa topik/sudut ini lagi ramai atau viral sekarang (maks 16 kata)",
      "viralRate": 91,
      "youtubeExamples": [
        {
          "title": "Contoh judul video bertema serupa yang populer di YouTube",
          "channel": "Nama channel YouTube kreator yang membahas tema serupa",
          "url": "URL video YouTube asli jika ditemukan lewat pencarian, atau kosongkan jika tidak yakin"
        }
      ],
      "series": "WHAT IF? | KENAPA? | CARA KERJA | AWAL MULA",
      "hookType": "pertanyaan | pernyataan",
      "ratio": "9:16 | 16:9",
      "pacing": "kilat | shorts | deep",
      "durationSeconds": 45,
      "notes": "2-3 poin fakta kunci atau konteks viral yang wajib masuk ke naskah"
    }
  ]
}
Catatan penting:
- "viralRate" adalah estimasi persentase tingkat viralitas saat ini (angka bulat 60–99, buat bervariasi realistis sesuai tren masing-masing topik).
- "youtubeExamples" berisi 1–2 contoh video YouTube bertema serupa (boleh dari kreator Indonesia seperti Kok Bisa?, Sepulang Sekolah, Ferry Irwandi, Raymond Chin, atau kreator edukasi global seperti Kurzgesagt, Cleo Abram, Veritasium sesuai temanya). Jangan mengarang ID URL watch?v= acak jika tidak menemukannya dari hasil pencarian!`;

  try {
    let rawText = '';
    let usedSearchGrounding = false;
    let resolvedModelUsed = chosenModel;
    const groundingYoutubeUrls: string[] = [];

    if (creds.provider === 'apinex') {
      const apinexRes = await callApinexChat({
        apiKey: creds.apiKey,
        systemInstruction:
          'Kamu adalah periset tren konten YouTube Shorts, TikTok, dan Reels berbahasa Indonesia. Hasilkan ide topik video edukasi/edutainment yang relevan dengan tren viral internet dan media sosial, dengan variasi tema, viralRate, contoh video YouTube serupa, dan durasi berbeda. Selalu balas hanya dengan JSON valid.',
        prompt,
        preferredGeminiModel: chosenModel,
      });
      rawText = apinexRes.text;
      resolvedModelUsed = apinexRes.modelUsed;
    } else {
      const ai = new GoogleGenAI({
        apiKey: creds.apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      let response;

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
                      viralRate: { type: Type.INTEGER },
                      youtubeExamples: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            title: { type: Type.STRING },
                            channel: { type: Type.STRING },
                          },
                          required: ['title', 'channel'],
                        },
                      },
                      series: { type: Type.STRING },
                      hookType: { type: Type.STRING },
                      ratio: { type: Type.STRING },
                      pacing: { type: Type.STRING },
                      durationSeconds: { type: Type.INTEGER },
                      notes: { type: Type.STRING },
                    },
                    required: [
                      'idea',
                      'whyViral',
                      'viralRate',
                      'youtubeExamples',
                      'series',
                      'hookType',
                      'ratio',
                      'pacing',
                      'durationSeconds',
                      'notes',
                    ],
                  },
                },
              },
              required: ['suggestions'],
            },
          },
        });
      }

      rawText = response.text?.trim() || '';
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (Array.isArray(chunks)) {
        for (const ch of chunks) {
          const uri = ch?.web?.uri;
          if (typeof uri === 'string' && isDirectYoutubeVideoUrl(uri)) {
            groundingYoutubeUrls.push(uri);
          }
        }
      }
    }

    if (!rawText) {
      res.status(502).json({ error: 'Respon kosong dari AI saat mencari ide viral.' });
      return;
    }

    const jsonText = extractJsonText(rawText);
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      res.status(502).json({ error: 'Format rekomendasi ide dari AI kurang rapi. Silakan klik cari ulang.' });
      return;
    }

    const rawList = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as { suggestions?: unknown }).suggestions)
        ? (parsed as { suggestions: unknown[] }).suggestions
        : [];

    const suggestions = rawList
      .slice(0, 3)
      .map((item, idx) => {
        const row = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const idea = typeof row.idea === 'string' ? row.idea.trim() : '';
        if (!idea) return null;

        const durationSeconds = requestedDuration ?? clampDuration(row.durationSeconds);
        const viralRate = clampViralRate(row.viralRate, idx);
        const series =
          requestedSeries ??
          (typeof row.series === 'string' && VALID_SERIES.has(row.series.toUpperCase())
            ? row.series.toUpperCase()
            : 'KENAPA?');
        const hookType =
          typeof row.hookType === 'string' && VALID_HOOKS.has(row.hookType.toLowerCase())
            ? row.hookType.toLowerCase()
            : 'pertanyaan';
        const ratio =
          requestedRatio ??
          (typeof row.ratio === 'string' && VALID_RATIOS.has(row.ratio)
            ? row.ratio
            : durationSeconds >= 100
              ? '16:9'
              : '9:16');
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

        const rawExamples = Array.isArray(row.youtubeExamples) ? row.youtubeExamples : [];
        const youtubeExamples = rawExamples
          .slice(0, 2)
          .map((ex) => {
            const exRow = (ex && typeof ex === 'object' ? ex : {}) as Record<string, unknown>;
            const title = typeof exRow.title === 'string' ? exRow.title.trim() : '';
            const channel = typeof exRow.channel === 'string' ? exRow.channel.trim() : '';
            if (!title) return null;
            const rawUrl = typeof exRow.url === 'string' ? exRow.url.trim() : '';
            const verifiedDirect =
              usedSearchGrounding &&
              isDirectYoutubeVideoUrl(rawUrl) &&
              (groundingYoutubeUrls.length === 0 || groundingYoutubeUrls.includes(rawUrl));
            return {
              title,
              channel: channel || 'YouTube Edukasi',
              url: verifiedDirect ? rawUrl : buildYoutubeSearchUrl(title, channel),
              isDirectVideo: verifiedDirect,
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);

        if (youtubeExamples.length === 0) {
          youtubeExamples.push({
            title: idea,
            channel: 'Cari referensi serupa',
            url: buildYoutubeSearchUrl(idea, ''),
            isDirectVideo: false,
          });
        }

        return {
          idea,
          whyViral:
            typeof row.whyViral === 'string' && row.whyViral.trim()
              ? row.whyViral.trim()
              : 'Topik ramai dibahas di video pendek terbaru.',
          viralRate,
          youtubeExamples,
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
      res.status(502).json({ error: 'AI belum mengembalikan daftar topik viral. Coba klik sekali lagi.' });
      return;
    }

    res.status(200).json({ suggestions, modelUsed: resolvedModelUsed, grounded: usedSearchGrounding });
  } catch (err) {
    if (err instanceof ApinexHttpError) {
      res.status(err.status >= 400 && err.status < 600 ? err.status : 500).json({ error: err.message });
      return;
    }
    const rawMessage = err instanceof Error ? err.message : 'Gagal mengambil rekomendasi topik viral dari AI.';
    if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(rawMessage)) {
      res.status(403).json({
        error: 'API key tidak valid atau belum memiliki izin. Periksa kunci Anda di Environment Variables / Secrets.',
      });
      return;
    }
    if (/RESOURCE_EXHAUSTED|429/i.test(rawMessage)) {
      res.status(429).json({
        error: 'Kuota API terlampaui (429). Coba lagi beberapa saat lagi.',
      });
      return;
    }
    res.status(500).json({ error: rawMessage });
  }
}

export default handleTrendingIdeas;
