import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/rankora/workspace";

export const Route = createFileRoute("/app/writer")({
  head: () => ({ meta: [
    { title: "AI Article Writer — Rankora AI" },
    { name: "description", content: "Create and edit useful AI-powered SEO articles with Rankora AI." },
    { property: "og:title", content: "AI Article Writer — Rankora AI" },
    { property: "og:description", content: "Create and edit useful SEO articles in Rankora AI." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <WorkspacePage page="writer" />,
});