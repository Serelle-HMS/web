import type { Specialty } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { prisma } from '../../lib/prisma.js';
import { api, expectApiError } from '../../test/api.js';
import { createDoctor, createSpecialty } from '../../test/factories.js';

let sequence = 0;

function createArticle(
  specialty: Specialty,
  publishedAt: string,
  overrides: { slug?: string; isFeatured?: boolean } = {},
) {
  sequence += 1;
  return prisma.article.create({
    data: {
      slug: overrides.slug ?? `bai-viet-${sequence}`,
      title: `Bài viết ${sequence}`,
      excerpt: `Tóm tắt ${sequence}`,
      content: `Nội dung **Markdown** ${sequence}`,
      coverImageUrl: `/images/articles/bia-${sequence}.jpg`,
      specialtyId: specialty.id,
      readingMinutes: 3,
      isFeatured: overrides.isFeatured ?? false,
      publishedAt: new Date(publishedAt),
    },
  });
}

async function createTwoSpecialties() {
  const digestive = await createSpecialty({ name: 'Tiêu hóa', price: 150_000 });
  const eye = await createSpecialty({ name: 'Mắt', price: 200_000 });
  return { digestive, eye };
}

const slugsOf = (items: { slug: string }[]) => items.map((item) => item.slug);

describe('p18-articles — bài viết sức khỏe', () => {
  describe('GET /api/articles (công khai)', () => {
    it('trả đúng cấu trúc khi chưa đăng nhập, bài mới nhất ở trên', async () => {
      const { digestive, eye } = await createTwoSpecialties();
      const older = await createArticle(digestive, '2026-11-18T01:00:00.000Z', { slug: 'cu' });
      const newer = await createArticle(eye, '2026-11-20T01:00:00.000Z', {
        slug: 'moi',
        isFeatured: true,
      });

      const res = await api().get('/api/articles');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        counts: {
          all: 2,
          bySpecialty: [
            { specialtyId: digestive.id, count: 1 },
            { specialtyId: eye.id, count: 1 },
          ],
        },
        items: [
          {
            id: newer.id,
            slug: 'moi',
            title: newer.title,
            excerpt: newer.excerpt,
            coverImageUrl: newer.coverImageUrl,
            specialty: { id: eye.id, name: 'Mắt' },
            readingMinutes: 3,
            publishedAt: '2026-11-20T01:00:00.000Z',
            isFeatured: true,
          },
          {
            id: older.id,
            slug: 'cu',
            title: older.title,
            excerpt: older.excerpt,
            coverImageUrl: older.coverImageUrl,
            specialty: { id: digestive.id, name: 'Tiêu hóa' },
            readingMinutes: 3,
            publishedAt: '2026-11-18T01:00:00.000Z',
            isFeatured: false,
          },
        ],
      });
    });

    it('lọc theo chuyên khoa nhưng counts vẫn tính trên toàn bộ bài viết', async () => {
      const { digestive, eye } = await createTwoSpecialties();
      await createArticle(digestive, '2026-11-01T01:00:00.000Z', { slug: 'da-day' });
      await createArticle(digestive, '2026-11-02T01:00:00.000Z', { slug: 'ruot' });
      await createArticle(eye, '2026-11-03T01:00:00.000Z', { slug: 'mat' });

      const res = await api().get(`/api/articles?specialtyId=${digestive.id}`);

      expect(res.status).toBe(200);
      expect(slugsOf(res.body.items)).toEqual(['ruot', 'da-day']);
      expect(res.body.counts).toEqual({
        all: 3,
        bySpecialty: [
          { specialtyId: digestive.id, count: 2 },
          { specialtyId: eye.id, count: 1 },
        ],
      });
    });

    it('chuyên khoa không có bài nào thì trả danh sách rỗng', async () => {
      const { digestive, eye } = await createTwoSpecialties();
      await createArticle(digestive, '2026-11-01T01:00:00.000Z');

      for (const id of [eye.id, 999_999]) {
        const res = await api().get(`/api/articles?specialtyId=${id}`);
        expect(res.status).toBe(200);
        expect(res.body.items).toEqual([]);
        expect(res.body.counts.all).toBe(1);
      }
    });

    it('specialtyId bỏ trống thì không lọc', async () => {
      const { digestive } = await createTwoSpecialties();
      await createArticle(digestive, '2026-11-01T01:00:00.000Z');

      const res = await api().get('/api/articles?specialtyId=');

      expect(res.status).toBe(200);
      expect(res.body.items).toHaveLength(1);
    });

    it.each(['abc', '0', '-1', '1.5', '99999999999'])(
      'specialtyId = %s trả 400 VALIDATION_ERROR',
      async (value) => {
        const res = await api().get(`/api/articles?specialtyId=${value}`);

        expectApiError(res, 400, 'VALIDATION_ERROR', ['specialtyId']);
      },
    );

    it('bài của chuyên khoa tạm ngưng vẫn hiện (mục 5.39)', async () => {
      const paused = await createSpecialty({ name: 'Da liễu', isActive: false });
      await createArticle(paused, '2026-11-01T01:00:00.000Z', { slug: 'da' });

      const res = await api().get('/api/articles');

      expect(slugsOf(res.body.items)).toEqual(['da']);
    });
  });

  describe('GET /api/articles/:slug (công khai)', () => {
    it('trả nội dung, giá khoa và các bác sĩ đang nhận khám', async () => {
      const { digestive } = await createTwoSpecialties();
      const { doctor: an } = await createDoctor({
        specialty: digestive,
        fullName: 'Nguyễn Văn An',
        title: 'BS.',
        avatarUrl: '/images/doctors/an.jpg',
      });
      const { doctor: binh } = await createDoctor({
        specialty: digestive,
        fullName: 'Trần Thị Bình',
        title: 'ThS. BS.',
      });
      const { doctor: paused } = await createDoctor({ specialty: digestive });
      await prisma.doctor.update({
        where: { id: paused.id },
        data: { isAcceptingBookings: false },
      });
      const { user: locked } = await createDoctor({ specialty: digestive });
      await prisma.user.update({ where: { id: locked.id }, data: { isActive: false } });
      const article = await createArticle(digestive, '2026-11-28T01:00:00.000Z', {
        slug: 'an-uong',
        isFeatured: true,
      });

      const res = await api().get('/api/articles/an-uong');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        id: article.id,
        slug: 'an-uong',
        title: article.title,
        excerpt: article.excerpt,
        coverImageUrl: article.coverImageUrl,
        readingMinutes: 3,
        publishedAt: '2026-11-28T01:00:00.000Z',
        isFeatured: true,
        content: article.content,
        specialty: {
          id: digestive.id,
          name: 'Tiêu hóa',
          price: 150_000,
          doctors: [
            {
              id: an.id,
              fullName: 'Nguyễn Văn An',
              title: 'BS.',
              avatarUrl: '/images/doctors/an.jpg',
            },
            { id: binh.id, fullName: 'Trần Thị Bình', title: 'ThS. BS.', avatarUrl: null },
          ],
        },
        relatedArticles: [],
      });
    });

    it('chuyên khoa tạm ngưng thì không mời đặt bác sĩ nào', async () => {
      const paused = await createSpecialty({ name: 'Da liễu', isActive: false });
      await createDoctor({ specialty: paused });
      await createArticle(paused, '2026-11-01T01:00:00.000Z', { slug: 'da' });

      const res = await api().get('/api/articles/da');

      expect(res.status).toBe(200);
      expect(res.body.specialty.doctors).toEqual([]);
    });

    it('bài liên quan lấy cùng chuyên khoa trước rồi bù bài mới nhất khoa khác, tối đa 3', async () => {
      const { digestive, eye } = await createTwoSpecialties();
      await createArticle(digestive, '2026-11-10T01:00:00.000Z', { slug: 'dang-xem' });
      await createArticle(digestive, '2026-11-01T01:00:00.000Z', { slug: 'cung-khoa' });
      await createArticle(eye, '2026-11-25T01:00:00.000Z', { slug: 'khac-1' });
      await createArticle(eye, '2026-11-20T01:00:00.000Z', { slug: 'khac-2' });
      await createArticle(eye, '2026-11-15T01:00:00.000Z', { slug: 'khac-3' });

      const res = await api().get('/api/articles/dang-xem');

      expect(slugsOf(res.body.relatedArticles)).toEqual(['cung-khoa', 'khac-1', 'khac-2']);
      expect(res.body.relatedArticles[0]).not.toHaveProperty('content');
      expect(res.body.relatedArticles[0].specialty).toEqual({ id: digestive.id, name: 'Tiêu hóa' });
    });

    it('đủ bài cùng chuyên khoa thì lấy 3 bài mới nhất của khoa đó', async () => {
      const { digestive, eye } = await createTwoSpecialties();
      await createArticle(digestive, '2026-11-30T01:00:00.000Z', { slug: 'dang-xem' });
      for (const day of ['01', '02', '03', '04']) {
        await createArticle(digestive, `2026-11-${day}T01:00:00.000Z`, { slug: `ngay-${day}` });
      }
      await createArticle(eye, '2026-11-29T01:00:00.000Z', { slug: 'khac' });

      const res = await api().get('/api/articles/dang-xem');

      expect(slugsOf(res.body.relatedArticles)).toEqual(['ngay-04', 'ngay-03', 'ngay-02']);
    });

    it.each(['khong-co', 'Ti%C3%AAu-h%C3%B3a', '1', 'a%00'])(
      'slug %s không tồn tại trả 404 NOT_FOUND',
      async (slug) => {
        const res = await api().get(`/api/articles/${slug}`);

        expectApiError(res, 404, 'NOT_FOUND');
      },
    );
  });
});
