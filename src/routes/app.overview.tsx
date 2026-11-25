import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/rankora/workspace";

export const Route = createFileRoute("/app/overview")({
  head: () => ({ meta: [
    { title: "Rankora AI Overview — Your SEO workspace" },
    { name: "description", content: "Review your Rankora AI projects, saved articles, and content health." },
    { property: "og:title", content: "Rankora AI Overview" },
    { property: "og:description", content: "Review your Rankora AI projects, saved articles, and content health." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <WorkspacePage page="overview" />,
});