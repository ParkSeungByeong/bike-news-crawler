-- Supabase 대시보드 SQL Editor에서 실행하세요
-- https://supabase.com/dashboard/project/vxytymptnkfrynakofwh/sql

CREATE TABLE IF NOT EXISTS public.news_articles (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  slug text NOT NULL,
  summary text,
  content text,
  thumbnail_url text,
  source_name text NOT NULL,
  source_url text NOT NULL UNIQUE,
  category text DEFAULT 'general',
  tags text[] DEFAULT '{}',
  is_published boolean DEFAULT true,
  published_at timestamptz,
  view_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS 활성화
ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;

-- 공개 읽기 정책
CREATE POLICY "Anyone can read published news" ON public.news_articles
  FOR SELECT USING (is_published = true);

-- Service role 전체 접근
CREATE POLICY "Service role full access" ON public.news_articles
  FOR ALL USING (auth.role() = 'service_role');

-- 인덱스
CREATE INDEX IF NOT EXISTS idx_news_articles_category ON public.news_articles(category);
CREATE INDEX IF NOT EXISTS idx_news_articles_published_at ON public.news_articles(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_articles_source_url ON public.news_articles(source_url);

-- PostgREST 스키마 캐시 리프레시
NOTIFY pgrst, 'reload schema';
