import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, AtSign, Eye, EyeOff, LoaderCircle, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BrandMark } from "@/components/rankora/brand";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";

function AuthFrame({ children }: { children: ReactNode }) {
  return <main className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_0.95fr]">
    <section className="marketing-grid relative hidden flex-col justify-between border-r border-border bg-card p-10 lg:flex xl:p-14">
      <Link to="/" aria-label="Rankora AI home"><BrandMark /></Link>
      <div className="relative mx-auto max-w-md py-14"><div className="mb-6 grid size-12 place-items-center rounded-md bg-brand-soft text-brand"><Sparkles className="size-6" /></div><h1 className="font-display text-4xl font-bold leading-tight">A smarter way to work on search.</h1><p className="mt-4 text-sm leading-7 text-muted-foreground">Research smarter. Write better. Optimize confidently. Grow organically.</p><div className="mt-8 flex items-start gap-3 border-t border-border pt-5"><ShieldCheck className="mt-0.5 size-4 text-teal" /><p className="text-xs leading-5 text-muted-foreground">Your saved articles and projects belong to your private account.</p></div></div>
      <p className="text-[10px] text-muted-foreground">Rankora AI · SEO content, made actionable</p>
    </section>
    <section className="flex min-w-0 flex-col px-5 py-6 sm:px-8 lg:justify-center lg:px-12 xl:px-16">
      <div className="mb-10 flex justify-center lg:hidden"><Link to="/" aria-label="Rankora AI home"><BrandMark /></Link></div>
      <div className="mx-auto w-full max-w-[430px]">{children}</div>
      <div className="mx-auto mt-auto hidden w-full max-w-[430px] items-center justify-center gap-2 pt-10 text-[10px] text-muted-foreground lg:flex"><ShieldCheck className="size-3.5 text-teal" />Your private Rankora AI workspace</div>
    </section>
  </main>;
}

function GoogleG() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>;
}

