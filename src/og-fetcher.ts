import axios from 'axios';
import * as cheerio from 'cheerio';
import { CrawledUrl, OgData, NewsArticle, CrawlSource, NewsCategory } from './types';

const CATEGORY_KEYWORDS: Record<NewsCategory, string[]> = {
  gear: ['장비', '용품', '헬멧', '프레임', '휠', '타이어', '페달', '안장', 'gear', 'equipment', 'review', '리뷰', '신제품'],
  safety: ['안전', '사고', '법규', '교통', '보호', '규정', 'safety', 'accident', 'law', '단속'],
  event: ['대회', '행사', '축제', '이벤트', 'event', 'festival', 'race', '그란폰도', '투르', '챌린지'],
  race: ['레이스', '경주', 'UCI', '투르 드', 'Tour de', 'Giro', 'Vuelta', '올림픽', '세계선수권'],
  community: ['동호회', '모임', '커뮤니티', '함께', 'community', 'club', 'group', '라이딩 모임'],
  tip: ['팁', '방법', '노하우', '가이드', 'tip', 'how to', 'guide', '초보', '입문', '정비'],
  tips: ['팁', '방법', '노하우'],
  route: ['코스', '경로', '자전거길', '라이딩 코스', 'route', 'trail', '길', '종주'],
  product: ['제품', '출시', '가격', 'product', 'launch', '판매'],
  general: [],
};

const TAG_KEYWORDS = [
  '자전거', '사이클', '라이딩', 'MTB', '로드바이크', '그래블', '전기자전거', 'e-bike',
  '한강', '자전거길', '투어', '피팅', '정비', '헬멧', '클릿', '인도어',
  '즈위프트', 'Zwift', '트레이너', '출퇴근', '자출', '따릉이', '공유자전거',
  'cycling', 'bicycle', 'bike', 'gravel', 'road bike', 'mountain bike',
];

const SOURCE_NAMES: Record<CrawlSource, string> = {
  bikelife: '자전거생활',
  bikemagazine: '바이크매거진',
  'naver-news': '네이버 뉴스',
  'daum-news': '다음 뉴스',
  'bike-go-kr': '자전거행복나눔',
  'bike-industry': '한국자전거산업진흥원',
  'reddit-cycling': 'Reddit r/cycling',
};

/** URL에서 OG 태그를 파싱한다 */
async function fetchOgTags(url: string): Promise<(OgData & { publishedAt?: string }) | null> {
  try {
    const { data } = await axios.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      timeout: 10000,
      maxRedirects: 5,
    });

    const $ = cheerio.load(data);

    const ogTitle = $('meta[property="og:title"]').attr('content')?.trim();
    const ogDesc = $('meta[property="og:description"]').attr('content')?.trim();
    const ogImage = $('meta[property="og:image"]').attr('content')?.trim();
    const ogSiteName = $('meta[property="og:site_name"]').attr('content')?.trim();

    // OG 태그 없으면 HTML 폴백
    const title = ogTitle || $('title').text().trim();
    const description = ogDesc || $('meta[name="description"]').attr('content')?.trim() || '';

    if (!title) return null;

    // published_at 추출 (우선순위대로 시도)
    const publishedAt = extractPublishedAt($);

    return {
      title,
      description,
      imageUrl: ogImage || undefined,
      siteName: ogSiteName || undefined,
      publishedAt,
    };
  } catch {
    return null;
  }
}

