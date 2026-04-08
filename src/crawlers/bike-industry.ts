import { Crawler, CrawledUrl } from '../types';

// bikeind.or.kr 도메인이 더 이상 DNS 해석이 안 됨 (2026-04 확인)
// 추후 도메인 복구 시 재활성화

export class BikeIndustryCrawler implements Crawler {
  source = 'bike-industry' as const;

  async crawl(): Promise<CrawledUrl[]> {
    console.log(`[bike-industry] 비활성화됨 (도메인 접속 불가)`);
    return [];
  }
}
