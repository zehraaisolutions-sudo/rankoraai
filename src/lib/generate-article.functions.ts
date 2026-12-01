import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { generateArticleText } from "./ai-gateway.server";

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

    const generation = await generateArticleText(data);
    if (generation.persistentState) {
      await supabaseAdmin.from("ai_gateway_state").upsert({
        id: "workspace",
        state: generation.persistentState,
        safe_message: generation.error || "AI writing access is paused for this workspace.",
        updated_at: new Date().toISOString(),
      });
    }

    return {
      text: generation.text,
      runId: generation.runId,
      error: generation.error,
      errorCode: generation.errorCode,
    };
  });

export const getAiGatewayStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin.from("ai_gateway_state").select("state, safe_message").eq("id", "workspace").maybeSingle();
    return data ?? { state: "active", safe_message: "" };
  });