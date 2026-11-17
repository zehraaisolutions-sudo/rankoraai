import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, Check, CircleCheck, FileText, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/rankora/brand";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rankora AI — Create Content That Ranks Higher" },
      { name: "description", content: "Research keywords, generate SEO articles, and optimize every page with AI-powered insights from Rankora AI." },
      { property: "og:title", content: "Rankora AI — Create Content That Ranks Higher" },
      { property: "og:description", content: "Research keywords, generate SEO articles, and optimize every page with AI-powered insights from Rankora AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="min-h-screen overflow-hidden bg-background text-foreground">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
        <Link to="/" aria-label="Rankora AI home"><BrandMark /></Link>
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          <a className="text-sm text-muted-foreground transition-colors hover:text-foreground" href="#features">Product</a>
          <a className="text-sm text-muted-foreground transition-colors hover:text-foreground" href="#workflow">How it works</a>
          <a className="text-sm text-muted-foreground transition-colors hover:text-foreground" href="#pricing">Pricing</a>
        </nav>
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" className="hidden sm:inline-flex"><Link to="/auth">Sign in</Link></Button>
          <Button asChild className="gap-2"><Link to="/app/overview">Start optimizing <ArrowRight /></Link></Button>
        </div>
      </header>

      <section className="marketing-grid relative border-b px-5 pb-12 pt-12 sm:px-8 sm:pb-16 sm:pt-20 lg:px-10 lg:pt-24">
        <div className="mx-auto max-w-5xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand">
            <Sparkles className="size-3.5" /> Your content, working smarter
          </div>
          <h1 className="mx-auto max-w-4xl text-balance text-4xl font-bold leading-tight sm:text-6xl sm:leading-[1.08]">
            Create Content That <span className="text-brand">Ranks Higher.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            Research keywords, generate SEO articles, and optimize every page with AI-powered insights.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" asChild className="gap-2"><Link to="/app/overview">Start optimizing <ArrowRight /></Link></Button>
            <Button size="lg" variant="outline" asChild><a href="#features">Explore features</a></Button>
          </div>
          <div className="mt-4 text-xs text-muted-foreground">Free to get started · No card required</div>
        </div>

        <div aria-label="Rankora AI workspace preview" className="mx-auto mt-14 max-w-6xl overflow-hidden rounded-md border border-border bg-card text-left shadow-xl shadow-foreground/5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3"><BrandMark compact /><span className="hidden text-xs text-muted-foreground sm:inline">/ Workspace overview</span></div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-2.5 py-1 text-[10px] font-semibold text-teal">PREVIEW · DEMO DATA</span>
          </div>
          <div className="grid min-h-80 lg:grid-cols-[205px_1fr]">
            <aside className="hidden border-r border-border px-4 py-5 lg:block">
              <div className="mb-4 px-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Workspace</div>
              {[[BarChart3, "Overview", true], [Sparkles, "Article writer", false], [Search, "Keyword research", false], [FileText, "Content optimizer", false]] .map(([Icon, label, active], index) => {
                const ItemIcon = Icon as typeof BarChart3;
                return <div key={index} className={`mb-1 flex items-center gap-2.5 rounded px-2.5 py-2 text-xs ${active ? "bg-brand-soft font-semibold text-brand" : "text-muted-foreground"}`}><ItemIcon className="size-3.5" />{label as string}</div>;
              })}
            </aside>
            <div className="min-w-0 p-4 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div><p className="text-xs text-muted-foreground">MONDAY, YOUR NEXT BIG IDEA</p><h2 className="mt-1 text-xl font-bold sm:text-2xl">Let’s make something rank.</h2></div>
                <Button size="sm" asChild className="gap-1.5"><Link to="/app/writer"><Sparkles /> Write an article</Link></Button>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
                {[["Projects", "12", "2 this week", "text-brand"], ["Articles", "28", "Ready to publish", "text-teal"], ["Keywords", "146", "Tracked in 5 projects", "text-positive"], ["Avg. SEO score", "84", "+8 pts", "text-warning"]].map(([label, value, caption, color]) => <div key={label} className="min-w-0 border border-border p-3.5 sm:p-4"><p className="truncate text-xs text-muted-foreground">{label}</p><p className={`mt-3 font-display text-2xl font-bold ${color}`}>{value}</p><p className="mt-1 truncate text-[10px] text-muted-foreground">{caption}</p></div>)}
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-[1.4fr_1fr]">
                <div className="border border-border p-4"><div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Content performance</h3><span className="text-[10px] text-muted-foreground">Last 30 days · sample</span></div><div className="mt-4 flex h-20 items-end gap-1.5 sm:h-24">{[28, 34, 30, 46, 40, 48, 43, 58, 53, 67, 62, 78, 72, 88].map((height, index) => <div key={index} className={`flex-1 rounded-t-sm ${index === 13 ? "bg-teal" : "bg-brand/20"}`} style={{ height: `${height}%` }} />)}</div><div className="mt-3 flex justify-between text-[9px] text-muted-foreground"><span>Week 1</span><span>Week 2</span><span>Week 3</span><span>Week 4</span></div></div>
                <div className="border border-border p-4"><h3 className="text-sm font-semibold">Your next best moves</h3><div className="mt-4 space-y-3">{["Add missing sections to your draft", "Explore questions around your keyword", "Refresh a page that needs a stronger title"].map((action, index) => <div key={action} className="flex items-start gap-2.5 text-xs leading-5 text-muted-foreground"><CircleCheck className="mt-0.5 size-4 shrink-0 text-teal" /><span>{action}</span><span className="ml-auto text-[10px]">{index === 0 ? "High" : "Next"}</span></div>)}</div></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
        <div className="max-w-xl"><p className="text-xs font-bold uppercase tracking-wider text-teal">ONE CONNECTED WORKFLOW</p><h2 className="mt-3 text-3xl font-bold sm:text-4xl">From first search to final draft.</h2><p className="mt-4 text-base leading-7 text-muted-foreground">Bring research, writing, and page-level improvements together in a calm, focused workspace.</p></div>
        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {[[Search, "Find the right keyword", "Explore related searches, questions, and intent. Sample metrics are always identified as demo data."], [Sparkles, "Build a useful first draft", "Set your topic, reader, language, and tone. Shape a real AI-generated outline and editable article."], [BarChart3, "See where a page can improve", "Use transparent content checks to review headings, topic coverage, links, and metadata."], [FileText, "Keep the work moving", "Organize projects, track article status, revisit recommendations, and download reports."]].map(([Icon, heading, body]) => {
            const FeatureIcon = Icon as typeof Search;
            return <article className="border-t border-border pt-5" key={heading as string}><div className="grid size-10 place-items-center rounded-md bg-brand-soft text-brand"><FeatureIcon className="size-[18px]" /></div><h3 className="mt-4 text-lg font-semibold">{heading as string}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{body as string}</p></article>;
          })}
        </div>
      </section>

      <section id="workflow" className="border-y border-border bg-card px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-[0.9fr_1.1fr] md:items-center">
          <div><p className="text-xs font-bold uppercase tracking-wider text-teal">A CLEARER WAY TO CREATE</p><h2 className="mt-3 text-3xl font-bold sm:text-4xl">Research smarter. Write better. Optimize confidently.</h2><p className="mt-4 text-sm leading-6 text-muted-foreground">Start with one real search term. Create an article that speaks to a reader, then use clear recommendations to strengthen what you made.</p><Button className="mt-7 gap-2" asChild><Link to="/app/overview">Open your workspace <ArrowRight /></Link></Button></div>
          <div className="space-y-0">{[["01", "Start with intent", "Choose a topic, audience, location, and the job the searcher is trying to do."], ["02", "Shape a complete article", "Generate a useful structure, then make every section your own in the editor."], ["03", "Review what matters", "Understand your score, why it changed, and the next edits worth making."]].map(([number, title, copy]) => <div key={number} className="flex gap-5 border-b border-border py-5 first:pt-0 last:border-b-0 last:pb-0"><span className="font-display text-sm font-bold text-brand">{number}</span><div><h3 className="font-semibold">{title}</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">{copy}</p></div><Check className="ml-auto size-4 shrink-0 text-teal" /></div>)}</div>
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-7xl px-5 py-16 text-center sm:px-8 sm:py-20 lg:px-10">
        <p className="text-xs font-bold uppercase tracking-wider text-teal">SIMPLE, HONEST ACCESS</p><h2 className="mt-3 text-3xl font-bold">Plans with clear limits.</h2><p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground">Workspace pricing and usage limits are not configured yet. Start using Rankora AI without a card while we keep those numbers honest.</p>
        <div className="mx-auto mt-7 flex max-w-lg items-center justify-center gap-2 text-left text-xs text-muted-foreground"><Check className="size-4 shrink-0 text-teal" /> Account creation and saved SEO projects are ready to use.</div>
      </section>

      <section className="border-t border-border bg-brand-soft px-5 py-12 text-center sm:px-8 sm:py-14"><h2 className="text-2xl font-bold">Your next great article starts with one keyword.</h2><Button asChild size="lg" className="mt-5 gap-2"><Link to="/app/overview">Start optimizing <ArrowRight /></Link></Button></section>
      <footer className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10"><Link to="/" aria-label="Rankora AI home"><BrandMark /></Link><p>Research smarter. Write better. Optimize confidently.</p><Link className="hover:text-foreground" to="/auth">Create your workspace</Link></footer>
    </main>
  );
}
