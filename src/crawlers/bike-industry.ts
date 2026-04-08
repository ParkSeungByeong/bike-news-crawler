import axios from 'axios';
import * as cheerio from 'cheerio';
import { Crawler, CrawlResult } from '../types';

const BASE_URL = 'https://www.bikeind.or.kr';

export class BikeIndustryCrawler implements Crawler {
  source = 'bike-industry' as const;

  async crawl(): Promise<CrawlResult[]> {
    const results: CrawlResult[] = [];

    try {
      // 한국자전거산업진흥원 뉴스/공지 게시판
      const paths = ['/bbs/board.php?bo_table=news', '/bbs/board.php?bo_table=notice'];

      for (const path of paths) {
        try {
          const { data } = await axios.get(`${BASE_URL}${path}`, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
            timeout: 15000,
          });

          const $ = cheerio.load(data);

          $('.bo_tbl tbody tr, .list-item, .board-item').each((_, el) => {
            const titleEl = $(el).find('td.td_subject a, .bo_tit a, a.subject').first();
            const title = titleEl.text().trim().replace(/\s+/g, ' ');
            const href = titleEl.attr('href');

            if (!title || !href) return;

            const url = href.startsWith('http') ? href : `${BASE_URL}${href}`;
            const dateText = $(el).find('td.td_date, .date, .datetime').first().text().trim();

            results.push({
              source: this.source,
              title,
              content: title,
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
      console.error(`[bike-industry] 크롤링 실패:`, error instanceof Error ? error.message : error);
    }

    console.log(`[bike-industry] ${results.length}건 수집`);
    return results;
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
