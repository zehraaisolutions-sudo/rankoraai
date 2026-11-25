import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/rankora/workspace";

export const Route = createFileRoute("/app/settings")({
  head: () => ({ meta: [
    { title: "Account Settings — Rankora AI" },
    { name: "description", content: "Update your Rankora AI profile and review connected service availability." },
    { property: "og:title", content: "Account Settings — Rankora AI" },
    { property: "og:description", content: "Manage your Rankora AI account and preferences." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: () => <WorkspacePage page="settings" />,
});