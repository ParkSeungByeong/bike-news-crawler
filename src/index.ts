import 'dotenv/config';
import * as fs from 'fs';
import * as path from 'path';
import { CrawledUrl } from './types';
import { BikelifeCrawler } from './crawlers/bikelife';
import { BikemagazineCrawler } from './crawlers/bikemagazine';
import { NaverNewsCrawler } from './crawlers/naver-news';
import { DaumNewsCrawler } from './crawlers/daum-news';
import { BikeGoKrCrawler } from './crawlers/bike-go-kr';
import { BikeIndustryCrawler } from './crawlers/bike-industry';
import { RedditCyclingCrawler } from './crawlers/reddit-cycling';
import { fetchOgDataForUrls } from './og-fetcher';
import { uploadAll } from './uploader/supabase-uploader';

const DATA_DIR = path.join(__dirname, '..', 'data');
const RESULTS_FILE = path.join(DATA_DIR, 'crawl-results.json');

const crawlers = [
  new BikelifeCrawler(),
  new BikemagazineCrawler(),
  new NaverNewsCrawler(),
  new DaumNewsCrawler(),
  new BikeGoKrCrawler(),
  new BikeIndustryCrawler(),
  new RedditCyclingCrawler(),
];

async function crawl(): Promise<CrawledUrl[]> {
  console.log('=== 1단계: URL 수집 시작 ===');
  const allUrls: CrawledUrl[] = [];

  const MAX_PER_SOURCE = 5;

  for (const crawler of crawlers) {
    try {
      const urls = await crawler.crawl();
      const limited = urls.slice(0, MAX_PER_SOURCE);
      console.log(`[${crawler.source}] ${urls.length}건 수집 → ${limited.length}건 제한`);
      allUrls.push(...limited);
    } catch (error) {
      console.error(`[${crawler.source}] 크롤러 실패:`, error instanceof Error ? error.message : error);
    }
  }

  // URL 중복 제거
  const seenUrls = new Set<string>();
  const uniqueUrls = allUrls.filter((item) => {
    if (seenUrls.has(item.url)) return false;
    seenUrls.add(item.url);
    return true;
  });

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(RESULTS_FILE, JSON.stringify(uniqueUrls, null, 2), 'utf-8');

  console.log(`=== URL 수집 완료: 총 ${uniqueUrls.length}건 (중복 제거: ${allUrls.length - uniqueUrls.length}건) ===`);
  return uniqueUrls;
}

async function run() {
  console.log('========================================');
  console.log('  Bike News Crawler - OG 태그 기반');
  console.log('========================================');

  // 1단계: URL 수집
  const crawledUrls = await crawl();

  // 2단계: OG 태그 수집
  console.log('\n=== 2단계: OG 태그 수집 시작 ===');
  const articles = await fetchOgDataForUrls(crawledUrls);
  console.log(`=== OG 태그 수집 완료: ${articles.length}건 ===`);

  // 3단계: Supabase 업로드
  console.log('\n=== 3단계: Supabase 업로드 시작 ===');
  const stats = await uploadAll(articles);

  console.log('\n========================================');
  console.log(`  완료: ${stats.success}건 업로드 성공, ${stats.failed}건 실패`);
  console.log('========================================');
}

const command = process.argv[2] || 'run';

switch (command) {
  case 'crawl':
    crawl();
    break;
  case 'run':
    run();
    break;
  default:
    console.log('사용법: tsx src/index.ts [crawl|run]');
}
