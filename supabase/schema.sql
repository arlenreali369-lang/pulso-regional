-- ==============================================================
-- Pulso Regional — Schema PostgreSQL (Supabase)
-- Execute este arquivo inteiro no SQL Editor do seu projeto Supabase
-- ==============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Pautas / Notícias publicadas
CREATE TABLE IF NOT EXISTS public.issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  city TEXT NOT NULL CHECK (city IN ('João Neiva', 'Ibiraçu', 'Aracruz', 'Regional')),
  category TEXT NOT NULL CHECK (category IN ('Saúde', 'Estradas', 'Transporte', 'Educação', 'Segurança', 'Economia', 'Política', 'Cultura', 'Meio Ambiente', 'Esporte')),
  status TEXT NOT NULL DEFAULT 'Em alta' CHECK (status IN ('Em alta', 'Em análise', 'Encaminhada', 'Concluída')),
  featured BOOLEAN NOT NULL DEFAULT false,
  votes INTEGER NOT NULL DEFAULT 0 CHECK (votes >= 0),
  goal INTEGER NOT NULL DEFAULT 300 CHECK (goal > 0),
  source_type TEXT NOT NULL DEFAULT 'Redação / Adm',
  source_url TEXT,
  source_label TEXT DEFAULT '',
  image_url TEXT,
  image_credit TEXT DEFAULT 'Capa editorial Pulso Regional',
  cover_style TEXT NOT NULL DEFAULT 'editorial-cover',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_issues_created_at ON public.issues (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_issues_city ON public.issues (city);

-- 2. Controle anti-duplicidade de apoios por dispositivo
CREATE TABLE IF NOT EXISTS public.issue_supports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  voter_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (issue_id, voter_hash)
);

-- 3. Relatos comunitários nas pautas
CREATE TABLE IF NOT EXISTS public.issue_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id UUID NOT NULL REFERENCES public.issues(id) ON DELETE CASCADE,
  author TEXT NOT NULL DEFAULT 'Morador(a)',
  area TEXT NOT NULL,
  text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.issue_reports ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending';

CREATE INDEX IF NOT EXISTS idx_reports_issue_id ON public.issue_reports (issue_id, created_at DESC);

-- 4. Enquetes da Semana ("Voz da Semana")
CREATE TABLE IF NOT EXISTS public.polls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_label TEXT NOT NULL,
  question TEXT NOT NULL,
  sponsor_name TEXT DEFAULT '',
  sponsor_url TEXT DEFAULT '',
  sponsor_clicks INTEGER NOT NULL DEFAULT 0 CHECK (sponsor_clicks >= 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('active', 'draft', 'archived')),
  origin TEXT DEFAULT 'Painel Adm',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.poll_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  votes INTEGER NOT NULL DEFAULT 0 CHECK (votes >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_poll_options_poll_id ON public.poll_options (poll_id, sort_order);

CREATE TABLE IF NOT EXISTS public.poll_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id UUID NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  option_id UUID NOT NULL REFERENCES public.poll_options(id) ON DELETE CASCADE,
  voter_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (poll_id, voter_hash)
);

-- 5. Publicidades / Apoio local
CREATE TABLE IF NOT EXISTS public.ads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company TEXT NOT NULL,
  tagline TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT 'Todas' CHECK (city IN ('Todas', 'João Neiva', 'Ibiraçu', 'Aracruz')),
  cta TEXT NOT NULL DEFAULT 'Entrar em contato',
  link TEXT NOT NULL,
  valid_until TEXT DEFAULT 'A combinar',
  image_url TEXT,
  clicks INTEGER NOT NULL DEFAULT 0 CHECK (clicks >= 0),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Fila do Radar Diário (privada do Adm)
CREATE TABLE IF NOT EXISTS public.radar_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel TEXT NOT NULL,
  detected_title TEXT NOT NULL,
  suggested_summary TEXT NOT NULL,
  city TEXT NOT NULL CHECK (city IN ('João Neiva', 'Ibiraçu', 'Aracruz', 'Regional')),
  category TEXT NOT NULL CHECK (category IN ('Saúde', 'Estradas', 'Transporte', 'Educação', 'Segurança', 'Economia', 'Política', 'Cultura', 'Meio Ambiente', 'Esporte')),
  origin TEXT DEFAULT '',
  source_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_radar_source_url_unique
  ON public.radar_queue (source_url)
  WHERE source_url IS NOT NULL AND source_url <> '';