/** HTML에서 기사 게시 시간을 추출 */
function extractPublishedAt($: cheerio.CheerioAPI): string | undefined {
  const candidates = [
    $('meta[property="og:article:published_time"]').attr('content'),
    $('meta[property="article:published_time"]').attr('content'),
    $('meta[name="article:published_time"]').attr('content'),
    $('meta[name="date"]').attr('content'),
    $('meta[name="pubdate"]').attr('content'),
    $('meta[name="Date"]').attr('content'),
    $('meta[name="publish_date"]').attr('content'),
    $('meta[property="article:modified_time"]').attr('content'),
    $('time[datetime]').first().attr('datetime'),
  ];

  for (const raw of candidates) {
    if (!raw) continue;
    const trimmed = raw.trim();
    if (trimmed && isValidDate(trimmed)) {
      // 정규화: 파싱 가능하면 ISO로 변환
      const parsed = new Date(trimmed);
      if (!isNaN(parsed.getTime())) {
        return parsed.toISOString();
      }
      return trimmed;
    }
  }
  return undefined;
}

function detectCategory(title: string, description: string): NewsCategory {
  const text = `${title} ${description}`.toLowerCase();
  let bestCategory: NewsCategory = 'general';
  let bestScore = 0;

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.length === 0) continue;
    const score = keywords.filter((kw) => text.includes(kw.toLowerCase())).length;
    if (score > bestScore) {
      bestScore = score;
      bestCategory = category as NewsCategory;
    }
  }

  return bestCategory;
}

function extractTags(title: string, description: string): string[] {
  const text = `${title} ${description}`.toLowerCase();
  const matched = TAG_KEYWORDS.filter((tag) => text.includes(tag.toLowerCase()));
  return [...new Set(matched)].slice(0, 10);
}

function slugify(text: string): string {
  const timestamp = Date.now().toString(36);
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9가-힣\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .substring(0, 80)
    .replace(/^-|-$/g, '');
  return `${slug}-${timestamp}`;
}

/** CrawledUrl 배열에서 OG 태그를 가져와 NewsArticle 배열로 변환 */
export async function fetchOgDataForUrls(crawledUrls: CrawledUrl[]): Promise<NewsArticle[]> {
  const articles: NewsArticle[] = [];
  let success = 0;
  let failed = 0;

  for (const item of crawledUrls) {
    const og = await fetchOgTags(item.url);

    if (!og) {
      // OG 실패 시 폴백 제목이라도 있으면 사용
      if (item.fallbackTitle) {
        const pubAt = isValidDate(item.publishedAt) ? item.publishedAt : undefined;
        articles.push({
          title: item.fallbackTitle,
          slug: slugify(item.fallbackTitle),
          summary: item.fallbackTitle,
          content: item.fallbackTitle,
          source_name: SOURCE_NAMES[item.source],
          source_url: item.url,
          category: detectCategory(item.fallbackTitle, ''),
          tags: extractTags(item.fallbackTitle, ''),
          is_published: true,
          published_at: pubAt,
          view_count: 0,
        });
        failed++;
      } else {
        failed++;
      }
      continue;
    }

    const title = og.title;
    const description = og.description;

    // published_at: OG 태그에서 추출한 값 > 크롤러 수집 값 > undefined(null)
    const pubAt = og.publishedAt
      || (isValidDate(item.publishedAt) ? item.publishedAt : undefined);

    articles.push({
      title,
      slug: slugify(title),
      summary: description || title,
      content: description || title,
      thumbnail_url: og.imageUrl,
      source_name: og.siteName || SOURCE_NAMES[item.source],
      source_url: item.url,
      category: detectCategory(title, description),
      tags: extractTags(title, description),
      is_published: true,
      published_at: pubAt,
      view_count: 0,
    });
    success++;

    // Rate limiting
    await delay(500);
  }

  console.log(`[og-fetcher] OG 태그 수집 완료: ${success}건 성공, ${failed}건 실패`);
  return articles;
}

/** publishedAt 값이 유효한 날짜인지 검증 */
function isValidDate(value: string | undefined): boolean {
  if (!value) return false;
  // ISO 형식이면 OK
  if (!isNaN(Date.parse(value))) return true;
  // 숫자+날짜 구분자가 포함된 패턴 (2024-01-01, 2024.01.01 등)
  if (/\d{4}[-./]\d{1,2}[-./]\d{1,2}/.test(value)) return true;
  return false;
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
