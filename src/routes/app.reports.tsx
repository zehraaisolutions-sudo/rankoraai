import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/rankora/workspace";

export const Route = createFileRoute("/app/reports")({
  head: () => ({ meta: [
    { title: "SEO Content Reports — Rankora AI" },
    { name: "description", content: "Review, print, and export your saved Rankora AI content reports." },
    { property: "og:title", content: "SEO Content Reports — Rankora AI" },
    { property: "og:description", content: "Review your saved SEO checklist reports and recommendations." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <WorkspacePage page="reports" />,
});