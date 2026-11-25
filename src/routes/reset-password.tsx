import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/components/rankora/auth-pages";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [
    { title: "Choose a new password — Rankora AI" },
    { name: "description", content: "Set a new password to restore access to your Rankora AI account." },
    { property: "og:title", content: "Choose a new password — Rankora AI" },
    { property: "og:description", content: "Securely restore access to your Rankora AI account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ResetPasswordPage,
});