-- 7. Configurações do app (links WhatsApp e modo de automação)
CREATE TABLE IF NOT EXISTS public.app_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==============================================================
-- Row Level Security (RLS)
-- As rotas de servidor (Next.js API) usam SUPABASE_SERVICE_ROLE_KEY
-- apenas após validar o token de Admin ou regras públicas.
-- ==============================================================
ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_supports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radar_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Leitura pública apenas para conteúdo público
DROP POLICY IF EXISTS "public_read_issues" ON public.issues;
CREATE POLICY "public_read_issues" ON public.issues FOR SELECT USING (true);

DROP POLICY IF EXISTS "public_read_reports" ON public.issue_reports;
CREATE POLICY "public_read_reports" ON public.issue_reports FOR SELECT USING (status = 'approved');

DROP POLICY IF EXISTS "public_read_polls" ON public.polls;
CREATE POLICY "public_read_polls" ON public.polls FOR SELECT USING (status IN ('active', 'archived'));

DROP POLICY IF EXISTS "public_read_poll_options" ON public.poll_options;
CREATE POLICY "public_read_poll_options" ON public.poll_options FOR SELECT USING (true);

DROP POLICY IF EXISTS "public_read_active_ads" ON public.ads;
CREATE POLICY "public_read_active_ads" ON public.ads FOR SELECT USING (active = true);

DROP POLICY IF EXISTS "public_read_public_settings" ON public.app_settings;
CREATE POLICY "public_read_public_settings" ON public.app_settings FOR SELECT USING (key <> 'automation_mode');

-- ==============================================================
-- Funções atômicas (RPC) para evitar corrida em votos e cliques
-- ==============================================================
CREATE OR REPLACE FUNCTION public.toggle_issue_support(p_issue_id UUID, p_voter_hash TEXT)
RETURNS TABLE(supported BOOLEAN, votes INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_exists BOOLEAN;
  v_votes INTEGER;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.issue_supports
    WHERE issue_id = p_issue_id AND voter_hash = p_voter_hash
  ) INTO v_exists;

  IF v_exists THEN
    DELETE FROM public.issue_supports
    WHERE issue_id = p_issue_id AND voter_hash = p_voter_hash;

    UPDATE public.issues
    SET votes = GREATEST(0, public.issues.votes - 1)
    WHERE id = p_issue_id
    RETURNING public.issues.votes INTO v_votes;

    RETURN QUERY SELECT false, COALESCE(v_votes, 0);
  ELSE
    INSERT INTO public.issue_supports (issue_id, voter_hash)
    VALUES (p_issue_id, p_voter_hash)
    ON CONFLICT DO NOTHING;

    UPDATE public.issues
    SET votes = public.issues.votes + 1
    WHERE id = p_issue_id
    RETURNING public.issues.votes INTO v_votes;

    RETURN QUERY SELECT true, COALESCE(v_votes, 0);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.cast_poll_vote(p_poll_id UUID, p_option_id UUID, p_voter_hash TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_inserted INTEGER;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.poll_options WHERE id = p_option_id AND poll_id = p_poll_id
  ) THEN
    RETURN false;
  END IF;

  INSERT INTO public.poll_votes (poll_id, option_id, voter_hash)
  VALUES (p_poll_id, p_option_id, p_voter_hash)
  ON CONFLICT (poll_id, voter_hash) DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;

  IF v_inserted = 1 THEN
    UPDATE public.poll_options
    SET votes = votes + 1
    WHERE id = p_option_id;
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_ad_click(p_ad_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_clicks INTEGER;
BEGIN
  UPDATE public.ads
  SET clicks = clicks + 1
  WHERE id = p_ad_id
  RETURNING clicks INTO v_clicks;
  RETURN COALESCE(v_clicks, 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.increment_poll_sponsor_click(p_poll_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_clicks INTEGER;
BEGIN
  UPDATE public.polls
  SET sponsor_clicks = sponsor_clicks + 1
  WHERE id = p_poll_id
  RETURNING sponsor_clicks INTO v_clicks;
  RETURN COALESCE(v_clicks, 0);
END;
$$;

-- ==============================================================
-- Bucket público para fotos de matérias e banners de publicidade
-- ==============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('pulso-media', 'pulso-media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "public_read_pulso_media" ON storage.objects;
CREATE POLICY "public_read_pulso_media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'pulso-media');


-- ==============================================================
-- Segurança: votos/cliques só pelo servidor (service_role)
-- ==============================================================
REVOKE ALL ON FUNCTION public.toggle_issue_support(UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.cast_poll_vote(UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.increment_ad_click(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.increment_poll_sponsor_click(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_issue_support(UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.cast_poll_vote(UUID, UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.increment_ad_click(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.increment_poll_sponsor_click(UUID) TO service_role;
