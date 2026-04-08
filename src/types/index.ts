export type CrawlSource =
  | 'bikelife'
  | 'bikemagazine'
  | 'naver-news'
  | 'daum-news'
  | 'bike-go-kr'
  | 'bike-industry'
  | 'reddit-cycling';

export type NewsCategory =
  | 'race'
  | 'product'
  | 'route'
  | 'event'
  | 'tips'
  | 'general'
  | 'gear'
  | 'safety'
  | 'community'
  | 'tip';

/** 크롤러가 수집하는 URL 정보 */
export interface CrawledUrl {
  source: CrawlSource;
  url: string;
  /** 목록 페이지에서 미리 추출한 제목 (OG 태그 폴백용) */
  fallbackTitle?: string;
  /** 목록 페이지에서 미리 추출한 날짜 */
  publishedAt?: string;
}

/** OG 태그에서 추출한 기사 메타데이터 */
export interface OgData {
  title: string;
  description: string;
  imageUrl?: string;
  siteName?: string;
}

/** 최종 기사 데이터 (DB 업로드용) */
export interface NewsArticle {
  title: string;
  slug: string;
  summary: string;
  content: string;
  thumbnail_url?: string;
  source_name: string;
  source_url: string;
  category: NewsCategory;
  tags: string[];
  is_published: boolean;
  published_at?: string;
  view_count: number;
}

export interface Crawler {
  source: CrawlSource;
  crawl(): Promise<CrawledUrl[]>;
}
