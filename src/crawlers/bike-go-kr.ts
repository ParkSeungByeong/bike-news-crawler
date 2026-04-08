import axios from 'axios';
import * as cheerio from 'cheerio';
import { Crawler, CrawlResult } from '../types';

const BASE_URL = 'https://www.bike.go.kr';

export class BikeGoKrCrawler implements Crawler {
  source = 'bike-go-kr' as const;

  async crawl(): Promise<CrawlResult[]> {
    const results: CrawlResult[] = [];

    try {
      // 공지사항/뉴스 게시판
      const paths = ['/notice/list.do', '/news/list.do', '/board/list.do'];

      for (const path of paths) {
        try {
          const { data } = await axios.get(`${BASE_URL}${path}`, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
            timeout: 15000,
          });

          const $ = cheerio.load(data);

          $('table tbody tr, .board-list li, .list-item').each((_, el) => {
            const titleEl = $(el).find('td.title a, .title a, a.subject').first();
            const title = titleEl.text().trim();
            const href = titleEl.attr('href');

            if (!title || !href) return;

            const url = href.startsWith('http') ? href : `${BASE_URL}${href}`;
            const content = $(el).find('.content, .desc').first().text().trim();
            const dateText = $(el).find('td.date, .date, .regdate').first().text().trim();

            results.push({
              source: this.source,
              title,
              content: content || title,
              url,
              publishedAt: dateText || undefined,
              crawledAt: new Date().toISOString(),
            });
          });
        } catch {
          // 존재하지 않는 경로는 무시
        }

        await delay(2000);
      }
    } catch (error) {
      console.error(`[bike-go-kr] 크롤링 실패:`, error instanceof Error ? error.message : error);
    }

    console.log(`[bike-go-kr] ${results.length}건 수집`);
    return results;
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
