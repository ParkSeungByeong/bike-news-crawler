import { Crawler, CrawlResult } from '../types';

// bikelife.kr 도메인이 더 이상 DNS 해석이 안 됨 (2026-04 확인)
// 추후 도메인 복구 시 재활성화

export class BikelifeCrawler implements Crawler {
  source = 'bikelife' as const;

  async crawl(): Promise<CrawlResult[]> {
    console.log(`[bikelife] 비활성화됨 (도메인 접속 불가)`);
    return [];
  }
}
