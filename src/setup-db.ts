/**
 * DB 마이그레이션 스크립트
 *
 * 현재 환경에서 직접 DB 연결이 불가능한 경우,
 * 아래 SQL을 Supabase Dashboard > SQL Editor에서 직접 실행하세요.
 *
 * 실행 방법 (DB 직접 연결 가능 시):
 *   npx tsx src/setup-db.ts
 */

import 'dotenv/config';
import { Client } from 'pg';

const MIGRATION_SQL = `
-- 기존 테이블 삭제 후 새 스키마로 재생성
DROP TABLE IF EXISTS news_articles CASCADE;

CREATE TABLE news_articles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  url TEXT UNIQUE NOT NULL,
  thumbnail_url TEXT,
  source TEXT NOT NULL,
  category TEXT DEFAULT 'news',
  published_at TIMESTAMPTZ,
  tags TEXT[],
  collected_at TIMESTAMPTZ DEFAULT NOW(),
  is_valid BOOLEAN DEFAULT true
);

ALTER TABLE news_articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read news" ON news_articles
  FOR SELECT USING (true);

CREATE POLICY "Service role can manage news" ON news_articles
  FOR ALL USING (true);
`;

async function setupDatabase() {
  console.log('=== DB 마이그레이션 SQL ===');
  console.log(MIGRATION_SQL);

  const client = new Client({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: { rejectUnauthorized: false },
  });

  try {
    await client.connect();
    console.log('DB 연결 성공');
    await client.query(MIGRATION_SQL);
    console.log('=== DB 설정 완료 ===');
  } catch (error) {
    console.error('DB 연결 실패:', error instanceof Error ? error.message : error);
    console.log('\n위 SQL을 Supabase Dashboard SQL Editor에서 직접 실행하세요.');
  } finally {
    await client.end().catch(() => {});
  }
}

setupDatabase();
