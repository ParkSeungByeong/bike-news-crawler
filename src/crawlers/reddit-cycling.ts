import axios from 'axios';
import { Crawler, CrawlResult } from '../types';

const SUBREDDIT_URL = 'https://www.reddit.com/r/cycling/hot.json';

interface RedditPost {
  data: {
    title: string;
    selftext: string;
    url: string;
    permalink: string;
    thumbnail: string;
    created_utc: number;
    link_flair_text?: string;
  };
}

export class RedditCyclingCrawler implements Crawler {
  source = 'reddit-cycling' as const;

  async crawl(): Promise<CrawlResult[]> {
    const results: CrawlResult[] = [];

    try {
      const { data } = await axios.get(SUBREDDIT_URL, {
        params: { limit: 50 },
        headers: { 'User-Agent': 'bike-news-crawler/1.0' },
        timeout: 15000,
      });

      const posts: RedditPost[] = data?.data?.children || [];

      for (const post of posts) {
        const { title, selftext, permalink, thumbnail, created_utc } = post.data;
        const url = `https://www.reddit.com${permalink}`;

        if (!title) continue;

        results.push({
          source: this.source,
          title,
          content: selftext || title,
          url,
          thumbnailUrl: thumbnail && thumbnail.startsWith('http') ? thumbnail : undefined,
          publishedAt: new Date(created_utc * 1000).toISOString(),
          crawledAt: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error(`[reddit-cycling] 크롤링 실패:`, error instanceof Error ? error.message : error);
    }

    console.log(`[reddit-cycling] ${results.length}건 수집`);
    return results;
  }
}
