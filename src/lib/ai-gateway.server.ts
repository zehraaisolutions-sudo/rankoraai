import { createOpenAI } from "@ai-sdk/openai";
import { streamText } from "ai";

const RUN_ID_HEADER = "X-Lovable-AIG-Run-ID";

function readRunId(request: Request) {
  return request.headers.get(RUN_ID_HEADER)?.trim() || undefined;
}

export function createArticleStream(request: Request, keyword: string, topic: string, intent: string, audience: string, language: string, country: string, tone: string, wordCount: number) {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("AI writing is not configured for this workspace.");

  let runId = readRunId(request);
  const gatewayFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    if (runId && !headers.has(RUN_ID_HEADER)) headers.set(RUN_ID_HEADER, runId);
    const response = await fetch(input, { ...init, headers });
    runId ??= response.headers.get(RUN_ID_HEADER)?.trim() || undefined;
    return response;
  };

  const provider = createOpenAI({
    baseURL: "https://ai.gateway.lovable.dev/v1",
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: gatewayFetch,
  });
  const result = streamText({
    model: provider.responses("openai/gpt-6.1-sol"),
    abortSignal: request.signal,
    maxRetries: 0,
    instructions: "You are Rankora AI, a careful SEO editor. Write helpful, original, reader-first content. Never invent research, search metrics, factual citations, or claims. Return clean Markdown with separate lines for TITLE:, META:, SLUG:, and PRIMARY KEYWORD:, then one H1, a concise introduction, useful H2/H3 sections, an FAQ, and a practical conclusion. Use only facts supplied by the user or clearly general guidance; do not add fake sources or fictional statistics. Avoid keyword stuffing. Match the requested language, search intent, audience, and tone.",
    messages: [{ role: "user", content: `Write a useful SEO article.\nTarget keyword: ${keyword}\nTopic: ${topic}\nSearch intent: ${intent}\nAudience: ${audience}\nLanguage: ${language}\nCountry: ${country}\nTone: ${tone}\nRequested approximate word count: ${wordCount}.` }],
    providerOptions: {
      openai: {
        forceReasoning: true,
        reasoningEffort: "low",
        reasoningSummary: "auto",
        store: false,
        include: ["reasoning.encrypted_content"],
      },
    },
  });
  return { result, getRunId: () => runId };
}

export function errorInfo(error: unknown) {
  const candidate = error && typeof error === "object" ? error as Record<string, unknown> : {};
  const response = candidate["response"] && typeof candidate["response"] === "object" ? candidate["response"] as Record<string, unknown> : {};
  const status = Number(candidate["statusCode"] ?? candidate["status"] ?? response["status"] ?? 0) || 0;
  const message = typeof candidate["message"] === "string" ? candidate["message"] : "Article generation did not complete.";
  const bodyText = typeof candidate["responseBody"] === "string" ? candidate["responseBody"] : "";
  let bodyMessage = "";
  if (bodyText) {
    try {
      const parsed = JSON.parse(bodyText) as { error?: { message?: string }; message?: string };
      bodyMessage = parsed.error?.message ?? parsed.message ?? "";
    } catch { bodyMessage = ""; }
  }
  return { status, safeMessage: (bodyMessage || message).replace(/[\u0000-\u001f]/g, " ").slice(0, 360), code: typeof candidate["code"] === "string" ? candidate["code"] : "" };
}