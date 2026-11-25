import { createFileRoute } from "@tanstack/react-router";
import { ForgotPasswordPage } from "@/components/rankora/auth-pages";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [
    { title: "Reset your password — Rankora AI" },
    { name: "description", content: "Request a secure email link to reset your Rankora AI account password." },
    { property: "og:title", content: "Reset your password — Rankora AI" },
    { property: "og:description", content: "Recover access to your Rankora AI account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ForgotPasswordPage,
});