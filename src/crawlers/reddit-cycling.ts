import axios from 'axios';
import { Crawler, CrawledUrl } from '../types';

const SUBREDDIT_URL = 'https://www.reddit.com/r/cycling/hot.json';

interface RedditPost {
  data: {
    title: string;
    url: string;
    permalink: string;
    created_utc: number;
  };
}

export class RedditCyclingCrawler implements Crawler {
  source = 'reddit-cycling' as const;

  async crawl(): Promise<CrawledUrl[]> {
    const results: CrawledUrl[] = [];

    try {
      const { data } = await axios.get(SUBREDDIT_URL, {
        params: { limit: 50 },
        headers: { 'User-Agent': 'bike-news-crawler/1.0' },
        timeout: 15000,
      });

      const posts: RedditPost[] = data?.data?.children || [];

      for (const post of posts) {
        const { title, permalink, created_utc } = post.data;
        const url = `https://www.reddit.com${permalink}`;

        if (!title) continue;

        results.push({
          source: this.source,
          url,
          fallbackTitle: title,
          publishedAt: new Date(created_utc * 1000).toISOString(),
        });
      }
    } catch (error) {
      console.error(`[reddit-cycling] 크롤링 실패:`, error instanceof Error ? error.message : error);
    }

    console.log(`[reddit-cycling] ${results.length}건 URL 수집`);
    return results;
  }
}
