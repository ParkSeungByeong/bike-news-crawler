# Bike News Crawler - Claude 규칙

## 절대 규칙 (MUST FOLLOW)

### Git 커밋/푸시 규칙
- 모든 파일 변경 후 반드시 git add -A → git commit → git push origin main
- 커밋 없이 다음 작업으로 넘어가지 않는다
- git push를 절대 빠뜨리지 않는다
- main에 push하지 않고 세션을 끝내지 않는다

### 보안 규칙
- .env 파일은 절대 커밋하지 않음

## 프로젝트 개요
한국 자전거 관련 뉴스/소식을 웹에서 자동 크롤링해서 Supabase news_articles 테이블에 업로드하는 프로젝트.

## 기술 스택
- Node.js + TypeScript
- Cheerio (HTML 파싱)
- Axios (HTTP 요청)
- Supabase JS Client

## 크롤링 소스
1. bikelife.kr - 자전거생활 매거진
2. bikemagazine.co.kr - 바이크매거진
3. 네이버 뉴스 검색 (자전거, 사이클링, 라이딩)
4. 다음 뉴스 검색
5. bike.go.kr - 자전거행복나눔 공지사항
6. 한국자전거산업진흥원 뉴스
7. Reddit r/cycling (영어)

## 스크립트
- `npm run crawl` - URL 수집
- `npm run run` - 전체 파이프라인 (URL 수집 → OG 태그 파싱 → Supabase 업로드)
- `npm run setup-db` - DB 마이그레이션

## Supabase
- ride-kr 프로젝트와 동일한 DB 사용
- news_articles 테이블에 업로드
- upsert 기준: source_url (중복 방지)