export function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);

  useEffect(() => {
    let alive = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (alive && data.user) void navigate({ to: "/app/overview", replace: true });
    });
    return () => { alive = false; };
  }, [navigate]);

  async function submitCredentials(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: window.location.origin, data: { display_name: displayName.trim() } },
        });
        if (error) throw error;
        if (!data.session) { setConfirmationSent(true); return; }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
      await navigate({ to: "/app/overview", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Your account request could not be completed.");
    } finally { setPending(false); }
  }

  async function socialSignIn(provider: "google" | "lovable") {
    setPending(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) throw result.error;
      if (result.redirected) return;
      await navigate({ to: "/app/overview", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sign in could not be completed.");
    } finally { setPending(false); }
  }

  if (confirmationSent) return <AuthFrame><div className="mb-5 grid size-11 place-items-center rounded-md bg-teal-soft text-teal"><AtSign className="size-5" /></div><p className="text-[10px] font-bold uppercase text-teal">CHECK YOUR INBOX</p><h1 className="mt-2 font-display text-2xl font-bold">Confirm your email.</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">We sent a sign-up link to <span className="font-semibold text-foreground">{email}</span>. Confirm it to open your Rankora workspace.</p><Button variant="outline" className="mt-6 w-full" onClick={() => { setConfirmationSent(false); setMode("signin"); }}>Back to sign in</Button></AuthFrame>;

  return <AuthFrame>
    <p className="text-[10px] font-bold uppercase text-teal">YOUR SEARCH WORKSPACE</p>
    <h1 className="mt-2 font-display text-2xl font-bold">{mode === "signup" ? "Create your Rankora account." : "Welcome back to Rankora."}</h1>
    <p className="mt-2 text-sm leading-6 text-muted-foreground">{mode === "signup" ? "Get started with your private SEO content workspace." : "Sign in to continue your SEO projects and articles."}</p>

    <div className="mt-6 grid grid-cols-2 border-b border-border" role="tablist" aria-label="Account access">
      <Button type="button" variant="ghost" role="tab" aria-selected={mode === "signin"} onClick={() => setMode("signin")} className={`h-10 rounded-none border-b-2 text-xs ${mode === "signin" ? "border-brand text-brand" : "border-transparent text-muted-foreground"}`}>Sign in</Button>
      <Button type="button" variant="ghost" role="tab" aria-selected={mode === "signup"} onClick={() => setMode("signup")} className={`h-10 rounded-none border-b-2 text-xs ${mode === "signup" ? "border-brand text-brand" : "border-transparent text-muted-foreground"}`}>Create account</Button>
    </div>

    <form onSubmit={(event) => void submitCredentials(event)} className="mt-5 space-y-4">
      {mode === "signup" && <div className="space-y-1.5"><Label htmlFor="display-name" className="text-xs font-semibold">Display name</Label><Input id="display-name" name="name" autoComplete="name" required value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={100} placeholder="How should we address you?" /></div>}
      <div className="space-y-1.5"><Label htmlFor="account-email" className="text-xs font-semibold">Email address</Label><Input id="account-email" type="email" name="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></div>
      <div className="space-y-1.5"><div className="flex items-center justify-between gap-3"><Label htmlFor="account-password" className="text-xs font-semibold">Password</Label>{mode === "signin" && <Link className="text-[10px] font-medium text-brand hover:underline" to="/forgot-password">Forgot password?</Link>}</div><div className="relative"><Input id="account-password" type={showPassword ? "text" : "password"} name="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className="pr-10" /><Button type="button" variant="ghost" size="icon" aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-0 top-0" onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff /> : <Eye />}</Button></div></div>
      <Button type="submit" disabled={pending} className="w-full gap-2">{pending ? <LoaderCircle className="size-4 animate-spin" /> : null}{mode === "signup" ? "Create your free account" : "Sign in"}<ArrowRight className="size-4" /></Button>
    </form>

    <div className="my-5 flex items-center gap-3 text-[10px] text-muted-foreground"><span className="h-px flex-1 bg-border" />OR CONTINUE WITH<span className="h-px flex-1 bg-border" /></div>
    <div className="space-y-2.5">
      <Button type="button" variant="outline" disabled={pending} onClick={() => void socialSignIn("google")} className="h-10 w-full justify-center gap-2.5 font-medium"><GoogleG />Continue with Google</Button>
      <Button type="button" variant="outline" disabled={pending} onClick={() => void socialSignIn("lovable")} className="h-10 w-full justify-center gap-2.5"><span className="grid size-[18px] place-items-center"><span className="scale-90"><LovableMark /></span></span>Continue with Lovable</Button>
    </div>

    <p className="mt-5 text-center text-[10px] leading-5 text-muted-foreground">By continuing, you agree to use Rankora AI responsibly and keep your account details secure.</p>
    <Link to="/" className="mx-auto mt-6 inline-flex w-fit items-center gap-2 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" />Back to Rankora AI</Link>
  </AuthFrame>;
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  async function requestReset(event: FormEvent) {
    event.preventDefault(); setPending(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setPending(false);
    if (error) { toast.error(error.message); return; }
    setSent(true);
  }
  return <AuthFrame><p className="text-[10px] font-bold uppercase text-teal">ACCOUNT RECOVERY</p><h1 className="mt-2 font-display text-2xl font-bold">Reset your password.</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">Enter the email address on your account and we’ll send you a secure reset link.</p>{sent ? <div role="status" className="mt-5 border border-teal/20 bg-teal-soft p-4 text-sm leading-6 text-foreground">If an account uses <span className="font-semibold">{email}</span>, a reset link is on its way.</div> : <form onSubmit={(event) => void requestReset(event)} className="mt-6 space-y-3"><Label htmlFor="reset-email" className="text-xs font-semibold">Email address</Label><Input id="reset-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /><Button className="w-full gap-2" disabled={pending}>{pending && <LoaderCircle className="size-4 animate-spin" />}Send reset link</Button></form>}<Link className="mx-auto mt-6 flex w-fit items-center gap-2 text-xs text-muted-foreground hover:text-foreground" to="/auth"><ArrowLeft className="size-3.5" />Back to sign in</Link></AuthFrame>;
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [hasRecoveryLink, setHasRecoveryLink] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const hasRecoveryType = new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery";
    if (hasRecoveryType) setHasRecoveryLink(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setHasRecoveryLink(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function updatePassword(event: FormEvent) {
    event.preventDefault();
    if (!hasRecoveryLink) { toast.error("Open the latest password reset link from your email first."); return; }
    if (password !== confirmPassword) { toast.error("Those passwords don’t match."); return; }
    setPending(true);
    const { error } = await supabase.auth.updateUser({ password });
    setPending(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Your password has been changed.");
    await navigate({ to: "/app/overview", replace: true });
  }

  return <AuthFrame><p className="text-[10px] font-bold uppercase text-teal">ACCOUNT RECOVERY</p><h1 className="mt-2 font-display text-2xl font-bold">Choose a new password.</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">Set a password you haven’t used with this account before.</p>{!hasRecoveryLink && <div role="status" className="mt-5 border border-warning/30 bg-secondary p-4 text-xs leading-5 text-muted-foreground">This page needs the reset link from your email. Request a new one if the link has expired.</div>}<form onSubmit={(event) => void updatePassword(event)} className="mt-6 space-y-4"><div className="space-y-1.5"><Label htmlFor="new-password" className="text-xs font-semibold">New password</Label><Input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></div><div className="space-y-1.5"><Label htmlFor="confirm-password" className="text-xs font-semibold">Confirm new password</Label><Input id="confirm-password" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter your new password again" /></div><Button className="w-full gap-2" disabled={pending || !hasRecoveryLink}>{pending && <LoaderCircle className="size-4 animate-spin" />}Update password</Button></form><Link className="mx-auto mt-6 flex w-fit items-center gap-2 text-xs text-muted-foreground hover:text-foreground" to="/auth"><ArrowLeft className="size-3.5" />Back to sign in</Link></AuthFrame>;
}