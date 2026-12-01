import {
  GatewayError,
  streamResponse,
  type GatewayErrorCode,
} from "@lovable.dev/ai-gateway";

export type ArticleBrief = {
  keyword: string;
  topic: string;
  intent: string;
  audience: string;
  language: string;
  country: string;
  tone: string;
  wordCount: number;
};

export type ArticleGeneration = {
  text: string;
  runId: string | null;
  error: string | null;
  errorCode: GatewayErrorCode | "provider_refusal" | "empty_response" | "incomplete" | "operation_failed" | null;
  persistentState: "paused_credits" | "provider_denied" | "model_ineligible" | null;
};

function safeText(value: string) {
  return value.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, 360);
}

function persistentDenialState(error: GatewayError): ArticleGeneration["persistentState"] {
  if (error.code === "payment_required") return "paused_credits";
  if (error.code !== "permission_denied") return null;

  const reason = `${error.remote?.code ?? ""} ${error.remote?.requires ?? ""} ${error.message}`.toLowerCase();
  if (/model|vendor|retention|region/.test(reason)) return "model_ineligible";
  return "provider_denied";
}

export async function generateArticleText(brief: ArticleBrief): Promise<ArticleGeneration> {
  let text = "";
  let refusal = "";
  let runId: string | null = null;

  try {
    const stream = await streamResponse({
      model: "openai/gpt-6.1-sol",
      instructions: "You are Rankora AI, a careful SEO editor. Write helpful, original, reader-first content. Never invent search metrics, factual citations, research results, or claims. Return Markdown with one line each for TITLE:, META:, SLUG:, and PRIMARY KEYWORD:, then one H1, a concise introduction, substantial useful H2/H3 sections, an FAQ, and a practical conclusion. Use only facts supplied by the user or clearly general guidance. Avoid keyword stuffing. Match the requested language, intent, audience, tone, country, and approximate word count.",
      input: [{
        role: "user",
        content: `Write an original SEO article.\nTarget keyword: ${brief.keyword}\nTopic: ${brief.topic}\nSearch intent: ${brief.intent}\nAudience: ${brief.audience}\nLanguage: ${brief.language}\nCountry: ${brief.country}\nTone: ${brief.tone}\nRequested approximate word count: ${brief.wordCount}.`,
      }],
      reasoning: { effort: "low", summary: "auto" },
      include: ["reasoning.encrypted_content"],
    });
    runId = stream.runId ?? null;

    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      else if (event.type === "response.output_text.done" && !text) text = event.text;
      else if (event.type === "response.refusal.delta") refusal += event.delta;
      else if (event.type === "response.refusal.done" && !refusal) refusal = event.refusal;
      else if (event.type === "response.incomplete") {
        return { text, runId, error: "The article stopped before it finished. The text received so far is still available to edit.", errorCode: "incomplete", persistentState: null };
      } else if (event.type === "response.failed") {
        const message = event.response.error?.message;
        return { text, runId, error: safeText(message || "The article request did not complete. Review any partial text before trying again."), errorCode: "operation_failed", persistentState: null };
      }
    }

    if (refusal) return { text: "", runId, error: "The AI service declined this request. Adjust the article details and try a different prompt.", errorCode: "provider_refusal", persistentState: null };
    if (!text.trim()) return { text, runId, error: "The AI service returned no article text. Your original settings are still available.", errorCode: "empty_response", persistentState: null };
    return { text, runId, error: null, errorCode: null, persistentState: null };
  } catch (error) {
    if (error instanceof GatewayError) {
      console.warn("Rankora article generation request ended", { code: error.code, outcome: error.outcome, ids: error.ids });
      const errorText = error.recovery?.message || (error.code === "permission_denied"
        ? error.message
        : error.code === "payment_required"
          ? "AI writing is paused because this workspace needs additional credits."
          : error.code === "authentication_error" || error.code === "configuration_error"
            ? "AI writing is not configured correctly for this workspace."
            : error.code === "rate_limited"
              ? "The writing service is busy. Wait a little before trying again."
              : error.code === "request_rejected"
                ? "The writing request was not accepted. Review the article details before trying again."
                : "The article request ended unexpectedly. Check the draft before starting another request.");
      return {
        text,
        runId: error.ids?.runId ?? runId,
        error: safeText(errorText),
        errorCode: error.code,
        persistentState: persistentDenialState(error),
      };
    }

    console.warn("Rankora article generation ended unexpectedly.");
    return {
      text,
      runId,
      error: "The article request could not finish. Any text already received is preserved below.",
      errorCode: "operation_failed",
      persistentState: null,
    };
  }
}