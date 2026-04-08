import axios from 'axios';
import * as cheerio from 'cheerio';
import { Crawler, CrawledUrl } from '../types';

const SEARCH_URL = 'https://search.daum.net/search';
const KEYWORDS = ['자전거', '사이클링', '라이딩', '자전거 뉴스', '자전거 행사'];

export class DaumNewsCrawler implements Crawler {
  source = 'daum-news' as const;

  async crawl(): Promise<CrawledUrl[]> {
    const results: CrawledUrl[] = [];
    const seenUrls = new Set<string>();

    try {
      for (const keyword of KEYWORDS) {
        const { data } = await axios.get(SEARCH_URL, {
          params: {
            w: 'news',
            q: keyword,
            sort: 'recency',
          },
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
          timeout: 15000,
        });

        const $ = cheerio.load(data);

<<<<<<< HEAD
        // 뉴스 아이템: .item-title 안에 제목/링크
        $('.item-title').each((idx, el) => {
          const titleEl = $(el).find('a').first();
=======
        // 2024+ 다음 뉴스 검색 셀렉터
        $('li[data-docid], .c-list-basic > li').each((_, el) => {
          const titleEl = $(el).find('.tit-g a, .item-title a').first();
>>>>>>> c845a99 (OG 태그 기반으로 크롤러 전면 변경)
          const title = titleEl.text().trim();
          const url = titleEl.attr('href') || '';

          if (!title || !url || seenUrls.has(url)) return;
          seenUrls.add(url);

<<<<<<< HEAD
          // 본문 요약: 같은 뉴스 아이템의 형제 .conts-desc 또는 .item-contents
          const parent = $(el).parent();
          const content = parent.find('.conts-desc a').first().text().trim();

          // 썸네일
          const thumbnailUrl = parent.find('.item-thumb img').first().attr('src')
            || parent.find('.thumb_bf img').first().attr('data-original-src')
            || undefined;

          // 출처 정보
          const infoText = parent.find('.item-writer .tit_item').first().text().trim();
=======
          const dateText = $(el).find('.txt_info, .sub-txt').first().text().trim();
>>>>>>> c845a99 (OG 태그 기반으로 크롤러 전면 변경)

          results.push({
            source: this.source,
            url,
<<<<<<< HEAD
            thumbnailUrl,
            publishedAt: infoText || undefined,
            crawledAt: new Date().toISOString(),
=======
            fallbackTitle: title,
            publishedAt: dateText || undefined,
>>>>>>> c845a99 (OG 태그 기반으로 크롤러 전면 변경)
          });
        });

        await delay(2000);
      }
    } catch (error) {
      console.error(`[daum-news] 크롤링 실패:`, error instanceof Error ? error.message : error);
    }

    console.log(`[daum-news] ${results.length}건 URL 수집`);
    return results;
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
