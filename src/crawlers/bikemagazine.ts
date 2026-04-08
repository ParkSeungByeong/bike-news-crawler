import axios from 'axios';
import * as cheerio from 'cheerio';
import { Crawler, CrawlResult } from '../types';

const BASE_URL = 'https://www.bikemagazine.co.kr';

export class BikemagazineCrawler implements Crawler {
  source = 'bikemagazine' as const;

  async crawl(): Promise<CrawlResult[]> {
    const results: CrawlResult[] = [];

    try {
      const sections = ['/news', '/review', '/tech'];

      for (const section of sections) {
        const { data } = await axios.get(`${BASE_URL}${section}`, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
          timeout: 15000,
        });

        const $ = cheerio.load(data);

        $('article, .article-item, .post-item, .board-list tr, .news-item').each((_, el) => {
          const titleEl = $(el).find('h2 a, h3 a, .title a, td.title a').first();
          const title = titleEl.text().trim();
          const href = titleEl.attr('href');

          if (!title || !href) return;

          const url = href.startsWith('http') ? href : `${BASE_URL}${href}`;
          const content = $(el).find('.excerpt, .summary, .desc, p').first().text().trim();
          const thumbnailUrl = $(el).find('img').first().attr('src') || undefined;
          const dateText = $(el).find('.date, time, .post-date, td.date').first().text().trim();

          results.push({
            source: this.source,
            title,
            content: content || title,
            url,
            thumbnailUrl: thumbnailUrl?.startsWith('http') ? thumbnailUrl : thumbnailUrl ? `${BASE_URL}${thumbnailUrl}` : undefined,
            publishedAt: dateText || undefined,
            crawledAt: new Date().toISOString(),
          });
        });

        await delay(2000);
      }
    } catch (error) {
      console.error(`[bikemagazine] 크롤링 실패:`, error instanceof Error ? error.message : error);
    }

    console.log(`[bikemagazine] ${results.length}건 수집`);
    return results;
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
