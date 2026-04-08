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

export type CrawlSource =
  | 'bikelife'
  | 'bikemagazine'
  | 'naver-news'
  | 'daum-news'
  | 'bike-go-kr'
  | 'bike-industry'
  | 'reddit-cycling';

export interface CrawlResult {
  source: CrawlSource;
  title: string;
  content: string;
  url: string;
  thumbnailUrl?: string;
  publishedAt?: string;
  crawledAt: string;
}

export interface ParsedArticle {
  title: string;
  slug: string;
  summary: string;
  content: string;
  thumbnailUrl?: string;
  sourceName: string;
  sourceUrl: string;
  category: NewsCategory;
  tags: string[];
  publishedAt?: string;
}

export interface NewsArticleRow {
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
  crawl(): Promise<CrawlResult[]>;
}
