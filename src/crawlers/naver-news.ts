import axios from 'axios';
import * as cheerio from 'cheerio';
import { Crawler, CrawlResult } from '../types';

const SEARCH_URL = 'https://search.naver.com/search.naver';
const KEYWORDS = ['자전거', '사이클링', '라이딩 자전거', '자전거 안전', '자전거 대회'];

export class NaverNewsCrawler implements Crawler {
  source = 'naver-news' as const;

  async crawl(): Promise<CrawlResult[]> {
    const results: CrawlResult[] = [];
    const seenUrls = new Set<string>();

    try {
      for (const keyword of KEYWORDS) {
        const { data } = await axios.get(SEARCH_URL, {
          params: {
            where: 'news',
            query: keyword,
            sort: 1, // 최신순
          },
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
          timeout: 15000,
        });

        const $ = cheerio.load(data);

        $('.news_area, .news_wrap .bx').each((_, el) => {
          const titleEl = $(el).find('.news_tit, a.news_tit').first();
          const title = titleEl.text().trim() || titleEl.attr('title') || '';
          const url = titleEl.attr('href') || '';

          if (!title || !url || seenUrls.has(url)) return;
          seenUrls.add(url);

          const content = $(el).find('.news_dsc, .dsc_wrap').first().text().trim();
          const thumbnailUrl = $(el).find('.thumb img, .news_thumb img').first().attr('src') || undefined;
          const dateText = $(el).find('.info_group span.info').first().text().trim();

          results.push({
            source: this.source,
            title,
            content: content || title,
            url,
            thumbnailUrl,
            publishedAt: dateText || undefined,
            crawledAt: new Date().toISOString(),
          });
        });

        await delay(2000);
      }
    } catch (error) {
      console.error(`[naver-news] 크롤링 실패:`, error instanceof Error ? error.message : error);
    }

    console.log(`[naver-news] ${results.length}건 수집`);
    return results;
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
