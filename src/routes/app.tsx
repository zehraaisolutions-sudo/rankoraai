import { createFileRoute } from "@tanstack/react-router";
import { WorkspaceLayout } from "@/components/rankora/workspace";

export const Route = createFileRoute("/app")({
  head: () => ({ meta: [
    { title: "Rankora AI Workspace — Your SEO content in one place" },
    { name: "description", content: "A private workspace for Rankora AI articles, projects, content checks, and keyword research." },
    { property: "og:title", content: "Rankora AI Workspace" },
    { property: "og:description", content: "Your private space for SEO projects, articles, and content checks." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: WorkspaceLayout,
});