import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { NewsArticle } from '../types';

let supabase: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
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

export async function uploadArticle(article: NewsArticle): Promise<boolean> {
  try {
    const client = getSupabase();

    const { error } = await client
      .from('news_articles')
      .upsert(article, { onConflict: 'source_url', ignoreDuplicates: true });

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

/** DB에서 기존 source_url 목록 조회 */
export async function getExistingUrls(): Promise<Set<string>> {
  try {
    const client = getSupabase();
    const urls = new Set<string>();
    let from = 0;
    const pageSize = 1000;

    while (true) {
      const { data, error } = await client
        .from('news_articles')
        .select('source_url')
        .range(from, from + pageSize - 1);

      if (error) {
        console.error('[dedup] DB URL 조회 실패:', error.message);
        break;
      }
      if (!data || data.length === 0) break;

      for (const row of data) {
        urls.add(row.source_url);
      }
      if (data.length < pageSize) break;
      from += pageSize;
    }

    console.log(`[dedup] DB 기존 URL ${urls.size}건 로드`);
    return urls;
  } catch (error) {
    console.error('[dedup] DB URL 조회 에러:', error instanceof Error ? error.message : error);
    return new Set();
  }
}

/** DB에서 최근 30일 기사 제목 목록 조회 */
export async function getRecentTitles(): Promise<string[]> {
  try {
    const client = getSupabase();
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const { data, error } = await client
      .from('news_articles')
      .select('title')
      .gte('collected_at', thirtyDaysAgo);

    if (error) {
      console.error('[dedup] DB 제목 조회 실패:', error.message);
      return [];
    }

    const titles = (data || []).map((row: { title: string }) => row.title);
    console.log(`[dedup] DB 최근 제목 ${titles.length}건 로드`);
    return titles;
  } catch (error) {
    console.error('[dedup] DB 제목 조회 에러:', error instanceof Error ? error.message : error);
    return [];
  }
}

export async function uploadAll(articles: NewsArticle[]): Promise<{ success: number; failed: number }> {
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
