import type { Prisma } from '@prisma/client';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';

const RELATED_LIMIT = 3;

const articleSelect = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  coverImageUrl: true,
  specialty: { select: { id: true, name: true } },
  readingMinutes: true,
  publishedAt: true,
  isFeatured: true,
} satisfies Prisma.ArticleSelect;

const newestFirst = [
  { publishedAt: 'desc' },
  { id: 'desc' },
] satisfies Prisma.ArticleOrderByWithRelationInput[];

export async function listArticles(specialtyId?: number) {
  const [items, groups] = await Promise.all([
    prisma.article.findMany({
      where: { specialtyId },
      select: articleSelect,
      orderBy: newestFirst,
    }),
    // Quyết định Q2: số đếm trên các viên lọc luôn tính trên toàn bộ bài viết.
    prisma.article.groupBy({
      by: ['specialtyId'],
      _count: { _all: true },
      orderBy: { specialtyId: 'asc' },
    }),
  ]);

  const bySpecialty = groups.map((group) => ({
    specialtyId: group.specialtyId,
    count: group._count._all,
  }));

  return {
    counts: { all: bySpecialty.reduce((sum, entry) => sum + entry.count, 0), bySpecialty },
    items,
  };
}

/** Quyết định Q3: cùng chuyên khoa trước (mới nhất trước), thiếu thì bù bài mới nhất khoa khác. */
async function listRelated(articleId: number, specialtyId: number) {
  const same = await prisma.article.findMany({
    where: { specialtyId, id: { not: articleId } },
    select: articleSelect,
    orderBy: newestFirst,
    take: RELATED_LIMIT,
  });
  if (same.length === RELATED_LIMIT) return same;

  const others = await prisma.article.findMany({
    where: { specialtyId: { not: specialtyId } },
    select: articleSelect,
    orderBy: newestFirst,
    take: RELATED_LIMIT - same.length,
  });
  return [...same, ...others];
}

export async function getArticle(slug: string) {
  // Slug chỉ gồm chữ thường, số và gạch nối; chuỗi khác chắc chắn không tồn tại.
  if (!/^[a-z0-9-]+$/.test(slug)) throw new AppError('NOT_FOUND');

  const article = await prisma.article.findUnique({
    where: { slug },
    select: {
      ...articleSelect,
      content: true,
      specialty: {
        select: {
          id: true,
          name: true,
          price: true,
          isActive: true,
          doctors: {
            // Mục 5.39: chỉ mời đặt bác sĩ đang nhận khám và tài khoản chưa bị khóa.
            where: { isAcceptingBookings: true, user: { isActive: true } },
            select: { id: true, fullName: true, title: true, avatarUrl: true },
            orderBy: { id: 'asc' },
          },
        },
      },
    },
  });
  if (!article) throw new AppError('NOT_FOUND');

  const { isActive, doctors, ...specialty } = article.specialty;

  return {
    ...article,
    specialty: { ...specialty, doctors: isActive ? doctors : [] },
    relatedArticles: await listRelated(article.id, specialty.id),
  };
}
