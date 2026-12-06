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

function sanitizeNoNah(text: string): string {
  if (!text) return '';
  return text
    .replace(/\b[Nn]ah+[\s,.\-!]*[Jj]adi\s+gini\b/g, 'Jadi gini')
    .replace(/^\s*[Nn]ah+[\s,.\-!]+/gm, '')
    .replace(/\b[Nn]ah+\b/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function detectSeries(idea: string, selectedSeries?: string): string {
  if (selectedSeries && selectedSeries !== 'AUTO') return selectedSeries;
  const lower = idea.toLowerCase();
  if (/what if|gimana kalau|seandainya|bagaimana jika|kalau tiba-tiba/.test(lower)) return 'WHAT IF?';
  if (/cara kerja|gimana cara|bagaimana .* bekerja|mekanisme/.test(lower)) return 'CARA KERJA';
  if (/awal mula|asal usul|sejarah|kenapa disebut|pertama kali/.test(lower)) return 'AWAL MULA';
  return 'KENAPA?';
}

function cleanTopicTitle(idea: string): string {
  return idea
    .replace(/^(what if|kenapa|cara kerja|awal mula)\s*[:\-?]?\s*/i, '')
    .replace(/[?!.]+$/, '')
    .trim();
}

function clampDuration(val: unknown): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 45;
  return Math.max(15, Math.min(600, Math.round(n)));
}

function computeBodySceneCount(durationSeconds: number, pacing?: string): number {
  let base = 4;
  if (durationSeconds <= 20) base = 2;
  else if (durationSeconds <= 35) base = 3;
  else if (durationSeconds <= 55) base = 4;
  else if (durationSeconds <= 85) base = 5;
  else if (durationSeconds <= 130) base = 6;
  else base = 7;

  if (pacing === 'kilat') return Math.max(2, base - 1);
  if (pacing === 'deep') return Math.min(8, base + 1);
  return base;
}

export async function handleGenerate(req: ApiRequest, res: ApiResponse) {
  if (req.method && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Gunakan POST.' });
    return;
  }

  const creds = resolveAiCredentials();
  if (!creds) {
    res.status(503).json({
      error:
        'API key belum dikonfigurasi pada Environment Variables server (isi GEMINI_API_KEY atau APINEX_API_KEY di Settings > Environment Variables).',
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

  const { idea, series, hookType, ratio, pacing, durationSeconds, notes, model } = body;
  if (typeof idea !== 'string' || !idea.trim()) {
    res.status(400).json({ error: 'Topik atau ide konten wajib diisi.' });
    return;
  }

  const chosenModel = typeof model === 'string' && ALLOWED_MODELS.has(model) ? model : 'gemini-4-hydrogen';
  const cleanIdea = idea.trim().slice(0, 800);
  const cleanNotes = typeof notes === 'string' ? notes.trim().slice(0, 400) : '';
  const resolvedRatio = ratio === '16:9' ? '16:9' : '9:16';
  const resolvedHookType = hookType === 'pernyataan' ? 'pernyataan' : 'pertanyaan';
  const resolvedDuration = clampDuration(durationSeconds);
  const targetWords = Math.max(30, Math.round((resolvedDuration / 60) * 140));
  const bodySceneCount = computeBodySceneCount(resolvedDuration, typeof pacing === 'string' ? pacing : undefined);

  const targetSeries =
    series === 'AUTO' || !series
      ? 'pilih yang paling cocok dari WHAT IF?, KENAPA?, CARA KERJA, atau AWAL MULA'
      : String(series);

  const hookInstruction =
    resolvedHookType === 'pernyataan'
      ? 'Hook HARUS berupa PERNYATAAN mengejutkan yang langsung membahas topik utama.'
      : 'Hook HARUS berupa PERTANYAAN tajam yang langsung memancing rasa penasaran tentang topik utama.';

  const prompt = `Kamu adalah penulis naskah dan sutradara motion graphic utama kanal YouTube "Jadi Gini" (@jadi-gini-creator).
Buat naskah voiceover (VO) dan storyboard video motion graphic cutout 2D ala @ginibree dan @nahhjadi dari topik berikut:
- Topik Utama: ${cleanIdea}
- Seri Konten: ${targetSeries}
- Rasio Layar: ${resolvedRatio}
- Target Durasi Video: ${resolvedDuration} detik (target total panjang naskah VO sekitar ${targetWords} kata, dengan tempo bicara santai ~140 kata/menit)
- Jumlah Scene: 1 HOOK + 1 BRIDGE + ${Math.max(2, bodySceneCount - 1)} scene ISI + 1 scene CLOSING — AJAK KOMEN (total ${Math.max(4, bodySceneCount + 1)} scene)
- Poin Khusus / Fakta Wajib dari User: ${cleanNotes || 'Tidak ada'}

ATURAN KUALITAS NASKAH (WAJIB DIPATUHI 100%):
1. RELEVANSI & KESINAMBUNGAN KETAT: Setiap kalimat di HOOK dan semua scene ISI HARUS membahas topik "${cleanIdea}" secara spesifik, faktual, dan nyambung dari awal sampai akhir. DILARANG KERAS menulis kalimat generik/klise yang tidak menyebut konteks topik! Jelaskan mekanisme nyata, penyebab ilmiah/logis, contoh konkret, atau fakta sejarah yang benar-benar menjawab topik tersebut.
2. Scene 1 (label "HOOK"): ${hookInstruction}
3. Scene 2 (label "BRIDGE"): voText HANYA boleh berisi persis "Jadi gini..." — DILARANG KERAS memakai kata "nah" atau "nahh" di mana pun dalam seluruh naskah!
4. Scene 3 sampai sebelum penutup (label "ISI 1 — ...", "ISI 2 — ...", dst): Susun alur penjelasan yang mengalir seperti orang ngobrol santai tapi cerdas (bahasa Indonesia sehari-hari, bukan bahasa buku teks kaku), langsung menjawab hook, dan menyisipkan poin wajib dari user bila ada.
5. ATURAN RITME & KEPADATAN SCENE (WAJIB): Setiap scene ISI sebaiknya membawa HANYA 1 gagasan utama (~14–22 kata voText atau ~5–8 detik). JANGAN menumpuk dua konsep berbeda ke satu scene pendek tanpa transisi; jika terpaksa memuat dua langkah berurutan, tuliskan deskripsi visual & animasi secara bertahap ("Fase 1: ... -> Fase 2: ...") agar motion graphic bergerak dinamis setiap 3–5 detik.
6. Scene TERAKHIR (label "CLOSING — AJAK KOMEN"): JANGAN merangkum atau menyambung dengan penjelasan scene sebelumnya (DILARANG memakai kata "tadi", "barusan", "fakta ini", "cerita ini", "skenario di atas"). Langsung tanyakan pengalaman, kebiasaan, atau pendapat penonton tentang INTI TOPIK "${cleanIdea}" secara langsung dan santai, lalu ajak komentar (contoh gaya jika topiknya tentang petir: "Kamu pernah lihat petir? Coba komen di bawah ya!"). Teks layar untuk scene ini: "DI KOMEN! ↓".
7. KONTROL DURASI: Sesuaikan panjang kalimat per scene agar total kata seluruh voText berada di kisaran ${Math.round(targetWords * 0.88)}–${Math.round(targetWords * 1.12)} kata sehingga durasi bacanya pas ~${resolvedDuration} detik.
8. STYLE MOTION GRAPHIC REFERENSI VIDEO & ASET REALISTIS (WAJIB IKUTI POLA VISUAL INI):
   - Kanvas & Bingkai: Latar Warm Cream (#F3DFC1 / #EFE3CE) dengan bingkai garis dalam tipis membulat Dark Charcoal (#1E1F24) di sekeliling frame, plus ornamen sudut mengambang (+, ×, lingkaran cincin Deep Amber #FF8F00, bulatan Golden Yellow #FFC107, kotak miring kecil, dan pola titik halftone di pojok).
   - Banner Judul & Callout: Gunakan spanduk pill/persegi panjang miring tipis (-2deg) atau datar berwarna Golden Yellow (#FFC107), Dark Charcoal (#1E1F24), atau Crisp White (#FFFDF7) bertepi garis gelap dengan teks bold kapital dan kata kunci di-highlight kuning.
   - Ilustrasi Vektor & Kartu Selotip (PENTING): Renderer tidak bisa mengambil foto asli dari internet. Deskripsikan setiap objek sebagai ILUSTRASI VEKTOR CUTOUT 2D / SVG yang siap digambar di dalam kartu Crisp White (#FFFDF7) bertepi hitam dengan 2 selotip kertas kuning (#FFC107) di sudut atas (atau beri catatan opsional "bisa diganti gambar1 jika user mengunggah foto"), atau di dalam jendela vektor datar berbingkai hitam (peta + pin merah + badge tahun, koran berita + karakter bereaksi tanda !, kartu istilah putih).
   - Kebersihan Tag TTS: Tag ekspresi (<gasp>, <pause>, <chuckle>) HANYA boleh ditulis di field voTagPrefix. JANGAN PERNAH memasukkan tag tersebut ke voText, teksLayar, visual, atau animasi.
   - Scene 2 (BRIDGE "Jadi gini..."): Balon bicara putih bertepi hitam berisi maskot bohlam kuning + tanda tanya (?) dengan sinar amber, lalu teks tebal "JADI GINI" diapit wajik oranye dan tanda +.
   - Scene TERAKHIR (CLOSING — AJAK KOMEN): Maskot balon bicara bohlam muncul di atas, lalu banner tag kuning kecil + banner besar bertuliskan "DI KOMEN!" dengan panah menunjuk ke bawah (↓).
9. Balas sesuai skema JSON yang ditentukan.`;

  try {
    let rawText = '';
    let resolvedModelUsed = chosenModel;

    if (creds.provider === 'apinex') {
      const apinexPrompt = `${prompt}

Balas HANYA dalam JSON valid (tanpa markdown atau teks tambahan) dengan struktur persis berikut:
{
  "title": "string",
  "series": "WHAT IF? | KENAPA? | CARA KERJA | AWAL MULA",
  "scenes": [
    {
      "label": "string",
      "voText": "string",
      "voTagPrefix": "<gasp> | <pause> | <chuckle> | ",
      "visual": "string",
      "animasi": "string",
      "teksLayar": "string",
      "sfx": "string"
    }
  ],
  "assetsVisual": ["string"],
  "assetsSfx": ["string"],
  "accuracyNote": "string"
}`;
      const apinexRes = await callApinexChat({
        apiKey: creds.apiKey,
        systemInstruction:
          'Kamu adalah penulis naskah video edukasi singkat berbahasa Indonesia yang sangat akurat, nyambung, santai, dan patuh pada target jumlah kata/durasi serta aturan anti-"nahh". Selalu balas hanya dengan JSON valid.',
        prompt: apinexPrompt,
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

      const response = await ai.models.generateContent({
        model: chosenModel,
        contents: prompt,
        config: {
          systemInstruction:
            'Kamu adalah penulis naskah video edukasi singkat berbahasa Indonesia yang sangat akurat, nyambung, santai, dan patuh pada target jumlah kata/durasi serta aturan anti-"nahh".',
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Judul video singkat yang menarik sesuai topik' },
              series: {
                type: Type.STRING,
                description: 'Salah satu dari: WHAT IF?, KENAPA?, CARA KERJA, AWAL MULA',
              },
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    voText: { type: Type.STRING },
                    voTagPrefix: {
                      type: Type.STRING,
                      description: 'Hanya isi salah satu dari: <gasp>, <pause>, <chuckle>, atau string kosong ""',
                    },
                    visual: { type: Type.STRING },
                    animasi: { type: Type.STRING },
                    teksLayar: { type: Type.STRING },
                    sfx: { type: Type.STRING },
                  },
                  required: ['label', 'voText', 'voTagPrefix', 'visual', 'animasi', 'teksLayar', 'sfx'],
                },
              },
              assetsVisual: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              assetsSfx: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              accuracyNote: { type: Type.STRING },
            },
            required: ['title', 'series', 'scenes', 'assetsVisual', 'assetsSfx', 'accuracyNote'],
          },
        },
      });

      rawText = response.text?.trim() || '';
    }

    if (!rawText) {
      res.status(502).json({ error: 'Respon kosong dari AI server.' });
      return;
    }

    const stripped = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    const objStart = stripped.indexOf('{');
    const objEnd = stripped.lastIndexOf('}');
    const cleanedJson = objStart !== -1 && objEnd > objStart ? stripped.slice(objStart, objEnd + 1) : stripped;

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(cleanedJson) as Record<string, unknown>;
    } catch {
      res.status(502).json({ error: 'Format respons AI tidak valid JSON. Silakan klik Generate sekali lagi.' });
      return;
    }

    if (!Array.isArray(parsed.scenes) || parsed.scenes.length < 3) {
      res.status(502).json({ error: 'Format scene dari Gemini AI tidak lengkap.' });
      return;
    }

    const normalizedScenes = parsed.scenes.map(
      (
        sc: {
          label?: string;
          voText?: string;
          voTagPrefix?: string;
          visual?: string;
          animasi?: string;
          teksLayar?: string;
          sfx?: string;
        },
        idx: number
      ) => {
        let vo = sanitizeNoNah(sc.voText || '');
        if (idx === 1) vo = 'Jadi gini...';
        return {
          id: idx + 1,
          label: sc.label || (idx === 0 ? 'HOOK' : idx === 1 ? 'BRIDGE' : `ISI ${idx - 1}`),
          voText: vo,
          voTagPrefix: sc.voTagPrefix ? `${sc.voTagPrefix.trim()} ` : '',
          visual: sc.visual || 'Cutout objek utama di tengah layar',
          animasi: sc.animasi || 'Pop-in membal',
          teksLayar: sc.teksLayar || 'JADI GINI',
          sfx: sc.sfx || 'pop',
        };
      }
    );

    res.status(200).json({
      title: parsed.title || cleanTopicTitle(cleanIdea),
      series: parsed.series || detectSeries(cleanIdea, typeof series === 'string' ? series : undefined),
      ratio: resolvedRatio,
      hookType: resolvedHookType,
      targetDuration: resolvedDuration,
      generatedBy: 'gemini',
      modelUsed: resolvedModelUsed,
      scenes: normalizedScenes,
      assetsVisual: Array.isArray(parsed.assetsVisual) ? parsed.assetsVisual : [],
      assetsSfx: Array.isArray(parsed.assetsSfx) ? parsed.assetsSfx : [],
      accuracyNote: parsed.accuracyNote || 'Dihasilkan oleh AI Live.',
    });
  } catch (err) {
    if (err instanceof ApinexHttpError) {
      res.status(err.status >= 400 && err.status < 600 ? err.status : 500).json({ error: err.message });
      return;
    }
    const rawMessage = err instanceof Error ? err.message : 'Terjadi kesalahan saat memanggil Gemini AI.';
    if (/API_KEY_INVALID|PERMISSION_DENIED|403|401/i.test(rawMessage)) {
      res.status(403).json({
        error: 'API key tidak valid atau belum memiliki izin. Periksa kunci Anda di panel Environment Variables.',
      });
      return;
    }
    if (/RESOURCE_EXHAUSTED|429/i.test(rawMessage)) {
      res.status(429).json({
        error: 'Kuota API terlampaui (429). Coba lagi beberapa saat atau periksa billing API key.',
      });
      return;
    }
    res.status(500).json({ error: rawMessage });
  }
}

export default handleGenerate;
