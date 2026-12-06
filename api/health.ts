import { resolveAiCredentials } from './_aiClient.ts';

interface ApiRequest {
  method?: string;
}

interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => unknown;
}

export function handleHealth(_req: ApiRequest, res: ApiResponse) {
  const creds = resolveAiCredentials();
  res.status(200).json({
    ok: true,
    hasGeminiKey: Boolean(creds),
    provider: creds?.provider ?? null,
  });
}

export default handleHealth;
