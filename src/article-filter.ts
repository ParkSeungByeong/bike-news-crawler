import { CrawledUrl, NewsArticle } from './types';

// 자전거 관련 키워드 목록
const BIKE_KEYWORDS = [
  // 한국어
  '자전거', '사이클', '라이딩', '바이크', '페달', '자전거길',
  '자전거도로', '사이클링', '로드바이크', 'mtb', '전기자전거',
  '따릉이', '공유자전거', '자출', '자린이', '클릿', '안장',
  '헬멧', '라이더', '그란폰도', '투르', '피팅', '즈위프트',
  '트레이너', '인도어', '그래블', '핸들바', '디레일러', '변속기',
  '타이어', '프레임', '휠셋', '코스', '종주', '두발',
  // English
  'cycling', 'bicycle', 'bike', 'ride', 'pedal', 'cyclist',
  'velodrome', 'peloton', 'tour de', 'giro', 'vuelta',
  'e-bike', 'ebike', 'road bike', 'mountain bike', 'gravel',
  'zwift', 'shimano', 'sram', 'campagnolo',
];

/** 자전거 관련도 체크 — 제목+설명에 키워드가 하나라도 있으면 관련 기사 */
export function isRelevantArticle(title: string, description: string): boolean {
  const text = `${title} ${description}`.toLowerCase();
  return BIKE_KEYWORDS.some((kw) => text.includes(kw));
}

/** QA 필터: 자전거 무관 기사 제거 */
export function filterByRelevance(articles: NewsArticle[]): NewsArticle[] {
  const before = articles.length;
  const filtered = articles.filter((a) => isRelevantArticle(a.title, a.summary));
  const removed = before - filtered.length;
  if (removed > 0) {
    console.log(`[qa-filter] 자전거 무관 기사 ${removed}건 제거 (${before}건 → ${filtered.length}건)`);
  }
  return filtered;
}

/** 12시간 이내 기사만 필터 (publishedAt이 없는 경우 유지) */
export function filterByTime(urls: CrawledUrl[], hours: number = 12): CrawledUrl[] {
  const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
  const before = urls.length;

  const filtered = urls.filter((item) => {
    if (!item.publishedAt) return true; // 날짜 없으면 유지
    const published = new Date(item.publishedAt);
    if (isNaN(published.getTime())) return true; // 파싱 불가면 유지
    return published >= cutoff;
  });

  const removed = before - filtered.length;
  if (removed > 0) {
    console.log(`[time-filter] ${hours}시간 이전 기사 ${removed}건 제거 (${before}건 → ${filtered.length}건)`);
  }
  return filtered;
}

/** URL 기반 중복 제거 (이미 DB에 있는 URL 스킵) */
export function filterExistingUrls(urls: CrawledUrl[], existingUrls: Set<string>): CrawledUrl[] {
  const before = urls.length;
  const filtered = urls.filter((item) => !existingUrls.has(item.url));
  const removed = before - filtered.length;
  if (removed > 0) {
    console.log(`[dedup] DB 중복 URL ${removed}건 스킵 (${before}건 → ${filtered.length}건)`);
  }
  return filtered;
}

/** 두 문자열의 유사도 (Dice coefficient, bigram 기반) */
function bigramSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;

  const aBigrams = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bigram = a.substring(i, i + 2);
    aBigrams.set(bigram, (aBigrams.get(bigram) || 0) + 1);
  }

  let intersect = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bigram = b.substring(i, i + 2);
    const count = aBigrams.get(bigram) || 0;
    if (count > 0) {
      aBigrams.set(bigram, count - 1);
      intersect++;
    }
  }

  return (2 * intersect) / (a.length - 1 + b.length - 1);
}

/** 제목 유사도 기반 중복 제거 (80% 이상 유사하면 중복) */
export function filterSimilarTitles(
  articles: NewsArticle[],
  existingTitles: string[],
  threshold: number = 0.8,
): NewsArticle[] {
  const before = articles.length;
  const kept: NewsArticle[] = [];
  // 기존 DB 제목 + 현재 배치에서 이미 유지된 제목
  const allTitles = existingTitles.map((t) => t.toLowerCase().trim());

  for (const article of articles) {
    const normalizedTitle = article.title.toLowerCase().trim();
    const isDuplicate = allTitles.some(
      (existing) => bigramSimilarity(normalizedTitle, existing) >= threshold,
    );

    if (!isDuplicate) {
      kept.push(article);
      allTitles.push(normalizedTitle);
    }
  }

  const removed = before - kept.length;
  if (removed > 0) {
    console.log(`[dedup] 유사 제목 ${removed}건 제거 (${before}건 → ${kept.length}건)`);
  }
  return kept;
}
