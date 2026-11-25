import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/rankora/workspace";

export const Route = createFileRoute("/app/optimizer")({
  head: () => ({ meta: [
    { title: "Content Optimizer — Rankora AI" },
    { name: "description", content: "Check article structure and prioritize improvements with Rankora AI." },
    { property: "og:title", content: "Content Optimizer — Rankora AI" },
    { property: "og:description", content: "Review a page with transparent, actionable content checks." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <WorkspacePage page="optimizer" />,
});