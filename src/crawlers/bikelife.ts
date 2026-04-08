<<<<<<< HEAD
import { Crawler, CrawlResult } from '../types';
=======
import axios from 'axios';
import * as cheerio from 'cheerio';
import { Crawler, CrawledUrl } from '../types';
>>>>>>> c845a99 (OG 태그 기반으로 크롤러 전면 변경)

// bikelife.kr 도메인이 더 이상 DNS 해석이 안 됨 (2026-04 확인)
// 추후 도메인 복구 시 재활성화

export class BikelifeCrawler implements Crawler {
  source = 'bikelife' as const;

<<<<<<< HEAD
  async crawl(): Promise<CrawlResult[]> {
    console.log(`[bikelife] 비활성화됨 (도메인 접속 불가)`);
    return [];
=======
  async crawl(): Promise<CrawledUrl[]> {
    const results: CrawledUrl[] = [];
    const seenUrls = new Set<string>();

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
          if (seenUrls.has(url)) return;
          seenUrls.add(url);

          const dateText = $(el).find('.date, time, .post-date').first().text().trim();

          results.push({
            source: this.source,
            url,
            fallbackTitle: title,
            publishedAt: dateText || undefined,
          });
        });

        await delay(2000);
      }
    } catch (error) {
      console.error(`[bikelife] 크롤링 실패:`, error instanceof Error ? error.message : error);
    }

    console.log(`[bikelife] ${results.length}건 URL 수집`);
    return results;
>>>>>>> c845a99 (OG 태그 기반으로 크롤러 전면 변경)
  }
}
