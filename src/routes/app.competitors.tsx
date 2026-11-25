import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/rankora/workspace";

export const Route = createFileRoute("/app/competitors")({
  head: () => ({ meta: [
    { title: "Competitor Content Analysis — Rankora AI" },
    { name: "description", content: "Compare article outlines with user-provided page content in Rankora AI." },
    { property: "og:title", content: "Competitor Content Analysis — Rankora AI" },
    { property: "og:description", content: "Review page headings and content gaps without fabricated competitor data." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <WorkspacePage page="competitors" />,
});