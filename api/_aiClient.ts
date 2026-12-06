export type AiProvider = 'gemini' | 'apinex';

export interface ResolvedAiCredentials {
  provider: AiProvider;
  apiKey: string;
}

interface CachedApinexModel {
  baseUrl: string;
  model: string;
  expiresAt: number;
}

let cachedApinexModel: CachedApinexModel | null = null;

export function resolveAiCredentials(): ResolvedAiCredentials | null {
  const apinexKey = process.env.APINEX_API_KEY?.trim() || '';
  if (apinexKey) {
    return { provider: 'apinex', apiKey: apinexKey };
  }

  const geminiKey = process.env.GEMINI_API_KEY?.trim() || '';
  if (!geminiKey) {
    return null;
  }

  if (/^sk-(apx-)?/i.test(geminiKey)) {
    return { provider: 'apinex', apiKey: geminiKey };
  }

  return { provider: 'gemini', apiKey: geminiKey };
}

export function getApinexBaseUrl(): string {
  return (process.env.APINEX_BASE_URL?.trim() || 'https://api.apinex.bond/v1').replace(/\/+$/, '');
}

function isNonChatModelId(id: string): boolean {
  return /embed|tts|transcribe|whisper|image|nano-banana|omni|lyria|genie|audio|vision-only|moderation/i.test(id);
}

function pickBestApinexModel(ids: string[], preferredGeminiModel?: string): string | null {
  const chatIds = ids.filter((id) => Boolean(id) && !isNonChatModelId(id));
  if (chatIds.length === 0) return null;

  if (preferredGeminiModel) {
    const exact = chatIds.find((id) => id === preferredGeminiModel || id.endsWith(`/${preferredGeminiModel}`));
    if (exact) return exact;
  }

  const freeGemini = chatIds.find((id) => /free\/.*gemini/i.test(id));
  if (freeGemini) return freeGemini;

  const anyGemini = chatIds.find((id) => /gemini/i.test(id));
  if (anyGemini) return anyGemini;

  const anyFree = chatIds.find((id) => /free\//i.test(id));
  if (anyFree) return anyFree;

  const majorChat = chatIds.find((id) => /(gpt|claude|deepseek|qwen)/i.test(id));
  return majorChat || chatIds[0];
}

export async function resolveApinexModel(
  apiKey: string,
  baseUrl: string,
  preferredGeminiModel?: string
): Promise<string> {
  const explicitModel = process.env.APINEX_MODEL?.trim();
  if (explicitModel) return explicitModel;

  const now = Date.now();
  if (cachedApinexModel && cachedApinexModel.baseUrl === baseUrl && cachedApinexModel.expiresAt > now) {
    return cachedApinexModel.model;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(`${baseUrl}/models`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (res.ok) {
      const payload = (await res.json()) as { data?: Array<{ id?: string }> } | Array<{ id?: string }>;
      const list = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : [];
      const ids = list
        .map((item) => (typeof item?.id === 'string' ? item.id.trim() : ''))
        .filter(Boolean);
      const picked = pickBestApinexModel(ids, preferredGeminiModel);
      if (picked) {
        cachedApinexModel = { baseUrl, model: picked, expiresAt: now + 5 * 60 * 1000 };
        return picked;
      }
    }
  } catch {
    // Fallback to default below if /models lookup is unavailable
  } finally {
    clearTimeout(timeout);
  }

  return preferredGeminiModel || 'free/gemini-3.8-flash';
}

export class ApinexHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function callApinexChat(params: {
  apiKey: string;
  systemInstruction: string;
  prompt: string;
  preferredGeminiModel?: string;
}): Promise<{ text: string; modelUsed: string }> {
  const baseUrl = getApinexBaseUrl();
  const model = await resolveApinexModel(params.apiKey, baseUrl, params.preferredGeminiModel);

  const sendRequest = async (useJsonMode: boolean) => {
    const body: Record<string, unknown> = {
      model,
      messages: [
        { role: 'system', content: params.systemInstruction },
        { role: 'user', content: params.prompt },
      ],
    };
    if (useJsonMode) {
      body.response_format = { type: 'json_object' };
    }

    return fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${params.apiKey}`,
        'x-api-key': params.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  };

  let res = await sendRequest(true);
  if (res.status === 400) {
    const errText = await res.text().catch(() => '');
    if (/response_format|json_object/i.test(errText)) {
      res = await sendRequest(false);
    } else {
      throw new ApinexHttpError(400, errText || 'Permintaan ditolak oleh gateway APInex.');
    }
  }

  if (!res.ok) {
    const errBody = await res.text().catch(() => '');
    let errDetail = errBody;
    try {
      const parsed = JSON.parse(errBody) as { error?: { message?: string } | string; message?: string };
      if (typeof parsed?.error === 'string') errDetail = parsed.error;
      else if (parsed?.error?.message) errDetail = parsed.error.message;
      else if (parsed?.message) errDetail = parsed.message;
    } catch {
      // Keep raw errBody
    }

    if (res.status === 401 || res.status === 403) {
      throw new ApinexHttpError(
        403,
        `API key APInex tidak valid atau belum memiliki akses (${errDetail || res.status}). Periksa APINEX_API_KEY di Environment Variables.`
      );
    }
    if (res.status === 429) {
      throw new ApinexHttpError(
        429,
        `Kuota APInex API terlampaui (429). Coba lagi sebentar atau periksa limit model di APInex.`
      );
    }
    throw new ApinexHttpError(res.status, errDetail || `Gateway APInex mengembalikan HTTP ${res.status}.`);
  }

  const data = (await res.json()) as {
    model?: string;
    choices?: Array<{
      message?: {
        content?: string | Array<{ type?: string; text?: string }>;
      };
    }>;
  };

  const rawContent = data?.choices?.[0]?.message?.content;
  let text = '';
  if (typeof rawContent === 'string') {
    text = rawContent.trim();
  } else if (Array.isArray(rawContent)) {
    text = rawContent
      .map((part) => (typeof part?.text === 'string' ? part.text : ''))
      .join('')
      .trim();
  }

  if (!text) {
    throw new ApinexHttpError(502, 'Respon kosong dari gateway APInex.');
  }

  return {
    text,
    modelUsed: data?.model || model,
  };
}
