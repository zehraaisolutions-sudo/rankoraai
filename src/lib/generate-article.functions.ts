import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createArticleStream, errorInfo } from "./ai-gateway.server";

const articleInput = z.object({
  keyword: z.string().trim().min(2).max(120),
  topic: z.string().trim().min(5).max(200),
  intent: z.enum(["Informational", "Commercial", "Transactional", "Navigational"]),
  audience: z.string().trim().min(2).max(160),
  language: z.string().trim().min(2).max(60),
  country: z.string().trim().min(2).max(80),
  tone: z.string().trim().min(2).max(60),
  wordCount: z.number().int().min(500).max(4000),
});

export const generateArticle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => articleInput.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: savedState } = await supabaseAdmin.from("ai_gateway_state").select("state, safe_message").eq("id", "workspace").maybeSingle();
    if (savedState && savedState.state !== "active") throw new Error(savedState.safe_message || "AI writing is paused for this workspace.");

    const request = getRequest();
    if (!request) throw new Error("The article request could not be verified.");
    let attempts = 0;
    while (attempts < 3) {
      try {
        const { result, getRunId } = createArticleStream(request, data.keyword, data.topic, data.intent, data.audience, data.language, data.country, data.tone, data.wordCount);
        const text = await result.text;
        const finishReason = await result.finishReason;
        if (!text.trim() && finishReason === "content-filter") throw new Error("The article request was blocked by the provider’s safety checks.");
        if (!text.trim()) throw new Error("The AI service returned no article text. Your original settings are still available.");
        return { text, runId: getRunId() ?? null };
      } catch (error) {
        if (request.signal.aborted || error instanceof DOMException && error.name === "AbortError") throw new Error("Article generation was stopped before it completed.");
        const { status, safeMessage, code } = errorInfo(error);
        if (status === 429 || status >= 500 && status <= 599) {
          attempts += 1;
          if (attempts < 3) {
            const response = error && typeof error === "object" && "response" in error ? (error as { response?: Response }).response : undefined;
            const retryAfter = response instanceof Response ? Number(response.headers.get("Retry-After")) : 0;
            const delay = retryAfter > 0 ? Math.min(retryAfter * 1000, 8000) : Math.min(400 * (2 ** (attempts - 1)) + Math.floor(Math.random() * 200), 8000);
            await new Promise((resolve) => setTimeout(resolve, delay));
            continue;
          }
          throw new Error(safeMessage || "The writing service is temporarily busy. Please try your saved request again shortly.");
        }
        if (status === 402) {
          const message = "AI writing is paused because this workspace has run out of credits. The owner can add credits before starting another request.";
          await supabaseAdmin.from("ai_gateway_state").upsert({ id: "workspace", state: "paused_credits", safe_message: message, updated_at: new Date().toISOString() });
          throw new Error(message);
        }
        if (status === 403) {
          const isIneligible = /model_vendor_not_enabled|model_requires_retention_consent|provider_not_available_in_region|model_ineligible/i.test(`${safeMessage} ${code}`);
          const isWorkspaceBlock = /credit_limit_reached|ai.disabled|workspace AI limit|admin credit limit/i.test(`${safeMessage} ${code}`);
          const state = isIneligible ? "model_ineligible" : isWorkspaceBlock ? "paused_admin" : "provider_denied";
          const message = safeMessage || (isWorkspaceBlock ? "AI writing is paused by the workspace settings." : "AI writing access is unavailable for this workspace.");
          await supabaseAdmin.from("ai_gateway_state").upsert({ id: "workspace", state, safe_message: message, updated_at: new Date().toISOString() });
          throw new Error(message);
        }
        if (status === 401) throw new Error("AI writing is not configured correctly yet. Please contact the workspace owner.");
        if (status === 400) throw new Error(safeMessage || "The writing request could not be accepted. Check the article details and try again.");
        if (status === 404) throw new Error(safeMessage || "The selected AI writing service is currently unavailable.");
        throw error instanceof Error ? error : new Error("Article generation did not complete.");
      }
    }
    throw new Error("The writing service is temporarily busy. Please try your saved request again shortly.");
  });

export const getAiGatewayStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.from("ai_gateway_state").select("state, safe_message").eq("id", "workspace").maybeSingle();
    return data ?? { state: "active", safe_message: "" };
  });