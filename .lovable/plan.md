# Rankora AI

## Goal
Build a polished, responsive SEO content platform with an introductory marketing page and a usable product experience—not a static mockup.

## Plan
1. Establish Rankora AI’s visual system, shared navigation, and page metadata; build a concise marketing page and the product overview.
2. Create the core workflows: SEO article drafting/editing, keyword discovery, transparent content scoring, projects, competitor page review, reports, and settings. Make demo data visibly identifiable and never present invented metrics or AI output as live results.
3. Add graceful empty, loading, validation, and integration states; make controls usable across mobile, tablet, and desktop.
4. Connect Lovable Cloud for secure accounts and user-owned saved work, then verify the available app flows and responsive layouts. Keep live keyword metrics and AI generation clearly unavailable until their providers are configured.

## Technical details
- Use the existing TanStack Start, React, TypeScript, Tailwind v4, and shadcn-compatible semantic tokens.
- Use distinct content routes with route-specific metadata; preserve `/` as the requested public marketing page and provide the product at `/app`.
- Use Lovable Cloud for persistence and authentication because the brief requests user-specific projects and secure data access. Do not invent provider credentials or imply demo results are live.
- Keep project organization and workflows focused; avoid adding unrequested pricing rules or live integrations without configuration.

## Validation
- Check build diagnostics and existing routing tests.
- Exercise the main product interactions and inspect representative mobile and desktop layouts.