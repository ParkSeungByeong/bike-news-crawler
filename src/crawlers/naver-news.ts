import axios from 'axios';
import * as cheerio from 'cheerio';
import { Crawler, CrawlResult } from '../types';

// 네이버 뉴스 검색이 CSR로 전환되어 Google News RSS를 사용
const GOOGLE_NEWS_RSS = 'https://news.google.com/rss/search';
const KEYWORDS = ['자전거', '사이클링', '자전거 안전', '자전거 대회', '전기자전거'];

export class NaverNewsCrawler implements Crawler {
  source = 'naver-news' as const;

  async crawl(): Promise<CrawlResult[]> {
    const results: CrawlResult[] = [];
    const seenTitles = new Set<string>();

    try {
      for (const keyword of KEYWORDS) {
        const { data } = await axios.get(GOOGLE_NEWS_RSS, {
          params: {
            q: keyword,
            hl: 'ko',
            gl: 'KR',
            ceid: 'KR:ko',
          },
          headers: { 'User-Agent': 'bike-news-crawler/1.0' },
          timeout: 15000,
        });

        const $ = cheerio.load(data, { xmlMode: true });

        $('item').each((_, el) => {
          const rawTitle = $(el).find('title').text().trim();
          // 제목에서 " - 출처" 패턴 분리
          const titleMatch = rawTitle.match(/^(.+?)\s*-\s*([^-]+)$/);
          const title = titleMatch ? titleMatch[1].trim() : rawTitle;
          const sourceName = titleMatch ? titleMatch[2].trim() : '';

          if (!title || seenTitles.has(title)) return;
          seenTitles.add(title);

          const url = $(el).find('link').text().trim();
          const pubDate = $(el).find('pubDate').text().trim();

          // description에서 본문 추출
          const descHtml = $(el).find('description').text();
          const desc$ = cheerio.load(descHtml);
          const content = desc$('a').first().text().trim() || title;

          results.push({
            source: this.source,
            title: sourceName ? `${title} (${sourceName})` : title,
            content,
            url,
            publishedAt: pubDate ? new Date(pubDate).toISOString() : undefined,
            crawledAt: new Date().toISOString(),
          });
        });

        await delay(1000);
      }
    } catch (error) {
      console.error(`[naver-news] 크롤링 실패:`, error instanceof Error ? error.message : error);
    }

    console.log(`[naver-news] ${results.length}건 수집 (Google News RSS)`);
    return results;
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
