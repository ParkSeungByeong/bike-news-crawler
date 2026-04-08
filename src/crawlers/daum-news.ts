import axios from 'axios';
import * as cheerio from 'cheerio';
import { Crawler, CrawlResult } from '../types';

const SEARCH_URL = 'https://search.daum.net/search';
const KEYWORDS = ['자전거', '사이클링', '라이딩', '자전거 뉴스', '자전거 행사'];

export class DaumNewsCrawler implements Crawler {
  source = 'daum-news' as const;

  async crawl(): Promise<CrawlResult[]> {
    const results: CrawlResult[] = [];
    const seenUrls = new Set<string>();

    try {
      for (const keyword of KEYWORDS) {
        const { data } = await axios.get(SEARCH_URL, {
          params: {
            w: 'news',
            q: keyword,
            sort: 'recency',
          },
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
          timeout: 15000,
        });

        const $ = cheerio.load(data);

        $('.cont_thumb, .wrap_cont, .c-item-doc').each((_, el) => {
          const titleEl = $(el).find('a.tit_main, a.f_link_b, .tit-g a').first();
          const title = titleEl.text().trim();
          const url = titleEl.attr('href') || '';

          if (!title || !url || seenUrls.has(url)) return;
          seenUrls.add(url);

          const content = $(el).find('.desc, .f_eb, .desc-g').first().text().trim();
          const thumbnailUrl = $(el).find('img').first().attr('src') || undefined;
          const dateText = $(el).find('.date, .txt_info, .sub-txt').first().text().trim();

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
      console.error(`[daum-news] 크롤링 실패:`, error instanceof Error ? error.message : error);
    }

    console.log(`[daum-news] ${results.length}건 수집`);
    return results;
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
