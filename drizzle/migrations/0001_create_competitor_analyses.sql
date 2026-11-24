CREATE TABLE public.competitor_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  competitor_url text NOT NULL DEFAULT '',
  target_keyword text NOT NULL DEFAULT '',
  own_content text NOT NULL DEFAULT '',
  competitor_content text NOT NULL DEFAULT '',
  analysis jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.competitor_analyses TO authenticated;
GRANT ALL ON public.competitor_analyses TO service_role;
ALTER TABLE public.competitor_analyses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own competitor analyses" ON public.competitor_analyses FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX competitor_analyses_user_created_idx ON public.competitor_analyses (user_id, created_at DESC);