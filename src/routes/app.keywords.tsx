import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/rankora/workspace";

export const Route = createFileRoute("/app/keywords")({
  head: () => ({ meta: [
    { title: "Keyword Research — Rankora AI" },
    { name: "description", content: "Explore, sort, and save keyword ideas in your Rankora AI workspace." },
    { property: "og:title", content: "Keyword Research — Rankora AI" },
    { property: "og:description", content: "Explore and save keyword ideas in your Rankora AI workspace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <WorkspacePage page="keywords" />,
});