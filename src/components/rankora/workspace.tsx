import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowDown, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUp, BarChart3, BookOpen,
  Check, CheckCheck, ChevronDown, ChevronRight, CircleAlert, CircleCheck, Clock,
  Copy, Ellipsis, FilePlus2, FileText, Filter, FolderKanban, Gauge, Globe2,
  HelpCircle, LayoutDashboard, Lightbulb, LoaderCircle, LogOut, Menu, MoreHorizontal,
  PanelLeftClose, Plus, RefreshCw, Search, Settings2, ShieldCheck, SlidersHorizontal,
  Sparkles, Target, Trash2, TrendingUp, WandSparkles, X, ExternalLink, Send,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { generateArticle } from "@/lib/generate-article.functions";
import { scoreContent, type SeoScore } from "@/lib/seo-scoring";
import { BrandMark } from "./brand";

type WorkspaceUser = { id: string; email?: string; user_metadata?: Record<string, unknown> };
type Page = "overview" | "writer" | "keywords" | "optimizer" | "competitors" | "projects" | "reports" | "settings";
type Project = Tables<"content_projects">;
type Article = Tables<"articles">;
type Report = Tables<"optimization_reports">;

const navItems: { id: Page; label: string; path: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", path: "/app/overview", icon: LayoutDashboard },
  { id: "writer", label: "AI Article Writer", path: "/app/writer", icon: Sparkles },
  { id: "keywords", label: "Keyword Research", path: "/app/keywords", icon: Search },
  { id: "optimizer", label: "Content Optimizer", path: "/app/optimizer", icon: Gauge },
  { id: "competitors", label: "Competitor Analysis", path: "/app/competitors", icon: Target },
  { id: "projects", label: "My Projects", path: "/app/projects", icon: FolderKanban },
  { id: "reports", label: "SEO Reports", path: "/app/reports", icon: FileText },
  { id: "settings", label: "Settings", path: "/app/settings", icon: Settings2 },
];

const demoKeywords = [
  { keyword: "content marketing strategy", intent: "Informational", volume: "2.4K", difficulty: 38, cpc: "$4.12", group: "Content strategy" },
  { keyword: "how to build a content calendar", intent: "Informational", volume: "1.6K", difficulty: 24, cpc: "$2.60", group: "Planning" },
  { keyword: "best seo writing tools", intent: "Commercial", volume: "980", difficulty: 52, cpc: "$6.80", group: "Writing tools" },
  { keyword: "content strategy for small business", intent: "Commercial", volume: "720", difficulty: 31, cpc: "$3.95", group: "Content strategy" },
  { keyword: "how to measure content marketing roi", intent: "Informational", volume: "590", difficulty: 27, cpc: "$5.14", group: "Analytics" },
  { keyword: "seo content optimization checklist", intent: "Informational", volume: "480", difficulty: 19, cpc: "$3.20", group: "SEO writing" },
  { keyword: "hire a content marketing agency", intent: "Transactional", volume: "390", difficulty: 47, cpc: "$9.60", group: "Agencies" },
  { keyword: "content marketing examples", intent: "Informational", volume: "1.1K", difficulty: 35, cpc: "$3.40", group: "Inspiration" },
  { keyword: "content marketing agency pricing", intent: "Commercial", volume: "260", difficulty: 42, cpc: "$7.45", group: "Agencies" },
  { keyword: "what makes a blog post rank", intent: "Informational", volume: "210", difficulty: 16, cpc: "$2.85", group: "SEO writing" },
];

const sectionMeta: Record<Page, { title: string; description: string }> = {
  overview: { title: "Good morning. Let's grow your search traffic.", description: "Your SEO work, all in one place." },
  writer: { title: "AI Article Writer", description: "Create, refine, and save a reader-first SEO article." },
  keywords: { title: "Keyword Research", description: "Explore keyword ideas and save the topics worth pursuing." },
  optimizer: { title: "Content Optimizer", description: "Review a page with explainable, actionable checks." },
  competitors: { title: "Competitor Analysis", description: "Compare the structure of pages using information you provide." },
  projects: { title: "My Projects", description: "Organize and manage your SEO content." },
  reports: { title: "SEO Reports", description: "Review past scores and export your work." },
  settings: { title: "Settings", description: "Your account details and connected services." },
};

function StatusPill({ status }: { status: string }) {
  const variants: Record<string, string> = {
    draft: "bg-secondary text-muted-foreground",
    in_progress: "bg-brand-soft text-brand",
    optimized: "bg-teal-soft text-teal",
    published: "bg-secondary text-foreground",
  };
  return <span className={`inline-flex items-center rounded-sm px-2 py-1 text-[10px] font-semibold ${variants[status] ?? variants.draft}`}>{status.replaceAll("_", " ")}</span>;
}

