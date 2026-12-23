import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const repoRoot = new URL('../../../../', import.meta.url);
const readSeed = <T>(name: string) =>
  JSON.parse(readFileSync(new URL(`server/prisma/seed/data/${name}`, repoRoot), 'utf8')) as T;

interface ArticleSeed {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  specialtyName: string;
  readingMinutes: number;
  isFeatured: boolean;
  publishedAt: string;
}

const articles = readSeed<ArticleSeed[]>('articles.json');
const specialtyNames = readSeed<{ name: string }[]>('specialties.json').map((item) => item.name);

describe('dữ liệu mẫu bài viết', () => {
  it('có từ 10 bài, slug không trùng, có bài nổi bật', () => {
    expect(articles.length).toBeGreaterThanOrEqual(10);
    expect(new Set(articles.map((item) => item.slug)).size).toBe(articles.length);
    expect(articles.some((item) => item.isFeatured)).toBe(true);
  });

  it('rải đủ 6 chuyên khoa', () => {
    expect(new Set(articles.map((item) => item.specialtyName))).toEqual(new Set(specialtyNames));
  });

  it.each(articles)('bài $slug đủ nội dung và có ảnh bìa', (article) => {
    expect(article.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(article.title).not.toContain('[Mẫu]');
    expect(article.excerpt.length).toBeGreaterThan(40);
    expect(article.content.length).toBeGreaterThan(200);
    // Giao diện tự thêm chữ ký và câu lưu ý, nội dung không lặp lại.
    expect(article.content).not.toContain('Nội dung chỉ để tham khảo');
    expect(article.readingMinutes).toBeGreaterThan(0);
    expect(Number.isNaN(Date.parse(article.publishedAt))).toBe(false);
    expect(article.coverImageUrl).toMatch(/^\/images\/articles\/[a-z0-9-]+\.jpg$/);
    expect(
      existsSync(fileURLToPath(new URL(`client/public${article.coverImageUrl}`, repoRoot))),
    ).toBe(true);
  });
});
