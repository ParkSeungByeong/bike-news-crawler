import axios from 'axios';
import * as cheerio from 'cheerio';
import { Crawler, CrawlResult } from '../types';

const BASE_URL = 'https://www.bikelife.kr';

export class BikelifeCrawler implements Crawler {
  source = 'bikelife' as const;

  async crawl(): Promise<CrawlResult[]> {
    const results: CrawlResult[] = [];

    try {
      const sections = ['/news', '/gear', '/riding'];

      for (const section of sections) {
        const { data } = await axios.get(`${BASE_URL}${section}`, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
          timeout: 15000,
        });

        const $ = cheerio.load(data);

        $('article, .article-item, .post-item, .news-item').each((_, el) => {
          const titleEl = $(el).find('h2 a, h3 a, .title a').first();
          const title = titleEl.text().trim();
          const href = titleEl.attr('href');

          if (!title || !href) return;

          const url = href.startsWith('http') ? href : `${BASE_URL}${href}`;
          const content = $(el).find('.excerpt, .summary, p').first().text().trim();
          const thumbnailUrl = $(el).find('img').first().attr('src') || undefined;
          const dateText = $(el).find('.date, time, .post-date').first().text().trim();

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
      console.error(`[bikelife] 크롤링 실패:`, error instanceof Error ? error.message : error);
    }

    console.log(`[bikelife] ${results.length}건 수집`);
    return results;
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
