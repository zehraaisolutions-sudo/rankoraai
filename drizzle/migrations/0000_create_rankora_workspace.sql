CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  avatar_url text,
  preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own profiles" ON public.profiles FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE FUNCTION public.create_rankora_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'display_name', ''), NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''), '')
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created_rankora_profile
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.create_rankora_profile();

CREATE TABLE public.content_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  description text NOT NULL DEFAULT '',
  target_keyword text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_progress', 'optimized', 'published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.content_projects TO authenticated;
GRANT ALL ON public.content_projects TO service_role;
ALTER TABLE public.content_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own content projects" ON public.content_projects FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX content_projects_user_updated_idx ON public.content_projects (user_id, updated_at DESC);

CREATE TABLE public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  target_keyword text NOT NULL DEFAULT '',
  meta_description text NOT NULL DEFAULT '',
  url_slug text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'in_progress', 'optimized', 'published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, user_id),
  CONSTRAINT articles_project_owner_fk FOREIGN KEY (project_id, user_id) REFERENCES public.content_projects(id, user_id) ON DELETE CASCADE
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.articles TO authenticated;
GRANT ALL ON public.articles TO service_role;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own articles" ON public.articles FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX articles_user_updated_idx ON public.articles (user_id, updated_at DESC);

CREATE TABLE public.keyword_researches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  query text NOT NULL CHECK (char_length(query) BETWEEN 1 AND 200),
  country text NOT NULL DEFAULT 'US',
  language text NOT NULL DEFAULT 'en',
  results jsonb NOT NULL DEFAULT '[]'::jsonb,
  data_source text NOT NULL DEFAULT 'demo' CHECK (data_source IN ('demo', 'connected_provider')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.keyword_researches TO authenticated;
GRANT ALL ON public.keyword_researches TO service_role;
ALTER TABLE public.keyword_researches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own keyword research" ON public.keyword_researches FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX keyword_researches_user_created_idx ON public.keyword_researches (user_id, created_at DESC);

CREATE TABLE public.optimization_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  article_id uuid,
  score integer NOT NULL CHECK (score BETWEEN 0 AND 100),
  category_scores jsonb NOT NULL DEFAULT '{}'::jsonb,
  recommendations jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT optimization_reports_article_owner_fk FOREIGN KEY (article_id, user_id) REFERENCES public.articles(id, user_id) ON DELETE CASCADE
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.optimization_reports TO authenticated;
GRANT ALL ON public.optimization_reports TO service_role;
ALTER TABLE public.optimization_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own optimization reports" ON public.optimization_reports FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX optimization_reports_user_created_idx ON public.optimization_reports (user_id, created_at DESC);

CREATE TABLE public.ai_gateway_state (
  id text PRIMARY KEY DEFAULT 'workspace' CHECK (id = 'workspace'),
  state text NOT NULL CHECK (state IN ('active', 'provider_denied', 'paused_credits', 'paused_admin', 'model_ineligible')),
  safe_message text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.ai_gateway_state TO service_role;
ALTER TABLE public.ai_gateway_state ENABLE ROW LEVEL SECURITY;
