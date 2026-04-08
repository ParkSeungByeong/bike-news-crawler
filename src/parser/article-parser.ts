import { CrawlResult, ParsedArticle, NewsCategory, CrawlSource } from '../types';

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

export function parseArticle(result: CrawlResult): ParsedArticle {
  const summary = summarize(result.content, 200);
  const category = detectCategory(result.title, result.content);
  const tags = extractTags(result.title, result.content);
  const slug = slugify(result.title);
  const sourceName = getSourceName(result.source);

  return {
    title: result.title,
    slug,
    summary,
    content: result.content,
    thumbnailUrl: result.thumbnailUrl,
    sourceName,
    sourceUrl: result.url,
    category,
    tags,
    publishedAt: result.publishedAt,
  };
}

export function parseAll(results: CrawlResult[]): ParsedArticle[] {
  const articles = results.map(parseArticle);
  console.log(`[parser] ${results.length}건 → ${articles.length}건 파싱 완료`);
  return articles;
}

function summarize(text: string, maxLength: number): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLength) return cleaned;
  return cleaned.substring(0, maxLength - 3) + '...';
}

function detectCategory(title: string, content: string): NewsCategory {
  const text = `${title} ${content}`.toLowerCase();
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

function extractTags(title: string, content: string): string[] {
  const text = `${title} ${content}`.toLowerCase();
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

function getSourceName(source: CrawlSource): string {
  const names: Record<CrawlSource, string> = {
    bikelife: '자전거생활',
    bikemagazine: '바이크매거진',
    'naver-news': '네이버 뉴스',
    'daum-news': '다음 뉴스',
    'bike-go-kr': '자전거행복나눔',
    'bike-industry': '한국자전거산업진흥원',
    'reddit-cycling': 'Reddit r/cycling',
  };
  return names[source];
}
