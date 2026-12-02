import { createContext, useContext, useEffect, useMemo, useState, type ChangeEvent, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowDownToLine, ArrowLeft, ArrowRight, BarChart3,
  Check, CheckCheck, ChevronDown, ChevronRight, CircleAlert, CircleCheck, Clock,
  Copy, Ellipsis, FilePlus2, FileText, Filter, FolderKanban, Gauge, Globe2,
  LayoutDashboard, Lightbulb, LoaderCircle, LogOut, Menu, Plus, RefreshCw, Search,
  Settings2, ShieldCheck, SlidersHorizontal, Sparkles, Target, Trash2, TrendingUp,
  WandSparkles, X,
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
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { generateArticle, getAiGatewayStatus } from "@/lib/generate-article.functions";
import { scoreContent, type SeoScore } from "@/lib/seo-scoring";
import { BrandMark } from "./brand";

type WorkspaceUser = { id: string; email?: string; user_metadata?: Record<string, unknown> };
type Page = "overview" | "writer" | "keywords" | "optimizer" | "competitors" | "projects" | "reports" | "settings";
type WorkspacePath = "/app/overview" | "/app/writer" | "/app/keywords" | "/app/optimizer" | "/app/competitors" | "/app/projects" | "/app/reports" | "/app/settings";
type Project = Tables<"content_projects">;
type Article = Tables<"articles">;
type Report = Tables<"optimization_reports">;

const navItems: { id: Page; label: string; path: WorkspacePath; icon: typeof LayoutDashboard }[] = [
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
  return <span className={`inline-flex items-center rounded-sm px-2 py-1 text-[10px] font-semibold ${variants[status] ?? variants["draft"]}`}>{status.replaceAll("_", " ")}</span>;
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
        setDisplayName(profile.display_name || String(user.user_metadata?.["display_name"] ?? user.user_metadata?.["full_name"] ?? ""));
      } else {
        const initialName = String(user.user_metadata?.["display_name"] ?? user.user_metadata?.["full_name"] ?? "");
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

  const activeUser = user ?? { id: "" };
  const workspaceData = useMemo<WorkspaceData>(() => ({ user: activeUser, displayName, setDisplayName, projects, setProjects, articles, setArticles, reports, setReports }), [activeUser, displayName, projects, articles, reports]);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) { toast.error(error.message); return; }
    await navigate({ to: "/auth", replace: true });
  }

  if (!sessionReady) return <div className="grid min-h-screen place-items-center bg-background"><LoaderCircle className="size-6 animate-spin text-brand" aria-label="Loading your workspace" /></div>;

  const activeNav = navItems.find((item) => currentPath === item.path) ?? { id: "overview" as Page, label: "Overview", path: "/app/overview" as WorkspacePath, icon: LayoutDashboard };

  return <div className="min-h-screen bg-background">
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-[228px] flex-col border-r border-border bg-card lg:flex">
      <div className="flex h-[63px] items-center border-b border-border px-5"><Link to="/app/overview" aria-label="Rankora AI workspace"><BrandMark /></Link></div>
      <div className="px-4 pb-2 pt-6 text-[10px] font-semibold uppercase text-muted-foreground">Workspace</div>
      <nav className="space-y-1 px-2" aria-label="Workspace navigation">
        {navItems.map(({ id, label, path, icon: Icon }) => <Link key={id} to={path} onClick={() => setMobileNavOpen(false)} className={`flex h-9 items-center gap-3 rounded px-3 text-[13px] font-medium transition-colors ${currentPath === path ? "bg-brand-soft text-brand" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}><Icon className="size-4" />{label}</Link>)}
      </nav>
      <div className="mt-auto border-t border-border p-3">
        <div className="mb-2 rounded bg-teal-soft px-3 py-2.5"><div className="flex items-center gap-2 text-xs font-semibold text-teal"><ShieldCheck className="size-3.5" />Your work stays yours</div><p className="mt-1 text-[10px] leading-4 text-muted-foreground">Saved to your private Rankora workspace.</p></div>
        <div className="flex items-center gap-2.5 rounded px-2 py-2"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand">{(displayName || user?.email || "R").slice(0, 1).toUpperCase()}</span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{displayName || "My workspace"}</span><span className="block truncate text-[10px] text-muted-foreground">{user?.email}</span></span><Button variant="ghost" size="icon" className="size-8 shrink-0 text-muted-foreground hover:bg-secondary hover:text-foreground" title="Sign out" aria-label="Sign out" onClick={() => void signOut()}><LogOut className="size-4" /></Button></div>
      </div>
    </aside>

    <div className="min-w-0 lg:pl-[228px]">
      <header className="sticky top-0 z-10 flex h-[63px] items-center gap-3 border-b border-border bg-background/95 px-4 backdrop-blur sm:px-6">
        <Button variant="ghost" size="icon" className="shrink-0 lg:hidden" aria-label="Open navigation" onClick={() => setMobileNavOpen((open) => !open)}>{mobileNavOpen ? <X /> : <Menu />}</Button>
      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden text-xs text-muted-foreground"><span className="hidden sm:inline">Workspace</span><ChevronRight className="hidden size-3 sm:inline" /><span className="truncate font-medium text-foreground">{activeNav.label}</span></div>
        <div className="flex items-center gap-2"><span className="hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:flex"><span className="size-1.5 rounded-full bg-positive" /> Private workspace</span><Button asChild size="sm" className="h-8 gap-1.5 px-3"><Link to="/app/writer"><Plus className="size-3.5" /><span className="hidden sm:inline">New article</span><span className="sm:hidden">New</span></Link></Button></div>
      </header>
      {mobileNavOpen && <nav className="absolute z-30 grid w-full grid-cols-2 gap-1 border-b border-border bg-card p-3 shadow-md lg:hidden" aria-label="Mobile workspace navigation">{navItems.map(({ id, label, path, icon: Icon }) => <Link key={id} to={path} onClick={() => setMobileNavOpen(false)} className={`flex items-center gap-2 rounded px-3 py-2.5 text-xs ${currentPath === path ? "bg-brand-soft font-semibold text-brand" : "text-muted-foreground hover:bg-secondary"}`}><Icon className="size-4 shrink-0" /><span>{label}</span></Link>)}</nav>}

      <main className="mx-auto min-h-[calc(100vh-64px)] max-w-[1440px] px-4 py-7 sm:px-6 sm:py-8 lg:px-8">
        {!user ? <SignInRequired /> : !profileReady ? <div className="grid min-h-72 place-items-center"><LoaderCircle className="size-6 animate-spin text-brand" /></div> : <WorkspaceContext.Provider value={workspaceData}><Outlet /></WorkspaceContext.Provider>}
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

const WorkspaceContext = createContext<WorkspaceData | null>(null);

function useWorkspaceData(): WorkspaceData {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("Workspace pages must render within the Rankora workspace.");
  return context;
}

function SignInRequired() {
  return <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center text-center"><span className="grid size-12 place-items-center rounded-md bg-brand-soft text-brand"><ShieldCheck className="size-6" /></span><h1 className="mt-5 font-display text-2xl font-bold">Sign in to your workspace</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">Your articles and SEO projects are private to your account. Sign in to view or create your work.</p><Button asChild className="mt-5 gap-2"><Link to="/auth">Sign in or create an account <ArrowRight /></Link></Button><p className="mt-3 text-xs text-muted-foreground">New to Rankora? Creating an account is free.</p></div>;
}

function PageHeader({ page, eyebrow, trailing }: { page: Page; eyebrow?: string; trailing?: ReactNode }) {
  const meta = sectionMeta[page];
  return <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div className="min-w-0">{eyebrow && <p className="mb-1.5 text-[10px] font-bold uppercase text-teal">{eyebrow}</p>}<h1 className="font-display text-[23px] font-bold leading-tight sm:text-[26px]">{meta.title}</h1><p className="mt-1.5 text-sm text-muted-foreground">{meta.description}</p></div>{trailing && <div className="shrink-0">{trailing}</div>}</div>;
}

function Metric({ icon: Icon, label, value, note, accent = "brand" }: { icon: typeof BarChart3; label: string; value: string | number; note: string; accent?: string }) {
  const colors = { brand: "text-brand", teal: "text-teal", positive: "text-positive", warning: "text-warning" };
  const color = colors[accent as keyof typeof colors] ?? colors.brand;
  return <div className="min-w-0 border border-border bg-card p-4"><div className="flex items-start justify-between gap-2"><p className="truncate text-xs font-medium text-muted-foreground">{label}</p><Icon className={`size-4 shrink-0 ${color}`} /></div><p className="mt-5 font-display text-2xl font-bold tabular-nums">{value}</p><p className="mt-1 truncate text-[10px] text-muted-foreground">{note}</p></div>;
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
      <section className="border border-border bg-card p-4 sm:p-5"><div className="flex items-center justify-between"><div><h2 className="text-sm font-semibold">Your next best moves</h2><p className="mt-1 text-xs text-muted-foreground">A focused place to start</p></div><Lightbulb className="size-4 text-warning" /></div><div className="mt-3 divide-y divide-border">{([[Sparkles, "Create your first article", "Set a topic and search intent.", "/app/writer"], [Search, "Explore related keywords", "Start with a topic you want to rank for.", "/app/keywords"], [Gauge, "Check a page’s structure", "See what your content already does well.", "/app/optimizer"]] as [typeof Search, string, string, WorkspacePath][]).map(([Icon, title, summary, path], index) => { const ActionIcon = Icon; return <Link key={title} to={path} className="group flex items-start gap-3 py-3 first:pt-4"><span className="grid size-8 shrink-0 place-items-center rounded bg-secondary text-muted-foreground group-hover:bg-brand-soft group-hover:text-brand"><ActionIcon className="size-4" /></span><span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{title}</span><span className="mt-0.5 block text-[11px] leading-4 text-muted-foreground">{summary}</span></span>{index === 0 && <Badge variant="outline" className="text-[9px]">NEXT</Badge>}<ChevronRight className="mt-1 size-3.5 shrink-0 text-muted-foreground" /></Link>; })}</div></section>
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

  function populateDraft(text: string) {
    const field = (name: string) => text.match(new RegExp(`^${name}:\\s*(.+)$`, "im"))?.[1]?.trim() ?? "";
    const generatedTitle = field("TITLE").replace(/^['"“”]|['"“”]$/g, "");
    const generatedBody = text.replace(/^(?:TITLE|META|SLUG|PRIMARY KEYWORD):[^\n]*\n?/gim, "").replace(/^#\s+.*\n?/m, "").trim();
    setTitle(generatedTitle || topic.trim());
    setMetaDescription(field("META"));
    setSlug(field("SLUG") || `/${keyword.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}/`);
    setContent(generatedBody);
    setArticleId(null);
    setDirty(false);
  }

  async function generate() {
    if (keyword.trim().length < 2 || topic.trim().length < 5) { toast.error("Add a target keyword and a more detailed article topic."); return; }
    setGenerating(true);
    try {
      const response = await callGenerate({ data: { keyword, topic, intent: intent as "Informational" | "Commercial" | "Transactional" | "Navigational", audience, language, country, tone, wordCount } });
      if (response.error) {
        if (response.text.trim()) populateDraft(response.text);
        toast.error(response.error);
        return;
      }
      populateDraft(response.text);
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

  const fieldChanged = (setter: (value: string) => void) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setter(event.target.value); setDirty(true); };

  return <><PageHeader page="writer" eyebrow="YOUR NEXT RANKING OPPORTUNITY" trailing={<div className="flex flex-wrap gap-2">{content && <Button variant="outline" size="sm" onClick={() => downloadText(`${slug.replace(/[^a-z0-9-]/gi, "-").replace(/^-+|-+$/g, "") || "rankora-article"}.md`, `# ${title}\n\n> ${metaDescription}\n\n${content}\n`)} className="gap-2"><ArrowDownToLine className="size-4" />Export .md</Button>}<Button onClick={() => void saveArticle()} disabled={saving || !content} size="sm" className="gap-2">{saving ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}{articleId ? "Save changes" : "Save article"}</Button></div>} />
    <div className="grid items-start gap-5 xl:grid-cols-[340px_1fr]">
      <form onSubmit={(event) => { event.preventDefault(); void generate(); }} className="space-y-4 border border-border bg-card p-4 sm:p-5">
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
        {content ? <><div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3"><div className="inline-flex items-center gap-2 text-xs font-semibold"><span className="size-1.5 rounded-full bg-positive" />Editable article</div><div className="flex items-center gap-1.5"><Badge variant="outline" className="text-[9px]">{content.trim().split(/\s+/).length.toLocaleString()} words</Badge><Button variant="ghost" size="icon" title="Copy article" aria-label="Copy article" onClick={() => { void navigator.clipboard.writeText(`# ${title}\n\n${content}`).then(() => toast.success("Article copied.")); }}><Copy /></Button><Button variant="ghost" size="icon" title="Regenerate article" aria-label="Generate a new version" disabled={generating} onClick={() => void generate()}><RefreshCw /></Button></div></div>
          <div className="space-y-4 p-4 sm:p-6"><Field label="SEO title"><Input value={title} maxLength={160} onChange={fieldChanged(setTitle)} /></Field><Field label="Meta description"><Textarea rows={2} maxLength={320} value={metaDescription} onChange={fieldChanged(setMetaDescription)} /><p className="text-right text-[10px] text-muted-foreground">{metaDescription.length}/160 recommended</p></Field><Field label="URL slug"><Input value={slug} maxLength={200} onChange={fieldChanged(setSlug)} /></Field><div className="border-t border-border pt-4"><Label htmlFor="article-body" className="text-xs font-semibold">Article content <span className="font-normal text-muted-foreground">· Markdown supported</span></Label><Textarea id="article-body" aria-label="Editable article content" className="mt-2 min-h-[460px] resize-y font-mono text-xs leading-6" value={content} onChange={fieldChanged(setContent)} /></div><div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><div className="flex items-center gap-1.5 text-[11px] text-muted-foreground"><ShieldCheck className="size-3.5 text-teal" />{articleId ? dirty ? "Saving your edits…" : "Saved · changes autosave" : "Save to a private project whenever you’re ready"}</div><Button onClick={() => void saveArticle()} disabled={saving} className="gap-2">{saving ? <LoaderCircle className="size-4 animate-spin" /> : <><CheckCheck className="size-4" />Save article</>}</Button></div></div>
        </> : <div className="flex min-h-[610px] flex-col items-center justify-center px-5 text-center"><div className="relative grid size-16 place-items-center rounded-md bg-brand-soft"><Sparkles className="size-7 text-brand" /><span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-teal text-background"><Plus className="size-3" /></span></div><h2 className="mt-4 text-lg font-semibold">Your next article starts here.</h2><p className="mt-2 max-w-sm text-xs leading-5 text-muted-foreground">Set a keyword and a reader-focused topic to create your first editable article.</p><div className="mt-6 max-w-xs border border-border bg-background px-4 py-3 text-left"><p className="text-[10px] font-semibold">Made for real readers</p><p className="mt-1 text-[10px] leading-5 text-muted-foreground">You’ll get an outline, metadata, a full draft, and questions your audience might ask.</p></div></div>}
      </div>
    </div>
  </>;
}

function KeywordResearch({ data }: { data: WorkspaceData }) {
  const [query, setQuery] = useState("content marketing");
  const [intent, setIntent] = useState("all");
  const [country, setCountry] = useState("US");
  const [language, setLanguage] = useState("en");
  const [sort, setSort] = useState<"volume" | "difficulty">("volume");
  const [page, setPage] = useState(0);
  const [saving, setSaving] = useState<string | null>(null);
  const rows = useMemo(() => {
    const normalizedQuery = query.toLowerCase().trim();
    const filtered = demoKeywords.filter((row) => row.keyword.toLowerCase().includes(normalizedQuery) && (intent === "all" || row.intent.toLowerCase() === intent));
    return [...filtered].sort((a, b) => {
      const left = sort === "volume" ? Number(a.volume.replace("K", "")) * (a.volume.includes("K") ? 1000 : 1) : a.difficulty;
      const right = sort === "volume" ? Number(b.volume.replace("K", "")) * (b.volume.includes("K") ? 1000 : 1) : b.difficulty;
      return sort === "volume" ? right - left : left - right;
    });
  }, [query, intent, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / 5));
  const visible = rows.slice(page * 5, page * 5 + 5);

  async function saveKeyword(row: typeof demoKeywords[number]) {
    setSaving(row.keyword);
    const { error } = await supabase.from("keyword_researches").insert({
      user_id: data.user.id,
      query: row.keyword,
      country,
      language,
      data_source: "demo",
      results: { ...row, source: "Rankora illustrative demo set, not live provider data" },
    });
    setSaving(null);
    if (error) toast.error(`Couldn’t save keyword: ${error.message}`);
    else toast.success("Keyword saved to your research history.");
  }

  return <>
    <PageHeader page="keywords" eyebrow="A STARTING POINT FOR YOUR RESEARCH" />
    <section className="border border-border bg-card p-4 sm:p-5">
      <form onSubmit={(event) => { event.preventDefault(); setPage(0); }} className="grid gap-3 lg:grid-cols-[1fr_178px_158px_auto] lg:items-end">
        <Field label="Seed keyword"><div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Seed keyword" className="pl-9" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="Enter a topic or keyword" /></div></Field>
        <Field label="Target country"><Select value={country} onValueChange={setCountry}><SelectTrigger><Globe2 className="mr-2 size-4 text-muted-foreground" /><SelectValue /></SelectTrigger><SelectContent>{([["US", "United States"], ["GB", "United Kingdom"], ["CA", "Canada"], ["AU", "Australia"], ["IN", "India"], ["DE", "Germany"], ["FR", "France"]] as const).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></Field>
        <Field label="Language"><Select value={language} onValueChange={setLanguage}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{([["en", "English"], ["es", "Spanish"], ["fr", "French"], ["de", "German"], ["pt", "Portuguese"]] as const).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></Field>
        <Button type="submit" className="gap-2"><Search className="size-4" />Find ideas</Button>
      </form>
    </section>

    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-teal/20 bg-teal-soft px-3.5 py-3">
      <div className="flex items-start gap-2.5"><CircleAlert className="mt-0.5 size-4 shrink-0 text-teal" /><div><p className="text-xs font-semibold text-teal">Illustrative demo data · not live keyword metrics</p><p className="mt-1 text-[11px] leading-5 text-muted-foreground">Search volume, difficulty, and CPC below are examples. Connect an SEO data provider to see real, market-specific metrics.</p></div></div>
      <Badge variant="outline" className="shrink-0 border-teal/20 bg-card text-[9px] font-semibold text-teal">{country} · {language}</Badge>
    </div>

    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-1 overflow-x-auto pb-1" role="group" aria-label="Filter keywords by search intent">{([["all", "All ideas"], ["informational", "Informational"], ["commercial", "Commercial"], ["transactional", "Transactional"]] as const).map(([value, label]) => <Button key={value} type="button" size="sm" variant={intent === value ? "secondary" : "ghost"} onClick={() => { setIntent(value); setPage(0); }} className="h-8 shrink-0 px-3 text-xs">{label}</Button>)}</div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground"><SlidersHorizontal className="size-4" /><span>Sort by</span><Select value={sort} onValueChange={(value) => setSort(value as "volume" | "difficulty")}><SelectTrigger aria-label="Sort keyword suggestions" className="h-8 w-[145px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="volume">Search volume</SelectItem><SelectItem value="difficulty">Difficulty</SelectItem></SelectContent></Select></div>
    </div>

    {visible.length ? <><div className="mt-3 overflow-x-auto border border-border bg-card"><Table><TableHeader><TableRow><TableHead>Keyword idea</TableHead><TableHead>Intent</TableHead><TableHead>Volume</TableHead><TableHead>Difficulty</TableHead><TableHead>CPC</TableHead><TableHead>Topic cluster</TableHead><TableHead><span className="sr-only">Save</span></TableHead></TableRow></TableHeader><TableBody>{visible.map((row) => <TableRow key={row.keyword}><TableCell className="min-w-[220px] font-medium">{row.keyword}</TableCell><TableCell><Badge variant="outline" className="text-[9px]">{row.intent}</Badge></TableCell><TableCell>{row.volume}<span className="ml-1 text-[9px] text-muted-foreground">demo</span></TableCell><TableCell><span className="mr-2 inline-block h-1.5 w-12 overflow-hidden rounded-full bg-secondary align-middle"><span className="block h-full rounded-full bg-teal" style={{ width: `${row.difficulty}%` }} /></span>{row.difficulty}</TableCell><TableCell>{row.cpc}</TableCell><TableCell><span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><span className="size-1.5 rounded-full bg-brand/60" />{row.group}</span></TableCell><TableCell><Button type="button" variant="ghost" size="sm" aria-label={`Save ${row.keyword}`} disabled={saving === row.keyword} onClick={() => void saveKeyword(row)} className="h-8 gap-1.5 text-xs"><Check className="size-3.5" />{saving === row.keyword ? "Saving" : "Save"}</Button></TableCell></TableRow>)}</TableBody></Table></div><div className="mt-4 flex items-center justify-between text-xs text-muted-foreground"><span>{rows.length} illustrative ideas · page {page + 1} of {pages}</span><div className="flex gap-1"><Button variant="outline" size="icon" aria-label="Previous page" disabled={page === 0} onClick={() => setPage((current) => current - 1)}><ArrowLeft /></Button><Button variant="outline" size="icon" aria-label="Next page" disabled={page + 1 >= pages} onClick={() => setPage((current) => current + 1)}><ArrowRight /></Button></div></div></> : <div className="mt-4"><EmptyState icon={Search} title="No matching demo ideas" copy="The sample set has no idea for this exact search. Live keyword suggestions aren’t connected." /></div>}
  </>;
}

function ScoreGauge({ score }: { score: number }) {
  return <div className="relative grid size-28 shrink-0 place-items-center rounded-full score-ring" style={{ "--score": `${score}%` } as CSSProperties}><div className="grid size-[88px] place-items-center rounded-full bg-card"><div className="text-center"><p className="font-display text-3xl font-bold tabular-nums">{score}</p><p className="text-[9px] text-muted-foreground">out of 100</p></div></div></div>;
}

function ContentOptimizer({ data }: { data: WorkspaceData }) {
  const [selectedId, setSelectedId] = useState("none");
  const [title, setTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [slug, setSlug] = useState("");
  const [keyword, setKeyword] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const score = useMemo(() => scoreContent({ title, metaDescription, slug, content, keyword }), [title, metaDescription, slug, content, keyword]);
  const canAnalyze = Boolean(title || content || keyword);

  useEffect(() => {
    const article = data.articles.find((item) => item.id === selectedId);
    if (!article) return;
    setTitle(article.title); setMetaDescription(article.meta_description); setSlug(article.url_slug); setKeyword(article.target_keyword); setContent(article.content);
  }, [selectedId, data.articles]);

  function addRecommendation(check: SeoScore["checks"][number]) {
    if (check.id === "title" && keyword && !title.toLowerCase().includes(keyword.toLowerCase())) setTitle(`${title.trim()} ${keyword}`.trim());
    if (check.id === "meta" && keyword) setMetaDescription(`${keyword}: a practical, reader-first guide with useful steps and answers.`.slice(0, 160));
    if (check.id === "opening" && keyword) setContent(`${keyword}: ${content}`.trim());
    if (check.id === "headings") setContent(`${content}\n\n## What readers need to know\n\n## A closer look at ${keyword || "the topic"}\n\n`.trim());
    if (check.id === "faq") setContent(`${content}\n\n## Frequently Asked Questions\n\nWhat should readers know about ${keyword || "this topic"}?\n\nAdd a useful, specific answer here.`.trim());
    toast.success("Recommendation added to your draft.");
  }

  async function saveReport() {
    if (!canAnalyze) { toast.error("Add some content before saving a report."); return; }
    setSaving(true);
    const result = await supabase.from("optimization_reports").insert({ user_id: data.user.id, article_id: selectedId === "none" ? null : selectedId, score: score.score, category_scores: Object.fromEntries(score.checks.map((check) => [check.id, check.passed ? 10 : 0])), recommendations: score.checks.filter((check) => !check.passed).map((check) => check.recommendation) }).select().single();
    setSaving(false);
    if (result.error) { toast.error(`Couldn’t save report: ${result.error.message}`); return; }
    data.setReports([result.data, ...data.reports]);
    if (selectedId !== "none") {
      const article = data.articles.find((item) => item.id === selectedId);
      if (article) {
        await supabase.from("articles").update({ title, meta_description: metaDescription, url_slug: slug, target_keyword: keyword, content, status: "optimized", updated_at: new Date().toISOString() }).eq("id", selectedId);
        data.setArticles(data.articles.map((item) => item.id === selectedId ? { ...item, title, meta_description: metaDescription, url_slug: slug, target_keyword: keyword, content, status: "optimized" } : item));
        data.setProjects(data.projects.map((project) => project.id === article.project_id ? { ...project, status: "optimized" } : project));
        await supabase.from("content_projects").update({ status: "optimized", updated_at: new Date().toISOString() }).eq("id", article.project_id);
      }
    }
    toast.success(`SEO report saved · score ${score.score}/100.`);
  }

  return <>
    <PageHeader page="optimizer" eyebrow="A TRANSPARENT 10-POINT CHECKLIST" trailing={data.articles.length > 0 && <div className="w-full min-w-[220px] sm:w-[280px]"><Select value={selectedId} onValueChange={setSelectedId}><SelectTrigger aria-label="Load a saved article"><SelectValue placeholder="Choose a saved article" /></SelectTrigger><SelectContent><SelectItem value="none">Start with pasted content</SelectItem>{data.articles.map((article) => <SelectItem key={article.id} value={article.id}>{article.title || "Untitled draft"}</SelectItem>)}</SelectContent></Select></div>} />
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_370px]">
      <section className="min-w-0 border border-border bg-card p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2 border-b border-border pb-4"><FileText className="size-4 text-brand" /><div><h2 className="text-sm font-semibold">Page details</h2><p className="text-[10px] text-muted-foreground">Edit your draft while you review it</p></div></div>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Target keyword"><Input value={keyword} maxLength={120} onChange={(event) => setKeyword(event.target.value)} placeholder="Add the focus phrase" /></Field><Field label="URL slug"><Input value={slug} maxLength={200} onChange={(event) => setSlug(event.target.value)} placeholder="/your-article/" /></Field><div className="sm:col-span-2"><Field label="SEO title"><Input value={title} maxLength={160} onChange={(event) => setTitle(event.target.value)} placeholder="A useful, clear title" /></Field></div><div className="sm:col-span-2"><Field label="Meta description"><Textarea rows={2} maxLength={320} value={metaDescription} onChange={(event) => setMetaDescription(event.target.value)} placeholder="Summarize what a reader will get" /><p className="text-right text-[10px] text-muted-foreground">{metaDescription.length}/160 recommended</p></Field></div><div className="sm:col-span-2"><Field label="Page content" helper="Your checks use only the page details and text entered here; no search-engine results are fetched."><Textarea className="min-h-[380px] resize-y font-mono text-xs leading-6" aria-label="Content to analyze" value={content} onChange={(event) => setContent(event.target.value)} placeholder="Paste or write the page content here. Markdown headings and links are supported."  /></Field></div></div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><div className="flex items-center gap-2 text-[10px] text-muted-foreground"><ShieldCheck className="size-3.5 text-teal" />10 checks · 10 points each</div><Button onClick={() => void saveReport()} disabled={!canAnalyze || saving} className="gap-2">{saving ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}Save SEO report</Button></div>
      </section>

      <aside className="space-y-5 xl:sticky xl:top-[84px]">
        <section className="border border-border bg-card p-4 sm:p-5"><div className="flex items-center justify-between"><div><p className="text-[10px] font-semibold uppercase text-muted-foreground">CONTENT SCORE</p><p className="mt-1 text-xs text-muted-foreground">Your editable checklist</p></div><Gauge className="size-4 text-brand" /></div><div className="mt-5 flex items-center gap-4"><ScoreGauge score={score.score} /><div><p className="text-sm font-semibold">{score.score >= 80 ? "Good foundation" : score.score >= 50 ? "Room to improve" : "Ready to get started"}</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{score.wordCount.toLocaleString()} words · {score.checks.filter((check) => check.passed).length} of 10 checks passed</p></div></div><div className="mt-4 border-t border-border pt-3"><p className="text-[10px] leading-5 text-muted-foreground">Rankora checklist, not a search-engine ranking or performance prediction. Each listed check contributes exactly 10 points.</p></div></section>
        <section className="border border-border bg-card"><div className="flex items-center justify-between border-b border-border px-4 py-3"><div><h2 className="text-sm font-semibold">Your check results</h2><p className="mt-0.5 text-[10px] text-muted-foreground">What passed and what needs attention</p></div><Badge variant="outline" className="text-[9px]">{score.score}/100</Badge></div><div className="max-h-[600px] divide-y divide-border overflow-y-auto">{score.checks.map((check) => <div key={check.id} className="px-4 py-3"><div className="flex items-center gap-2"><span className={`grid size-5 shrink-0 place-items-center rounded-full ${check.passed ? "bg-teal-soft text-teal" : "bg-secondary text-muted-foreground"}`}>{check.passed ? <Check className="size-3" /> : <ArrowRight className="size-3" />}</span><span className="min-w-0 flex-1 text-xs font-medium">{check.label}</span><Badge variant="outline" className="text-[9px]">{check.passed ? 10 : 0}/10</Badge></div><p className="ml-7 mt-1 text-[10px] leading-4 text-muted-foreground">{check.passed ? check.detail : check.recommendation}</p>{!check.passed && ["title", "meta", "opening", "headings", "faq"].includes(check.id) && <Button variant="ghost" size="sm" className="ml-5 mt-1 h-7 gap-1 text-[10px] text-brand" disabled={!keyword && ["title", "meta", "opening", "faq"].includes(check.id)} onClick={() => addRecommendation(check)}><Plus className="size-3" />Add to draft</Button>}</div>)}</div></section>
      </aside>
    </div>
  </>;
}

function CompetitorAnalysis({ data }: { data: WorkspaceData }) {
  const [url, setUrl] = useState("");
  const [keyword, setKeyword] = useState("");
  const [ownContent, setOwnContent] = useState("");
  const [competitorContent, setCompetitorContent] = useState("");
  const [analysis, setAnalysis] = useState<{ ownHeadings: string[]; competitorHeadings: string[]; contentGap: string[]; matched: string[]; competitorWords: number } | null>(null);
  const [saved, setSaved] = useState<Tables<"competitor_analyses">[]>([]);
  const [saving, setSaving] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(true);

  useEffect(() => {
    let alive = true;
    void supabase.from("competitor_analyses").select("*").order("created_at", { ascending: false }).limit(12).then(({ data: rows, error }) => {
      if (!alive) return;
      if (error) toast.error("Saved competitor reviews couldn’t be loaded.");
      setSaved(rows ?? []); setLoadingSaved(false);
    });
    return () => { alive = false; };
  }, []);

  function compare(event: FormEvent) {
    event.preventDefault();
    if (url.trim()) {
      try {
        const candidate = new URL(url.trim());
        if (candidate.protocol !== "https:") throw new Error("Use the full HTTPS page address.");
        setUrl(candidate.href);
      } catch (error) { toast.error(error instanceof Error ? error.message : "Enter a valid HTTPS page address."); return; }
    }
    if (!ownContent.trim() || !competitorContent.trim()) { toast.error("Paste both your content and competitor text to compare the outlines."); return; }
    const headings = (text: string) => text.split("\n").map((line) => line.match(/^#{1,3}\s+(.+)/)?.[1]?.trim()).filter((heading): heading is string => Boolean(heading));
    const ownHeadings = headings(ownContent);
    const competitorHeadings = headings(competitorContent);
    const fold = (item: string) => item.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
    const own = new Set(ownHeadings.map(fold));
    const matched = competitorHeadings.filter((heading) => own.has(fold(heading)));
    const contentGap = competitorHeadings.filter((heading) => !own.has(fold(heading)));
    const competitorWords = competitorContent.trim().split(/\s+/).filter(Boolean).length;
    setAnalysis({ ownHeadings, competitorHeadings, contentGap, matched, competitorWords });
    toast.success("Outline comparison is ready.");
  }

  async function saveAnalysis() {
    if (!analysis) return;
    setSaving(true);
    const { data: record, error } = await supabase.from("competitor_analyses").insert({ user_id: data.user.id, competitor_url: url.trim(), target_keyword: keyword.trim(), own_content: ownContent, competitor_content: competitorContent, analysis: { ownHeadings: analysis.ownHeadings, competitorHeadings: analysis.competitorHeadings, contentGap: analysis.contentGap, matched: analysis.matched, competitorWords: analysis.competitorWords, comparisonMethod: "User-supplied headings and text; no external page crawl" } }).select().single();
    setSaving(false);
    if (error) toast.error(`Couldn’t save review: ${error.message}`);
    else { setSaved([record, ...saved]); toast.success("Competitor review saved."); }
  }

  async function removeSaved(id: string) {
    const { error } = await supabase.from("competitor_analyses").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { setSaved(saved.filter((item) => item.id !== id)); toast.success("Review removed."); }
  }

    return <>
    <PageHeader page="competitors" eyebrow="PAGE CONTENT YOU CHOOSE TO PROVIDE" />
    <div className="mb-5 flex items-start gap-3 border border-warning/30 bg-secondary px-4 py-3.5"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-warning" /><div><p className="text-xs font-semibold">No competitor page is crawled</p><p className="mt-1 text-[11px] leading-5 text-muted-foreground">Live page analysis and competitor analytics are not connected. Paste text you have permission to review; this comparison only checks the headings and text you supply.</p></div></div>
    <form onSubmit={compare} className="grid items-start gap-5 xl:grid-cols-2">
      <section className="space-y-4 border border-border bg-card p-4 sm:p-5"><div className="flex items-center gap-2 border-b border-border pb-3"><span className="grid size-7 place-items-center rounded bg-brand-soft text-brand"><Target className="size-4" /></span><div><h2 className="text-sm font-semibold">Comparison details</h2><p className="text-[10px] text-muted-foreground">Share the page and keyword in focus</p></div></div><Field label="Competitor page URL" helper="We’ll keep this with your review; the page itself is not fetched."><Input type="url" inputMode="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://example.com/article" /></Field><Field label="Target keyword"><Input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="e.g. content marketing strategy" /></Field><Field label="Your article text"><Textarea className="min-h-48 font-mono text-xs leading-5" value={ownContent} onChange={(event) => setOwnContent(event.target.value)} placeholder="# Introduction\n## Section heading\nPaste your own draft with Markdown headings" /></Field><Button type="submit" className="w-full gap-2"><BarChart3 className="size-4" />Compare outlines</Button></section>
      <section className="space-y-4 border border-border bg-card p-4 sm:p-5"><div className="flex items-center gap-2 border-b border-border pb-3"><span className="grid size-7 place-items-center rounded bg-teal-soft text-teal"><Globe2 className="size-4" /></span><div><h2 className="text-sm font-semibold">Competitor content</h2><p className="text-[10px] text-muted-foreground">Paste article text you’re allowed to use</p></div></div><Field label="Competitor article text" helper="Only headings starting with #, ## or ### are counted as outline topics."><Textarea className="min-h-[300px] font-mono text-xs leading-5" value={competitorContent} onChange={(event) => setCompetitorContent(event.target.value)} placeholder="# Main heading\n## Subtopic\nPaste the provided content with Markdown headings"  /></Field>
        {analysis ? <div className="border-t border-border pt-4"><div className="flex items-center justify-between gap-2"><div><h3 className="text-sm font-semibold">Outline comparison</h3><p className="mt-1 text-[10px] leading-5 text-muted-foreground">{analysis.ownHeadings.length} of {analysis.competitorHeadings.length} competitor headings match exactly · based only on pasted text.</p></div><Button type="button" onClick={() => void saveAnalysis()} disabled={saving} size="sm" variant="outline" className="gap-1.5">{saving ? <LoaderCircle className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}Save review</Button></div><div className="mt-4 grid grid-cols-2 gap-3"><div className="border border-border p-3"><p className="text-[10px] font-semibold text-positive">Shared topics · {analysis.matched.length}</p><div className="mt-2 space-y-1">{analysis.matched.length ? analysis.matched.map((heading, index) => <p key={`${heading}-${index}`} className="text-[10px] text-muted-foreground">{heading}</p>) : <p className="text-[10px] leading-4 text-muted-foreground">No exact heading matches yet.</p>}</div></div><div className="border border-border p-3"><p className="text-[10px] font-semibold text-warning">Topics to review · {analysis.contentGap.length}</p><div className="mt-2 space-y-1">{analysis.contentGap.length ? analysis.contentGap.map((heading, index) => <p key={`${heading}-${index}`} className="text-[10px] text-muted-foreground">{heading}</p>) : <p className="text-[10px] leading-4 text-muted-foreground">No unmatched competitor headings in this text.</p>}</div></div></div><p className="mt-3 text-[10px] text-muted-foreground">Word count in provided competitor text: {analysis.competitorWords.toLocaleString()} · Keyword: {keyword || "not specified"}</p></div> : <div className="flex min-h-28 items-center justify-center border border-dashed border-border px-4 text-center text-xs text-muted-foreground">Your comparison will appear here after both text boxes are filled.</div>}
      </section>
    </form>
    <section className="mt-6 border border-border bg-card"><div className="flex items-center justify-between border-b border-border px-4 py-3"><div><h2 className="text-sm font-semibold">Saved reviews</h2><p className="mt-0.5 text-[10px] text-muted-foreground">Only reviews from your private workspace</p></div><Badge variant="outline" className="text-[9px]">{loadingSaved ? "Loading" : saved.length}</Badge></div>{saved.length ? <div className="divide-y divide-border">{saved.map((row) => { const result = row.analysis as { contentGap?: string[]; matched?: string[] } | null; return <div key={row.id} className="flex flex-wrap items-center gap-3 px-4 py-3"><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{row.target_keyword || row.competitor_url || "Untitled competitor review"}</p><p className="mt-1 text-[10px] text-muted-foreground">{row.competitor_url || "No page URL"} · {result?.matched?.length ?? 0} shared · {result?.contentGap?.length ?? 0} topics to review</p></div><time className="text-[10px] text-muted-foreground">{new Date(row.created_at).toLocaleDateString()}</time><Button aria-label="Delete saved competitor review" title="Delete review" variant="ghost" size="icon" onClick={() => void removeSaved(row.id)}><Trash2 /></Button></div>; })}</div> : <p className="p-4 text-xs text-muted-foreground">{loadingSaved ? "Loading reviews…" : "Saved outline reviews will appear here."}</p>}</section>
  </>;
}

function Reports({ data }: { data: WorkspaceData }) {
  const exportCsv = () => {
    const rows = [["Report date", "Article", "Score", "Target keyword", "Recommendations"], ...data.reports.map((report) => {
      const article = data.articles.find((item) => item.id === report.article_id);
      const recommendations = Array.isArray(report.recommendations) ? report.recommendations.join("; ") : "";
      return [new Date(report.created_at).toLocaleString(), article?.title ?? "Pasted content", report.score, article?.target_keyword ?? "", recommendations];
    })];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    downloadText("rankora-seo-reports.csv", csv, "text/csv;charset=utf-8");
  };
  return <><PageHeader page="reports" eyebrow="YOUR OPTIMIZATION HISTORY" trailing={<div className="flex gap-2"><Button variant="outline" onClick={() => window.print()} disabled={data.reports.length === 0} className="print-hidden gap-2"><FileText className="size-4" />Print / save PDF</Button><Button variant="outline" onClick={exportCsv} disabled={data.reports.length === 0} className="print-hidden gap-2"><ArrowDownToLine className="size-4" />Export CSV</Button></div>} />
    <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3"><Metric icon={FileText} label="Saved reports" value={data.reports.length} note="Your saved analyses" accent="brand" /><Metric icon={Gauge} label="Latest score" value={data.reports[0]?.score != null ? `${data.reports[0].score}/100` : "—"} note={data.reports[0] ? new Date(data.reports[0].created_at).toLocaleDateString() : "Analyze content to begin"} accent="teal" /><Metric icon={Lightbulb} label="Next step" value={data.reports.length ? "Review" : "Create"} note={data.reports.length ? "Open your latest recommendations" : "Run your first content check"} accent="warning" /></div>
    {data.reports.length ? <div className="space-y-3">{data.reports.map((report) => { const article = data.articles.find((item) => item.id === report.article_id); const recommendations = Array.isArray(report.recommendations) ? report.recommendations as string[] : []; const categories = report.category_scores && typeof report.category_scores === "object" && !Array.isArray(report.category_scores) ? Object.entries(report.category_scores as Record<string, number>) : []; return <article key={report.id} className="print-paper border border-border bg-card"><div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-4 py-3 sm:px-5"><div className="min-w-0"><p className="truncate text-sm font-semibold">{article?.title || "Pasted content review"}</p><p className="mt-1 text-[10px] text-muted-foreground">{article?.target_keyword ? `Keyword: ${article.target_keyword} · ` : ""}{new Date(report.created_at).toLocaleString()}</p></div><div className="flex items-center gap-2"><Badge variant="outline" className="text-[9px]">Transparent content checklist</Badge><span className="font-display text-lg font-bold text-brand">{report.score}<span className="text-xs font-medium text-muted-foreground">/100</span></span></div></div><div className="grid gap-4 p-4 sm:grid-cols-[0.8fr_1.2fr] sm:p-5"><div><h3 className="text-[10px] font-semibold uppercase text-muted-foreground">Checks met</h3><div className="mt-3 flex flex-wrap gap-2">{categories.map(([id, value]) => <span key={id} className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 text-[10px] ${Number(value) === 10 ? "border-teal/20 bg-teal-soft text-teal" : "border-border bg-background text-muted-foreground"}`}>{Number(value) === 10 ? <Check className="size-3" /> : <X className="size-3" />}{id.replaceAll("-", " ")}</span>)}</div></div><div><h3 className="text-[10px] font-semibold uppercase text-muted-foreground">Prioritized recommendations</h3>{recommendations.length ? <ol className="mt-2 space-y-1.5">{recommendations.map((recommendation, index) => <li key={`${recommendation}-${index}`} className="flex gap-2 text-xs leading-5"><span className="text-brand">{index + 1}.</span>{recommendation}</li>)}</ol> : <p className="mt-2 flex items-center gap-2 text-xs text-positive"><CircleCheck className="size-4" />No checklist recommendations to improve.</p>}</div></div></article>; })}</div> : <EmptyState icon={FileText} title="Your first report is one review away" copy="Run the Content Optimizer to get a transparent breakdown of your page and save its recommendations." action={<Button asChild size="sm" className="gap-2"><Link to="/app/optimizer">Open content optimizer <ArrowRight /></Link></Button>} />}
  </>;
}

function Settings({ data }: { data: WorkspaceData }) {
  const fetchAiGatewayStatus = useServerFn(getAiGatewayStatus);
  const [name, setName] = useState(data.displayName);
  const [saving, setSaving] = useState(false);
  const [weeklyDigest, setWeeklyDigest] = useState(false);
  const [hasLoadedPreference, setHasLoadedPreference] = useState(false);
  const [aiState, setAiState] = useState<{ state: string; safe_message: string } | null>(null);

  useEffect(() => {
    let alive = true;
    void supabase.from("profiles").select("preferences").eq("user_id", data.user.id).maybeSingle().then(({ data: profile }) => {
      if (!alive) return;
      const preferences = profile?.preferences;
      if (preferences && typeof preferences === "object" && !Array.isArray(preferences) && "weekly_digest" in preferences) setWeeklyDigest(preferences["weekly_digest"] === true);
      setHasLoadedPreference(true);
    });
    return () => { alive = false; };
  }, [data.user.id]);

  useEffect(() => {
    let alive = true;
    void fetchAiGatewayStatus().then((status) => {
      if (alive) setAiState(status);
    }).catch(() => {
      if (alive) setAiState({ state: "unknown", safe_message: "AI access could not be checked right now." });
    });
    return () => { alive = false; };
  }, [fetchAiGatewayStatus]);

  async function saveProfile(event: FormEvent) {
    event.preventDefault(); setSaving(true);
    const { error } = await supabase.from("profiles").upsert({ user_id: data.user.id, display_name: name.trim(), preferences: { weekly_digest: weeklyDigest }, updated_at: new Date().toISOString() });
    setSaving(false);
    if (error) { toast.error(`Couldn’t save account settings: ${error.message}`); return; }
    await supabase.auth.updateUser({ data: { display_name: name.trim() } });
    data.setDisplayName(name.trim());
    toast.success("Account details saved.");
  }

  async function savePreferences(next: boolean) {
    setWeeklyDigest(next);
    const { error } = await supabase.from("profiles").upsert({ user_id: data.user.id, display_name: name.trim(), preferences: { weekly_digest: next }, updated_at: new Date().toISOString() });
    if (error) { setWeeklyDigest(!next); toast.error(error.message); }
    else toast.success("Preference saved.");
  }

  const preferenceDisabled = !hasLoadedPreference;
  const aiAvailable = !aiState || aiState.state === "active";
  return <><PageHeader page="settings" eyebrow="YOUR ACCOUNT AND CONNECTED SERVICES" />
    <div className="grid items-start gap-5 xl:grid-cols-[1fr_0.95fr]">
      <form onSubmit={(event) => void saveProfile(event)} className="border border-border bg-card"><div className="border-b border-border px-4 py-3 sm:px-5"><h2 className="text-sm font-semibold">Account</h2><p className="mt-1 text-[11px] text-muted-foreground">The profile name shown in your private workspace</p></div><div className="space-y-4 p-4 sm:p-5"><Field label="Display name"><Input autoComplete="name" maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" /></Field><Field label="Email address" helper="To change your sign-in email, use your account’s email settings."><Input value={data.user.email ?? ""} readOnly aria-readonly="true" /></Field><div className="flex justify-end border-t border-border pt-4"><Button disabled={saving} className="gap-2">{saving ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}Save account</Button></div></div></form>

      <div className="space-y-5">
        <section className="border border-border bg-card"><div className="border-b border-border px-4 py-3 sm:px-5"><h2 className="text-sm font-semibold">Writing preferences</h2><p className="mt-1 text-[11px] text-muted-foreground">Saved securely with your account</p></div><div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5"><div className="min-w-0"><Label htmlFor="weekly-digest" className="text-xs font-medium">Weekly content reminder</Label><p className="mt-1 text-[10px] leading-4 text-muted-foreground">Remember this preference for future Rankora updates.</p></div><Switch id="weekly-digest" checked={weeklyDigest} disabled={preferenceDisabled} onCheckedChange={(checked) => void savePreferences(checked)} aria-label="Weekly content reminder" /></div></section>

        <section className="border border-border bg-card"><div className="border-b border-border px-4 py-3 sm:px-5"><h2 className="text-sm font-semibold">Connected services</h2><p className="mt-1 text-[11px] text-muted-foreground">Provider access can be configured when available.</p></div><div className="divide-y divide-border">
          <div className="flex items-center gap-3 px-4 py-3.5 sm:px-5"><span className="grid size-8 place-items-center rounded bg-brand-soft text-brand"><Sparkles className="size-4" /></span><div className="min-w-0 flex-1"><p className="text-xs font-semibold">AI article writing</p><p className="mt-1 text-[10px] leading-4 text-muted-foreground">{aiAvailable ? "Powered by Lovable AI; your article prompts stay server-side." : aiState?.safe_message || "Writing is paused until workspace access is restored."}</p></div><Badge variant="outline" className={`text-[9px] ${aiAvailable ? "border-teal/20 bg-teal-soft text-teal" : "border-warning/30 text-warning"}`}>{aiAvailable ? "READY" : "PAUSED"}</Badge></div>
          <div className="flex items-center gap-3 px-4 py-3.5 sm:px-5"><span className="grid size-8 place-items-center rounded bg-teal-soft text-teal"><Search className="size-4" /></span><div className="min-w-0 flex-1"><p className="text-xs font-semibold">Keyword metrics provider</p><p className="mt-1 text-[10px] leading-4 text-muted-foreground">Live keyword volume, CPC, and difficulty are not connected. Sample keyword ideas stay marked as demo data.</p></div><Badge variant="outline" className="text-[9px]">NOT CONNECTED</Badge></div>
          <div className="flex items-center gap-3 px-4 py-3.5 sm:px-5"><span className="grid size-8 place-items-center rounded bg-secondary text-muted-foreground"><Globe2 className="size-4" /></span><div className="min-w-0 flex-1"><p className="text-xs font-semibold">Competitor page data</p><p className="mt-1 text-[10px] leading-4 text-muted-foreground">No external crawling or private competitor analytics. Comparisons use content you provide.</p></div><Badge variant="outline" className="text-[9px]">USER-PROVIDED TEXT</Badge></div>
        </div><div className="flex items-center gap-2 border-t border-border px-4 py-3 text-[10px] leading-4 text-muted-foreground sm:px-5"><ShieldCheck className="size-3.5 shrink-0 text-teal" />Your articles, profile, and saved reviews are private to your signed-in account.</div></section>

        {!aiAvailable && aiState && <div role="status" className="border border-warning/30 bg-secondary p-4"><p className="text-xs font-semibold text-warning">AI access is paused</p><p className="mt-1 text-[11px] leading-5 text-muted-foreground">New writing requests are not sent until the workspace issue is resolved. The pause remains in place across sessions.</p></div>}
      </div>
    </div>
  </>;
}

export function WorkspacePage({ page }: { page: Page }) {
  const data = useWorkspaceData();
  const projectCreator = useCreateProject(data);
  let content: ReactNode;
  switch (page) {
    case "overview": content = <Overview data={data} onCreateProject={projectCreator.openDialog} />; break;
    case "writer": content = <ArticleWriter data={data} />; break;
    case "keywords": content = <KeywordResearch data={data} />; break;
    case "optimizer": content = <ContentOptimizer data={data} />; break;
    case "competitors": content = <CompetitorAnalysis data={data} />; break;
    case "projects": content = <ProjectManager data={data} onNew={projectCreator.openDialog} />; break;
    case "reports": content = <Reports data={data} />; break;
    case "settings": content = <Settings data={data} />; break;
  }
  return <>{projectCreator.dialog}{content}</>;
}