function Field({ label, children, helper }: { label: string; children: ReactNode; helper?: string }) {
  return <div className="space-y-1.5"><Label className="text-xs font-semibold">{label}</Label>{children}{helper && <p className="text-[11px] leading-5 text-muted-foreground">{helper}</p>}</div>;
}

function EmptyState({ icon: Icon = FileText, title, copy, action }: { icon?: typeof FileText; title: string; copy: string; action?: ReactNode }) {
  return <div className="flex min-h-52 flex-col items-center justify-center border border-dashed border-border p-7 text-center"><span className="grid size-10 place-items-center rounded-md bg-secondary text-muted-foreground"><Icon className="size-5" /></span><h3 className="mt-3 text-sm font-semibold">{title}</h3><p className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">{copy}</p>{action && <div className="mt-4">{action}</div>}</div>;
}

export function WorkspaceLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentPath = useRouterState({ select: (state) => state.location.pathname });
  const [user, setUser] = useState<WorkspaceUser | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [sessionReady, setSessionReady] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [profileReady, setProfileReady] = useState(false);

  useEffect(() => {
    let alive = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!alive) return;
      setUser(data.user);
      setSessionReady(true);
    }).catch(() => { if (alive) setSessionReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!alive) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      setSessionReady(true);
      if (!nextUser) { setProjects([]); setArticles([]); setReports([]); setDisplayName(""); }
    });
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!user) { setProfileReady(true); return; }
    let alive = true;
    setProfileReady(false);
    void (async () => {
      const [{ data: profile }, { data: ownedProjects }, { data: ownedArticles }, { data: ownedReports }] = await Promise.all([
        supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("content_projects").select("*").order("updated_at", { ascending: false }),
        supabase.from("articles").select("*").order("updated_at", { ascending: false }),
        supabase.from("optimization_reports").select("*").order("created_at", { ascending: false }),
      ]);
      if (!alive) return;
      if (profile) {
        setDisplayName(profile.display_name || String(user.user_metadata?.display_name ?? user.user_metadata?.full_name ?? ""));
      } else {
        const initialName = String(user.user_metadata?.display_name ?? user.user_metadata?.full_name ?? "");
        await supabase.from("profiles").upsert({ user_id: user.id, display_name: initialName });
        if (!alive) return;
        setDisplayName(initialName);
      }
      setProjects(ownedProjects ?? []);
      setArticles(ownedArticles ?? []);
      setReports(ownedReports ?? []);
      setProfileReady(true);
    })().catch((error: unknown) => {
      if (!alive) return;
      console.error("Unable to load this account's workspace.", error instanceof Error ? error.message : "");
      toast.error("Your workspace couldn’t be loaded. Please try again.");
      setProfileReady(true);
    });
    return () => { alive = false; };
  }, [user]);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) { toast.error(error.message); return; }
    await navigate({ to: "/auth", replace: true });
  }

  if (!sessionReady) return <div className="grid min-h-screen place-items-center bg-background"><LoaderCircle className="size-6 animate-spin text-brand" aria-label="Loading your workspace" /></div>;

  const activeNav = navItems.find((item) => currentPath === item.path) ?? navItems[0];

  return <div className="min-h-screen bg-background">
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-[228px] flex-col border-r border-border bg-card lg:flex">
      <div className="flex h-[63px] items-center border-b border-border px-5"><Link to="/app/overview" aria-label="Rankora AI workspace"><BrandMark /></Link></div>
      <div className="px-4 pb-2 pt-6 text-[10px] font-semibold uppercase text-muted-foreground">Workspace</div>
      <nav className="space-y-1 px-2" aria-label="Workspace navigation">
        {navItems.map(({ id, label, path, icon: Icon }) => <Link key={id} to={path as never} onClick={() => setMobileNavOpen(false)} className={`flex h-9 items-center gap-3 rounded px-3 text-[13px] font-medium transition-colors ${currentPath === path ? "bg-brand-soft text-brand" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}><Icon className="size-4" />{label}</Link>)}
      </nav>
      <div className="mt-auto border-t border-border p-3">
        <div className="mb-2 rounded bg-teal-soft px-3 py-2.5"><div className="flex items-center gap-2 text-xs font-semibold text-teal"><ShieldCheck className="size-3.5" />Your work stays yours</div><p className="mt-1 text-[10px] leading-4 text-muted-foreground">Saved to your private Rankora workspace.</p></div>
        <div className="flex items-center gap-2.5 rounded px-2 py-2"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand">{(displayName || user?.email || "R").slice(0, 1).toUpperCase()}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{displayName || "My workspace"}</span><span className="block truncate text-[10px] text-muted-foreground">{user?.email}</span></span><button className="grid size-8 shrink-0 place-items-center rounded text-muted-foreground hover:bg-secondary hover:text-foreground" title="Sign out" aria-label="Sign out" onClick={() => void signOut()}><LogOut className="size-4" /></button></div>
      </div>
    </aside>

    <div className="min-w-0 lg:pl-[228px]">
      <header className="sticky top-0 z-10 flex h-[63px] items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur sm:px-6">
        <Button variant="ghost" size="icon" className="shrink-0 lg:hidden" aria-label="Open navigation" onClick={() => setMobileNavOpen((open) => !open)}>{mobileNavOpen ? <X /> : <Menu />}</Button>
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden text-xs text-muted-foreground"><span className="hidden sm:inline">Workspace</span><ChevronRight className="hidden size-3 sm:inline" /><span className="truncate font-medium text-foreground">{activeNav.label}</span></div>
        <div className="flex items-center gap-2"><span className="hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:flex"><span className="size-1.5 rounded-full bg-positive" /> Private workspace</span><Button asChild size="sm" className="h-8 gap-1.5 px-3"><Link to="/app/writer"><Plus className="size-3.5" /><span className="hidden sm:inline">New article</span><span className="sm:hidden">New</span></Link></Button></div>
      </header>
      {mobileNavOpen && <nav className="absolute z-30 grid w-full grid-cols-2 gap-1 border-b border-border bg-card p-3 shadow-md lg:hidden" aria-label="Mobile workspace navigation">{navItems.map(({ id, label, path, icon: Icon }) => <Link key={id} to={path as never} onClick={() => setMobileNavOpen(false)} className={`flex items-center gap-2 rounded px-3 py-2.5 text-xs ${currentPath === path ? "bg-brand-soft font-semibold text-brand" : "text-muted-foreground hover:bg-secondary"}`}><Icon className="size-4 shrink-0" /><span>{label}</span></Link>)}</nav>}

      <main className="mx-auto min-h-[calc(100vh-64px)] max-w-[1440px] px-4 py-7 sm:px-6 sm:py-8 lg:px-8">
        {!user ? <SignInRequired /> : !profileReady ? <div className="grid min-h-72 place-items-center"><LoaderCircle className="size-6 animate-spin text-brand" /></div> : <Outlet context={{ user, displayName, setDisplayName, projects, setProjects, articles, setArticles, reports, setReports }} />}
      </main>
    </div>
  </div>;
}

type WorkspaceData = {
  user: WorkspaceUser;
  displayName: string;
  setDisplayName: (name: string) => void;
  projects: Project[];
  setProjects: (projects: Project[]) => void;
  articles: Article[];
  setArticles: (articles: Article[]) => void;
  reports: Report[];
  setReports: (reports: Report[]) => void;
};

function useWorkspaceData(): WorkspaceData {
  const context = useRouterState({ select: (state) => state.matches.at(-1)?.context as WorkspaceData | undefined });
  // Router context does not pass Outlet child context; the shared data lives in a safe browser singleton hook below.
  return context ?? useWorkspaceStore();
}

let workspaceSnapshot: WorkspaceData | null = null;
function useWorkspaceStore() {
  const [snapshot, setSnapshot] = useState<WorkspaceData>(() => workspaceSnapshot ?? {
    user: { id: "" }, displayName: "", setDisplayName: () => {}, projects: [], setProjects: () => {}, articles: [], setArticles: () => {}, reports: [], setReports: () => {},
  });
  useEffect(() => {
    const timer = window.setInterval(() => { if (workspaceSnapshot) setSnapshot(workspaceSnapshot); }, 200);
    return () => window.clearInterval(timer);
  }, []);
  return snapshot;
}

function SignInRequired() {
  return <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center text-center"><span className="grid size-12 place-items-center rounded-md bg-brand-soft text-brand"><ShieldCheck className="size-6" /></span><h1 className="mt-5 font-display text-2xl font-bold">Sign in to your workspace</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">Your articles and SEO projects are private to your account. Sign in to view or create your work.</p><Button asChild className="mt-5 gap-2"><Link to="/auth">Sign in or create an account <ArrowRight /></Link></Button><p className="mt-3 text-xs text-muted-foreground">New to Rankora? Creating an account is free.</p></div>;
}

function PageHeader({ page, eyebrow, trailing }: { page: Page; eyebrow?: string; trailing?: ReactNode }) {
  const meta = sectionMeta[page];
  return <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div className="min-w-0">{eyebrow && <p className="mb-1.5 text-[10px] font-bold uppercase text-teal">{eyebrow}</p>}<h1 className="font-display text-[23px] font-bold leading-tight sm:text-[26px]">{meta.title}</h1><p className="mt-1.5 text-sm text-muted-foreground">{meta.description}</p></div>{trailing && <div className="shrink-0">{trailing}</div>}</div>;
}

function Metric({ icon: Icon, label, value, note, accent = "brand" }: { icon: typeof BarChart3; label: string; value: string | number; note: string; accent?: string }) {
  return <div className="min-w-0 border border-border bg-card p-4"><div className="flex items-start justify-between gap-2"><p className="truncate text-xs font-medium text-muted-foreground">{label}</p><Icon className={`size-4 shrink-0 text-${accent}`} /></div><p className="mt-5 font-display text-2xl font-bold tabular-nums">{value}</p><p className="mt-1 truncate text-[10px] text-muted-foreground">{note}</p></div>;
}

function Overview({ data, onCreateProject }: { data: WorkspaceData; onCreateProject: () => void }) {
  const average = data.reports.length ? Math.round(data.reports.reduce((sum, item) => sum + item.score, 0) / data.reports.length) : 0;
  const savedKeywords = data.articles.reduce((count, article) => count + (article.target_keyword ? 1 : 0), 0);
  const activities = [...data.articles.slice(0, 3).map((article) => ({ title: article.title || "Untitled article", type: "Article updated", updated: article.updated_at })), ...data.projects.slice(0, 3).map((project) => ({ title: project.name, type: "Project updated", updated: project.updated_at }))].sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 5);
  const showDemo = data.projects.length === 0 && data.articles.length === 0;
  return <>
    <PageHeader page="overview" eyebrow="MONDAY, YOUR NEXT BIG IDEA" trailing={<Button onClick={onCreateProject} variant="outline" className="gap-2"><FilePlus2 className="size-4" />New project</Button>} />
    {showDemo && <div className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-1 border border-teal/20 bg-teal-soft px-3 py-2.5 text-xs"><span className="rounded-sm bg-teal px-1.5 py-0.5 text-[9px] font-bold text-background">START HERE</span><span className="text-muted-foreground">Create a project or article to see your own workspace activity.</span><Link className="ml-auto inline-flex items-center gap-1 font-semibold text-teal" to="/app/writer">Write an article <ArrowRight className="size-3" /></Link></div>}
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4"><Metric icon={FolderKanban} label="Projects" value={data.projects.length} note={data.projects.length ? `${data.projects.length} saved in your workspace` : "No projects yet"} accent="brand" /><Metric icon={FileText} label="Generated articles" value={data.articles.length} note={data.articles.length ? "Saved to your workspace" : "Start with your first draft"} accent="teal" /><Metric icon={Target} label="Tracked keywords" value={savedKeywords} note="From your saved articles" accent="positive" /><Metric icon={TrendingUp} label="Average SEO score" value={data.reports.length ? `${average}%` : "—"} note={data.reports.length ? "Based on your saved reports" : "Analyze content to get started"} accent="warning" /></div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
      <section className="border border-border bg-card p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-sm font-semibold">Your SEO progress</h2><p className="mt-1 text-xs text-muted-foreground">Your article scores over time</p></div><Badge variant="outline" className="gap-1 border-teal/20 bg-teal-soft text-[9px] font-semibold text-teal"><span className="size-1.5 rounded-full bg-teal" />{data.reports.length ? "Your saved reports" : "DEMO PREVIEW"}</Badge></div>
        {data.reports.length ? <div className="mt-7 flex h-48 items-end gap-2 border-b border-border px-1">{data.reports.slice(0, 8).reverse().map((report, index) => <div key={report.id} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><span className="text-[10px] text-muted-foreground">{report.score}</span><div className={`w-full max-w-12 rounded-t-sm ${index === data.reports.length - 1 ? "bg-teal" : "bg-brand/30"}`} style={{ height: `${Math.max(report.score, 5)}%` }} /><span className="text-[9px] text-muted-foreground">{index + 1}</span></div>)}</div> : <><div className="mt-7 flex h-40 items-end gap-1.5 border-b border-border px-1">{[25, 32, 29, 40, 37, 49, 46, 58, 55, 69, 64, 73, 71, 83].map((height, index) => <div key={index} className={`flex-1 rounded-t-sm ${index === 13 ? "bg-teal" : "bg-brand/20"}`} style={{ height: `${height}%` }} />)}</div><div className="mt-2 flex justify-between text-[9px] text-muted-foreground"><span>Week 1</span><span>Week 2</span><span>Week 3</span><span>Week 4</span></div><p className="mt-3 text-[10px] leading-5 text-muted-foreground">Illustrative example only · no search traffic or ranking data is connected.</p></>}
      </section>
      <section className="border border-border bg-card p-4 sm:p-5"><div className="flex items-center justify-between"><div><h2 className="text-sm font-semibold">Your next best moves</h2><p className="mt-1 text-xs text-muted-foreground">A focused place to start</p></div><Lightbulb className="size-4 text-warning" /></div><div className="mt-3 divide-y divide-border">{[[Sparkles, "Create your first article", "Set a topic and search intent.", "/app/writer"], [Search, "Explore related keywords", "Start with a topic you want to rank for.", "/app/keywords"], [Gauge, "Check a page’s structure", "See what your content already does well.", "/app/optimizer"]].map(([Icon, title, summary, path], index) => { const ActionIcon = Icon as typeof Search; return <Link key={title as string} to={path as never} className="group flex items-start gap-3 py-3 first:pt-4"><span className="grid size-8 shrink-0 place-items-center rounded bg-secondary text-muted-foreground group-hover:bg-brand-soft group-hover:text-brand"><ActionIcon className="size-4" /></span><span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{title as string}</span><span className="mt-0.5 block text-[11px] leading-4 text-muted-foreground">{summary as string}</span></span>{index === 0 && <Badge variant="outline" className="text-[9px]">NEXT</Badge>}<ChevronRight className="mt-1 size-3.5 shrink-0 text-muted-foreground" /></Link>; })}</div></section>
    </div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
      <section className="min-w-0 border border-border bg-card"><div className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-5"><div><h2 className="text-sm font-semibold">Recent projects</h2><p className="mt-0.5 text-xs text-muted-foreground">Your latest saved work</p></div><Button asChild variant="ghost" size="sm" className="h-8 gap-1 text-xs"><Link to="/app/projects">View all <ArrowRight /></Link></Button></div>{data.projects.length ? <div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Project</TableHead><TableHead>Focus keyword</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{data.projects.slice(0, 4).map((project) => <TableRow key={project.id}><TableCell className="min-w-[150px] font-medium">{project.name}</TableCell><TableCell>{project.target_keyword || "—"}</TableCell><TableCell><StatusPill status={project.status} /></TableCell></TableRow>)}</TableBody></Table></div> : <div className="px-5 py-8"><p className="text-xs text-muted-foreground">Your projects will appear here once you create one.</p><Button className="mt-4" size="sm" variant="outline" onClick={onCreateProject}>Create a project</Button></div>}</section>
      <section className="border border-border bg-card"><div className="border-b border-border px-4 py-3 sm:px-5"><h2 className="text-sm font-semibold">Recent activity</h2><p className="mt-0.5 text-xs text-muted-foreground">Changes you’ve made in Rankora</p></div>{activities.length ? <div className="divide-y divide-border px-4 sm:px-5">{activities.map((activity) => <div key={`${activity.type}-${activity.title}`} className="flex items-center gap-3 py-3"><span className="grid size-7 shrink-0 place-items-center rounded bg-secondary text-muted-foreground"><Clock className="size-3.5" /></span><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{activity.title}</p><p className="text-[10px] text-muted-foreground">{activity.type}</p></div><time className="shrink-0 text-[9px] text-muted-foreground">{new Date(activity.updated).toLocaleDateString()}</time></div>)}</div> : <div className="px-5 py-8 text-xs text-muted-foreground">Your activity will appear here after you save your first project.</div>}</section>
    </div>
  </>;
}

function useCreateProject(data: WorkspaceData) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [keyword, setKeyword] = useState("");
  const [saving, setSaving] = useState(false);
  async function create() {
    if (!name.trim()) { toast.error("Add a project name first."); return; }
    setSaving(true);
    const { data: project, error } = await supabase.from("content_projects").insert({ user_id: data.user.id, name: name.trim(), target_keyword: keyword.trim() }).select().single();
    setSaving(false);
    if (error) { toast.error(`Couldn’t create project: ${error.message}`); return; }
    data.setProjects([project, ...data.projects]);
    setOpen(false); setName(""); setKeyword("");
    toast.success("Project created.");
  }
  const dialog = <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>Start a new project</DialogTitle><DialogDescription>Keep related articles and research together.</DialogDescription></DialogHeader><div className="space-y-4"><Field label="Project name"><Input autoFocus maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Spring wellness content" /></Field><Field label="Focus keyword" helper="You can add or change this later."><Input maxLength={120} value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="e.g. beginner yoga routines" /></Field></div><DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={() => void create()} disabled={saving} className="gap-2">{saving && <LoaderCircle className="size-4 animate-spin" />}Create project</Button></DialogFooter></DialogContent></Dialog>;
  return { openDialog: () => setOpen(true), dialog };
}

function ProjectManager({ data, onNew }: { data: WorkspaceData; onNew: () => void }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const visible = data.projects.filter((project) => project.name.toLowerCase().includes(search.toLowerCase()) && (status === "all" || project.status === status));
  async function rename(project: Project) {
    const nextName = window.prompt("Rename this project", project.name);
    if (!nextName?.trim() || nextName.trim() === project.name) return;
    const { error } = await supabase.from("content_projects").update({ name: nextName.trim(), updated_at: new Date().toISOString() }).eq("id", project.id);
    if (error) { toast.error(error.message); return; }
    data.setProjects(data.projects.map((item) => item.id === project.id ? { ...item, name: nextName.trim() } : item));
    toast.success("Project renamed.");
  }
  async function duplicate(project: Project) {
    const { data: copy, error } = await supabase.from("content_projects").insert({ user_id: data.user.id, name: `${project.name} copy`, description: project.description, target_keyword: project.target_keyword, status: "draft" }).select().single();
    if (error) { toast.error(error.message); return; }
    data.setProjects([copy, ...data.projects]); toast.success("Project duplicated.");
  }
  async function remove(project: Project) {
    if (!window.confirm(`Delete “${project.name}” and its saved articles? This cannot be undone.`)) return;
    const { error } = await supabase.from("content_projects").delete().eq("id", project.id);
    if (error) { toast.error(error.message); return; }
    data.setProjects(data.projects.filter((item) => item.id !== project.id));
    data.setArticles(data.articles.filter((article) => article.project_id !== project.id));
    toast.success("Project deleted.");
  }
  return <><PageHeader page="projects" trailing={<Button onClick={onNew} className="gap-2"><Plus className="size-4" />New project</Button>} />
    <div className="mb-4 flex flex-col gap-3 sm:flex-row"><div className="relative min-w-0 flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Search projects" className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search projects" /></div><div className="w-full sm:w-48"><Select value={status} onValueChange={setStatus}><SelectTrigger aria-label="Filter projects by status"><Filter className="mr-2 size-4 text-muted-foreground" /><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All statuses</SelectItem>{["draft", "in_progress", "optimized", "published"].map((value) => <SelectItem key={value} value={value}>{value.replaceAll("_", " ")}</SelectItem>)}</SelectContent></Select></div></div>
    {visible.length ? <div className="border border-border bg-card"><Table><TableHeader><TableRow><TableHead>Project</TableHead><TableHead>Focus keyword</TableHead><TableHead>Articles</TableHead><TableHead>Status</TableHead><TableHead><span className="sr-only">Project actions</span></TableHead></TableRow></TableHeader><TableBody>{visible.map((project) => <TableRow key={project.id}><TableCell className="min-w-[160px]"><p className="font-medium">{project.name}</p><p className="mt-1 text-[10px] text-muted-foreground">Updated {new Date(project.updated_at).toLocaleDateString()}</p></TableCell><TableCell>{project.target_keyword || "—"}</TableCell><TableCell>{data.articles.filter((article) => article.project_id === project.id).length}</TableCell><TableCell><StatusPill status={project.status} /></TableCell><TableCell><div className="flex justify-end gap-1"><Button variant="ghost" size="icon" aria-label={`Rename ${project.name}`} title="Rename project" onClick={() => void rename(project)}><Ellipsis /></Button><Button variant="ghost" size="icon" aria-label={`Duplicate ${project.name}`} title="Duplicate project" onClick={() => void duplicate(project)}><Copy /></Button><Button variant="ghost" size="icon" aria-label={`Delete ${project.name}`} title="Delete project" onClick={() => void remove(project)} className="text-destructive"><Trash2 /></Button></div></TableCell></TableRow>)}</TableBody></Table></div> : <EmptyState icon={FolderKanban} title={search || data.projects.length ? "No matching projects" : "Your first project starts here"} copy={search || data.projects.length ? "Try another search or choose a different status." : "Create a project to organize your research and article drafts."} action={!data.projects.length && <Button onClick={onNew} size="sm">Create a project</Button>} />}
    <section className="mt-6 border border-border bg-card"><div className="border-b border-border px-4 py-3"><h2 className="text-sm font-semibold">Saved articles</h2></div>{data.articles.length ? <div className="divide-y divide-border">{data.articles.map((article) => <div key={article.id} className="flex flex-wrap items-center gap-2 px-4 py-3"><FileText className="size-4 shrink-0 text-brand" /><span className="min-w-[130px] flex-1 truncate text-xs font-medium">{article.title || "Untitled draft"}</span><span className="text-xs text-muted-foreground">{article.target_keyword || "No keyword"}</span><StatusPill status={article.status} /><Button asChild size="sm" variant="ghost" className="h-7 text-xs"><Link to="/app/writer">Open</Link></Button></div>)}</div> : <p className="p-4 text-xs text-muted-foreground">Articles you save will appear alongside your projects.</p>}</section>
  </>;
}

function scoreArticle(article: Article) {
  return scoreContent({ title: article.title, metaDescription: article.meta_description, slug: article.url_slug, content: article.content, keyword: article.target_keyword });
}

function downloadText(filename: string, content: string, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url);
}

function ArticleWriter({ data }: { data: WorkspaceData }) {
  const callGenerate = useServerFn(generateArticle);
  const [keyword, setKeyword] = useState("");
  const [topic, setTopic] = useState("");
  const [intent, setIntent] = useState("Informational");
  const [audience, setAudience] = useState("Blog readers");
  const [language, setLanguage] = useState("English");
  const [country, setCountry] = useState("United States");
  const [tone, setTone] = useState("Helpful & clear");
  const [wordCount, setWordCount] = useState(1200);
  const [title, setTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [slug, setSlug] = useState("");
  const [content, setContent] = useState("");
  const [projectId, setProjectId] = useState("");
  const [articleId, setArticleId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!articleId || !dirty) return;
    const timer = window.setTimeout(() => {
      void supabase.from("articles").update({ title, target_keyword: keyword, meta_description: metaDescription, url_slug: slug, content, updated_at: new Date().toISOString() }).eq("id", articleId).then(({ error }) => {
        if (!error) { data.setArticles(data.articles.map((article) => article.id === articleId ? { ...article, title, target_keyword: keyword, meta_description: metaDescription, url_slug: slug, content } : article)); setDirty(false); }
      });
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [articleId, dirty, title, keyword, metaDescription, slug, content, data]);

  async function generate(event: FormEvent) {
    event.preventDefault();
    if (keyword.trim().length < 2 || topic.trim().length < 5) { toast.error("Add a target keyword and a more detailed article topic."); return; }
    setGenerating(true);
    try {
      const response = await callGenerate({ data: { keyword, topic, intent: intent as "Informational" | "Commercial" | "Transactional" | "Navigational", audience, language, country, tone, wordCount } });
      const text = response.text;
      const field = (name: string) => text.match(new RegExp(`^${name}:\\s*(.+)$`, "im"))?.[1]?.trim() ?? "";
      const generatedTitle = field("TITLE").replace(/^['"“”]|['"“”]$/g, "");
      const generatedBody = text.replace(/^(?:TITLE|META|SLUG|PRIMARY KEYWORD):[^\n]*\n?/gim, "").replace(/^#\s+.*\n?/m, "").trim();
      setTitle(generatedTitle || topic.trim());
      setMetaDescription(field("META"));
      setSlug(field("SLUG") || `/${keyword.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}/`);
      setContent(generatedBody);
      setArticleId(null); setDirty(false);
      toast.success("Your article draft is ready to edit.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Article generation failed. Your draft settings are still here.");
    } finally { setGenerating(false); }
  }

  async function saveArticle() {
    if (!content.trim()) { toast.error("Generate or write some article content before saving."); return; }
    setSaving(true);
    let activeProject = projectId;
    if (!activeProject && data.projects[0]) activeProject = data.projects[0].id;
    if (!activeProject) {
      const { data: created, error } = await supabase.from("content_projects").insert({ user_id: data.user.id, name: "My SEO articles", target_keyword: keyword }).select().single();
      if (error) { setSaving(false); toast.error(error.message); return; }
      data.setProjects([created, ...data.projects]); activeProject = created.id;
    }
    setProjectId(activeProject);
    const fields = { project_id: activeProject, user_id: data.user.id, title: title.trim(), target_keyword: keyword.trim(), meta_description: metaDescription.trim(), url_slug: slug.trim(), content, status: "draft" as const, updated_at: new Date().toISOString() };
    const result = articleId
      ? await supabase.from("articles").update(fields).eq("id", articleId).select().single()
      : await supabase.from("articles").insert(fields).select().single();
    setSaving(false);
    if (result.error) { toast.error(`Couldn’t save article: ${result.error.message}`); return; }
    setArticleId(result.data.id); setDirty(false);
    data.setArticles([result.data, ...data.articles.filter((article) => article.id !== result.data.id)]);
    toast.success("Article saved to your project.");
  }

  const fieldChanged = (setter: (value: string) => void) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setter(event.target.value); setDirty(true); };

  return <><PageHeader page="writer" eyebrow="YOUR NEXT RANKING OPPORTUNITY" trailing={<div className="flex flex-wrap gap-2">{content && <Button variant="outline" size="sm" onClick={() => downloadText(`${slug.replace(/[^a-z0-9-]/gi, "-").replace(/^-+|-+$/g, "") || "rankora-article"}.md`, `# ${title}\n\n> ${metaDescription}\n\n${content}\n`)} className="gap-2"><ArrowDownToLine className="size-4" />Export .md</Button>}<Button onClick={() => void saveArticle()} disabled={saving || !content} size="sm" className="gap-2">{saving ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}{articleId ? "Save changes" : "Save article"}</Button></div>} />
    <div className="grid items-start gap-5 xl:grid-cols-[340px_1fr]">
      <form onSubmit={(event) => void generate(event)} className="space-y-4 border border-border bg-card p-4 sm:p-5">
        <div className="flex items-center gap-2"><div className="grid size-8 place-items-center rounded bg-brand-soft text-brand"><Sparkles className="size-4" /></div><div><h2 className="text-sm font-semibold">Article brief</h2><p className="text-[10px] text-muted-foreground">Your writing direction</p></div></div>
        <Field label="Target keyword"><Input required minLength={2} maxLength={120} value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="e.g. beginner yoga routine" /></Field>
        <Field label="Article topic"><Input required minLength={5} maxLength={200} value={topic} onChange={(event) => setTopic(event.target.value)} placeholder="What should this article help with?" /></Field>
        <Field label="Search intent"><Select value={intent} onValueChange={setIntent}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Informational", "Commercial", "Transactional", "Navigational"].map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></Field>
        <Field label="Who will read it?"><Input value={audience} maxLength={160} onChange={(event) => setAudience(event.target.value)} placeholder="e.g. First-time founders" /></Field>
        <div className="grid grid-cols-2 gap-3"><Field label="Language"><Select value={language} onValueChange={setLanguage}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["English", "Spanish", "French", "German", "Portuguese", "Italian"].map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></Field><Field label="Country"><Select value={country} onValueChange={setCountry}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["United States", "United Kingdom", "Canada", "Australia", "India", "Germany", "France"].map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></Field></div>
        <div className="grid grid-cols-2 gap-3"><Field label="Tone"><Select value={tone} onValueChange={setTone}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Helpful & clear", "Expert", "Friendly", "Conversational", "Professional", "Playful"].map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent></Select></Field><Field label="Target length"><Select value={String(wordCount)} onValueChange={(value) => setWordCount(Number(value))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{[500, 800, 1200, 1800, 2500, 4000].map((value) => <SelectItem key={value} value={String(value)}>{value.toLocaleString()} words</SelectItem>)}</SelectContent></Select></Field></div>
        <Button type="submit" disabled={generating} className="w-full gap-2">{generating ? <><LoaderCircle className="size-4 animate-spin" />Writing your draft…</> : <><WandSparkles className="size-4" />Generate article</>}</Button>
        {generating && <p role="status" className="text-center text-[10px] leading-4 text-muted-foreground">Your settings are saved here. Draft generation may take a little while.</p>}
      </form>

      <div className="min-w-0 border border-border bg-card print-paper">
        {content ? <><div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3"><div className="inline-flex items-center gap-2 text-xs font-semibold"><span className="size-1.5 rounded-full bg-positive" />Editable article</div><div className="flex items-center gap-1.5"><Badge variant="outline" className="text-[9px]">{content.trim().split(/\s+/).length.toLocaleString()} words</Badge><Button variant="ghost" size="icon" title="Copy article" aria-label="Copy article" onClick={() => { void navigator.clipboard.writeText(`# ${title}\n\n${content}`).then(() => toast.success("Article copied.")); }}><Copy /></Button><Button variant="ghost" size="icon" title="Regenerate article" aria-label="Generate a new version" disabled={generating} onClick={(event) => void generate(event as unknown as FormEvent)}><RefreshCw /></Button></div></div>
          <div className="space-y-4 p-4 sm:p-6"><Field label="SEO title"><Input value={title} maxLength={160} onChange={fieldChanged(setTitle)} /></Field><Field label="Meta description"><Textarea rows={2} maxLength={320} value={metaDescription} onChange={fieldChanged(setMetaDescription)} /><p className="text-right text-[10px] text-muted-foreground">{metaDescription.length}/160 recommended</p></Field><Field label="URL slug"><Input value={slug} maxLength={200} onChange={fieldChanged(setSlug)} /></Field><div className="border-t border-border pt-4"><Label htmlFor="article-body" className="text-xs font-semibold">Article content <span className="font-normal text-muted-foreground">· Markdown supported</span></Label><Textarea id="article-body" aria-label="Editable article content" className="mt-2 min-h-[460px] resize-y font-mono text-xs leading-6" value={content} onChange={fieldChanged(setContent)} /></div><div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><div className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><ShieldCheck className="size-3.5 text-teal" />{articleId ? dirty ? "Saving your edits…" : "Saved · changes autosave" : "Save to a private project whenever you’re ready"}</div><Button onClick={() => void saveArticle()} disabled={saving} className="gap-2">{saving ? <LoaderCircle className="size-4 animate-spin" /> : <CheckCheck className="size-4" />Save article</Button></div></div>
        </> : <div className="flex min-h-[610px] flex-col items-center justify-center px-5 text-center"><div className="relative grid size-16 place-items-center rounded-md bg-brand-soft"><Sparkles className="size-7 text-brand" /><span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-teal text-background"><Plus className="size-3" /></span></div><h2 className="mt-4 text-lg font-semibold">Your next article starts here.</h2><p className="mt-2 max-w-sm text-xs leading-5 text-muted-foreground">Set a keyword and a reader-focused topic to create your first editable article.</p><div className="mt-6 max-w-xs border border-border bg-background px-4 py-3 text-left"><p className="text-[10px] font-semibold">Made for real readers</p><p className="mt-1 text-[10px] leading-5 text-muted-foreground">You’ll get an outline, metadata, a full draft, and questions your audience might ask.</p></div></div>}
      </div>
    </div>
  </>;
}