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
import { uploadAll, getExistingUrls, getRecentTitles } from './uploader/supabase-uploader';
import { filterByRelevance, filterByTime, filterExistingUrls, filterSimilarTitles } from './article-filter';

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

  for (const crawler of crawlers) {
    try {
      const urls = await crawler.crawl();
      allUrls.push(...urls);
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
  let crawledUrls = await crawl();

  // 1-1단계: 12시간 이내 기사만 필터
  console.log('\n=== 1-1단계: 시간 필터 ===');
  crawledUrls = filterByTime(crawledUrls, 12);

  // 1-2단계: DB 기존 URL 중복 제거
  console.log('\n=== 1-2단계: URL 중복 체크 ===');
  const existingUrls = await getExistingUrls();
  crawledUrls = filterExistingUrls(crawledUrls, existingUrls);

  if (crawledUrls.length === 0) {
    console.log('\n새로운 기사가 없습니다. 종료합니다.');
    return;
  }

  // 2단계: OG 태그 수집 (이미지 폴백 포함)
  console.log('\n=== 2단계: OG 태그 수집 시작 ===');
  let articles = await fetchOgDataForUrls(crawledUrls);
  console.log(`=== OG 태그 수집 완료: ${articles.length}건 ===`);

  // 3단계: QA 필터 — 자전거 무관 기사 제거
  console.log('\n=== 3단계: QA 필터 ===');
  articles = filterByRelevance(articles);

  // 4단계: 제목 유사도 중복 제거
  console.log('\n=== 4단계: 제목 유사도 중복 제거 ===');
  const existingTitles = await getRecentTitles();
  articles = filterSimilarTitles(articles, existingTitles);

  if (articles.length === 0) {
    console.log('\n필터링 후 업로드할 기사가 없습니다. 종료합니다.');
    return;
  }

  // 5단계: Supabase 업로드
  console.log('\n=== 5단계: Supabase 업로드 시작 ===');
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
