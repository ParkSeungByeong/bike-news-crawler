import axios from 'axios';
import * as cheerio from 'cheerio';
import { Crawler, CrawledUrl } from '../types';

const BASE_URL = 'https://www.bikem.co.kr';

export class BikemagazineCrawler implements Crawler {
  source = 'bikemagazine' as const;

  async crawl(): Promise<CrawledUrl[]> {
    const results: CrawledUrl[] = [];
    const seenUrls = new Set<string>();

    try {
      const sections = [
        '/news/content_new_list.php',
        '/review/content_new_list.php',
        '/tech/content_new_list.php',
      ];

      for (const section of sections) {
        try {
          const { data } = await axios.get(`${BASE_URL}${section}`, {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
            timeout: 15000,
          });

          const $ = cheerio.load(data);

          // 테이블 기반 레이아웃 - article/read.php 링크 추출
          $('a[href*="/article/read.php"]').each((_, el) => {
            const href = $(el).attr('href') || '';
            const boldText = $(el).find('b').text().trim();

            // 제목 링크만 (bold 텍스트가 있는 것)
            if (!boldText || !href) return;

            const url = href.startsWith('http') ? href : `${BASE_URL}${href}`;
            if (seenUrls.has(url)) return;
            seenUrls.add(url);

            results.push({
              source: this.source,
              url,
              fallbackTitle: boldText,
            });
          });
        } catch {
          // 존재하지 않는 섹션은 무시
        }

        await delay(2000);
      }
    } catch (error) {
      console.error(`[bikemagazine] 크롤링 실패:`, error instanceof Error ? error.message : error);
    }

    console.log(`[bikemagazine] ${results.length}건 URL 수집`);
    return results;
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
