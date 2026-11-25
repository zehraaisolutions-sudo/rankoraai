import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/rankora/auth-pages";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Sign in to Rankora AI" },
    { name: "description", content: "Sign in or create a private Rankora AI SEO content workspace." },
    { property: "og:title", content: "Sign in to Rankora AI" },
    { property: "og:description", content: "Create your private Rankora AI workspace." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: AuthPage,
});