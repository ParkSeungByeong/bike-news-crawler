import 'dotenv/config';
import * as fs from 'fs';
import * as path from 'path';
import { CrawlResult } from './types';
import { BikelifeCrawler } from './crawlers/bikelife';
import { BikemagazineCrawler } from './crawlers/bikemagazine';
import { NaverNewsCrawler } from './crawlers/naver-news';
import { DaumNewsCrawler } from './crawlers/daum-news';
import { BikeGoKrCrawler } from './crawlers/bike-go-kr';
import { BikeIndustryCrawler } from './crawlers/bike-industry';
import { RedditCyclingCrawler } from './crawlers/reddit-cycling';
import { parseAll } from './parser/article-parser';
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

async function crawl(): Promise<CrawlResult[]> {
  console.log('=== 크롤링 시작 ===');
  const allResults: CrawlResult[] = [];

  for (const crawler of crawlers) {
    try {
      const results = await crawler.crawl();
      allResults.push(...results);
    } catch (error) {
      console.error(`[${crawler.source}] 크롤러 실패:`, error instanceof Error ? error.message : error);
    }
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(RESULTS_FILE, JSON.stringify(allResults, null, 2), 'utf-8');

  console.log(`=== 크롤링 완료: 총 ${allResults.length}건 ===`);
  return allResults;
}

async function parse() {
  console.log('=== 파싱 시작 ===');

  if (!fs.existsSync(RESULTS_FILE)) {
    console.error('crawl-results.json 없음. 먼저 crawl 실행 필요.');
    return null;
  }

  const raw = fs.readFileSync(RESULTS_FILE, 'utf-8');
  const crawlResults: CrawlResult[] = JSON.parse(raw);
  const articles = parseAll(crawlResults);

  console.log(`=== 파싱 완료: ${articles.length}건 ===`);
  return articles;
}

async function upload() {
  console.log('=== 업로드 시작 ===');
  const articles = await parse();
  if (!articles) return;

  const stats = await uploadAll(articles);
  console.log(`=== 업로드 완료: ${stats.success}건 성공, ${stats.failed}건 실패 ===`);
}

async function run() {
  console.log('========================================');
  console.log('  Bike News Crawler - 전체 파이프라인');
  console.log('========================================');

  const crawlResults = await crawl();
  const articles = parseAll(crawlResults);
  const stats = await uploadAll(articles);

  console.log('========================================');
  console.log(`  완료: ${stats.success}건 업로드 성공`);
  console.log('========================================');
}

const command = process.argv[2] || 'run';

switch (command) {
  case 'crawl':
    crawl();
    break;
  case 'parse':
    parse();
    break;
  case 'upload':
    upload();
    break;
  case 'run':
    run();
    break;
  default:
    console.log('사용법: tsx src/index.ts [crawl|parse|upload|run]');
}
