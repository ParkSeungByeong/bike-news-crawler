import axios from 'axios';
import * as cheerio from 'cheerio';
import { Crawler, CrawledUrl } from '../types';

const BASE_URL = 'https://www.bike.go.kr';
const BOARD_KEY = '2008148345526'; // 뉴스/공지 게시판

export class BikeGoKrCrawler implements Crawler {
  source = 'bike-go-kr' as const;

  async crawl(): Promise<CrawledUrl[]> {
    const results: CrawledUrl[] = [];

    try {
<<<<<<< HEAD
      // 공지사항 게시판 key 값들
      const boardKeys = ['2008033864254', '2008148307641', '2008148319606'];

      for (const key of boardKeys) {
        try {
          const { data } = await axios.get(`${BASE_URL}/bbs/list.do`, {
            params: { key },
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
            timeout: 15000,
          });
=======
      const { data } = await axios.get(`${BASE_URL}/bbs/list.do`, {
        params: { key: BOARD_KEY },
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
        timeout: 15000,
      });

      const $ = cheerio.load(data);
>>>>>>> c845a99 (OG 태그 기반으로 크롤러 전면 변경)

      // goView('bbsSn', '') onclick 패턴에서 ID 추출
      $('td.bbsTitle').each((_, el) => {
        const anchor = $(el).find('.viewbox a').first();
        const title = anchor.attr('title')?.trim();
        const onclickSpan = $(el).find('span[onclick*="goView"]').first();
        const onclick = onclickSpan.attr('onclick') || '';
        const match = onclick.match(/goView\('(\d+)'/);

<<<<<<< HEAD
          // 각 행에서 goView 호출 패턴으로 기사 ID 추출
          const viewboxes = $('.viewbox');
          let currentId = '';
          let title = '';
          let dateText = '';
          let fieldIndex = 0;

          viewboxes.each((_, el) => {
            const span = $(el).find('span[onclick*="goView"]').first();
            const onclick = span.attr('onclick') || '';
            const idMatch = onclick.match(/goView\('(\d+)'/);
            const text = $(el).text().trim();

            if (idMatch) {
              const newId = idMatch[1];
              if (newId !== currentId) {
                // 이전 기사 저장
                if (currentId && title) {
                  const url = `${BASE_URL}/bbs/view.do?key=${key}&bbsSn=${currentId}`;
                  results.push({
                    source: this.source,
                    title,
                    content: title,
                    url,
                    publishedAt: dateText || undefined,
                    crawledAt: new Date().toISOString(),
                  });
                }
                currentId = newId;
                title = '';
                dateText = '';
                fieldIndex = 0;
              }
            }

            if (currentId && text) {
              // 날짜 패턴
              if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
                dateText = text;
              }
              // 숫자만 (조회수) 건너뜀
              else if (/^\d+$/.test(text)) {
                // skip
              }
              // 제목
              else if (!title && text.length > 2) {
                title = text;
              }
            }
            fieldIndex++;
          });

          // 마지막 기사 저장
          if (currentId && title) {
            const url = `${BASE_URL}/bbs/view.do?key=${key}&bbsSn=${currentId}`;
            results.push({
              source: this.source,
              title,
              content: title,
              url,
              publishedAt: dateText || undefined,
              crawledAt: new Date().toISOString(),
            });
          }
        } catch {
          // 존재하지 않는 경로는 무시
        }

        await delay(2000);
      }
=======
        if (!title || !match) return;

        const bbsSn = match[1];
        const url = `${BASE_URL}/bbs/view.do?key=${BOARD_KEY}&bbsSn=${bbsSn}`;

        results.push({
          source: this.source,
          url,
          fallbackTitle: title,
        });
      });
>>>>>>> c845a99 (OG 태그 기반으로 크롤러 전면 변경)
    } catch (error) {
      console.error(`[bike-go-kr] 크롤링 실패:`, error instanceof Error ? error.message : error);
    }

    console.log(`[bike-go-kr] ${results.length}건 URL 수집`);
    return results;
  }
}
