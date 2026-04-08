import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { ParsedArticle, NewsArticleRow } from '../types';

let supabase: SupabaseClient | null = null;

function getSupabase(): SupabaseClient {
  if (supabase) return supabase;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error('SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY 환경변수 필요');
  }

  supabase = createClient(url, key, {
    auth: { persistSession: false },
  });
  return supabase;
}

function toRow(article: ParsedArticle): NewsArticleRow {
  return {
    title: article.title,
    slug: article.slug,
    summary: article.summary,
    content: article.content,
    thumbnail_url: article.thumbnailUrl,
    source_name: article.sourceName,
    source_url: article.sourceUrl,
    category: article.category,
    tags: article.tags,
    is_published: true,
    published_at: article.publishedAt || new Date().toISOString(),
    view_count: 0,
  };
}

export async function uploadArticle(article: ParsedArticle): Promise<boolean> {
  try {
    const client = getSupabase();
    const row = toRow(article);

    const { error } = await client
      .from('news_articles')
      .upsert(row, { onConflict: 'source_url', ignoreDuplicates: true });

    if (error) {
      console.error(`[upload] 실패: ${article.title} - ${error.message}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error(`[upload] 에러: ${article.title}`, error instanceof Error ? error.message : error);
    return false;
  }
}

export async function uploadAll(articles: ParsedArticle[]): Promise<{ success: number; failed: number }> {
  let success = 0;
  let failed = 0;

  for (const article of articles) {
    const ok = await uploadArticle(article);
    if (ok) success++;
    else failed++;
  }

  console.log(`[upload] 완료: ${success}건 성공, ${failed}건 실패 (총 ${articles.length}건)`);
  return { success, failed };
}
