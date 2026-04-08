<<<<<<< HEAD
import { Crawler, CrawlResult } from '../types';
=======
import axios from 'axios';
import * as cheerio from 'cheerio';
import { Crawler, CrawledUrl } from '../types';
>>>>>>> c845a99 (OG 태그 기반으로 크롤러 전면 변경)

// bikeind.or.kr 도메인이 더 이상 DNS 해석이 안 됨 (2026-04 확인)
// 추후 도메인 복구 시 재활성화

export class BikeIndustryCrawler implements Crawler {
  source = 'bike-industry' as const;

<<<<<<< HEAD
  async crawl(): Promise<CrawlResult[]> {
    console.log(`[bike-industry] 비활성화됨 (도메인 접속 불가)`);
    return [];
=======
  async crawl(): Promise<CrawledUrl[]> {
    const results: CrawledUrl[] = [];
    const seenUrls = new Set<string>();

    try {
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
            if (seenUrls.has(url)) return;
            seenUrls.add(url);

            const dateText = $(el).find('td.td_date, .date, .datetime').first().text().trim();

            results.push({
              source: this.source,
              url,
              fallbackTitle: title,
              publishedAt: dateText || undefined,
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

    console.log(`[bike-industry] ${results.length}건 URL 수집`);
    return results;
>>>>>>> c845a99 (OG 태그 기반으로 크롤러 전면 변경)
  }
}
