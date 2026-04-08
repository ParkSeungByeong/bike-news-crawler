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
<<<<<<< HEAD
      const { data } = await axios.get(`${BASE_URL}/news/content_new_list.php`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
        timeout: 15000,
      });

      const $ = cheerio.load(data);
      const seenUrls = new Set<string>();

      // 메인 기사 영역: 18px 제목 + 14px 본문 요약 패턴
      $('a[href*="/article/read.php?num="]').each((_, el) => {
        const href = $(el).attr('href') || '';
        const url = href.startsWith('http') ? href : `${BASE_URL}${href}`;

        if (seenUrls.has(url)) return;

        const text = $(el).text().trim();
        if (!text || text.length < 5) return;

        // 날짜 패턴이면 건너뜀
        if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return;
        // "+" 접두사 제거
        const cleanText = text.replace(/^\+\s*/, '').replace(/^▷\s*/, '');
        if (!cleanText) return;

        // 제목인지 본문인지 구분: <b> 태그가 있으면 제목
        const isBold = $(el).find('b').length > 0;
        const parentFontSize = $(el).parent().attr('style') || '';

        if (parentFontSize.includes('18px') || isBold) {
          // 제목 기사
          seenUrls.add(url);

          // 같은 num의 이미지 찾기
          const num = href.match(/num=(\d+)/)?.[1];
          let thumbnailUrl: string | undefined;
          let content = cleanText;
          let dateText: string | undefined;

          if (num) {
            // 이미지 찾기
            const img = $(`a[href*="num=${num}"] img`).first();
            if (img.length) {
              const src = img.attr('src');
              thumbnailUrl = src?.startsWith('http') ? src : src ? `${BASE_URL}${src}` : undefined;
            }

            // 본문 요약 찾기 (14px, color: #B0B0B0)
            $(`a[href*="num=${num}"]`).each((_, aEl) => {
              const style = $(aEl).parent().attr('style') || '';
              if (style.includes('#B0B0B0') || style.includes('14px')) {
                const desc = $(aEl).text().trim();
                if (desc && desc.length > 10) content = desc;
              }
              // 날짜 찾기
              const aText = $(aEl).text().trim();
              if (/^\d{4}-\d{2}-\d{2}$/.test(aText)) {
                dateText = aText;
              }
            });
          }

          results.push({
            source: this.source,
            title: cleanText,
            content,
            url,
            thumbnailUrl,
            publishedAt: dateText || undefined,
            crawledAt: new Date().toISOString(),
          });
        }
      });
=======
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
>>>>>>> c845a99 (OG 태그 기반으로 크롤러 전면 변경)
    } catch (error) {
      console.error(`[bikemagazine] 크롤링 실패:`, error instanceof Error ? error.message : error);
    }

    console.log(`[bikemagazine] ${results.length}건 URL 수집`);
    return results;
  }
}
