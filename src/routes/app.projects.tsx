import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/rankora/workspace";

export const Route = createFileRoute("/app/projects")({
  head: () => ({ meta: [
    { title: "My SEO Projects — Rankora AI" },
    { name: "description", content: "Create and manage your saved SEO content projects and article drafts." },
    { property: "og:title", content: "My SEO Projects — Rankora AI" },
    { property: "og:description", content: "Organize your saved SEO projects and article drafts." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <WorkspacePage page="projects" />,
});