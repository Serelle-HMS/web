import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type AllergyStatus, type Gender, PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();
const currentDir = dirname(fileURLToPath(import.meta.url));
const dataDir = join(currentDir, 'data');

const DEMO_PASSWORD = 'serelle123';

interface SpecialtySeed {
  name: string;
  price: number;
  shortDescription: string;
  scope: string[];
  note: string;
}

interface DoctorSeed {
  email: string;
  specialtyName: string;
  fullName: string;
  title: string;
  avatarUrl: string | null;
  room: string;
  floor: string;
  experience: string;
  scopeText: string;
  tags: string[];
}

interface PatientSeed {
  email: string;
  patientCode: string;
  fullName: string;
  dateOfBirth: string;
  gender: Gender;
  phone: string;
  provinceCode: string;
  ward: string;
  street: string;
  allergyStatus: AllergyStatus;
  allergyNote: string | null;
}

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

function readJson<T>(fileName: string): T {
  const content = readFileSync(join(dataDir, fileName), 'utf-8');
  return JSON.parse(content) as T;
}

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // 1. Chuyên khoa
  const specialtiesData = readJson<SpecialtySeed[]>('specialties.json');
  const specialtyMap = new Map<string, number>();

  for (const item of specialtiesData) {
    const specialty = await prisma.specialty.upsert({
      where: { name: item.name },
      update: {
        price: item.price,
        shortDescription: item.shortDescription,
        scope: item.scope,
        note: item.note,
      },
      create: {
        name: item.name,
        price: item.price,
        shortDescription: item.shortDescription,
        scope: item.scope,
        note: item.note,
      },
    });
    specialtyMap.set(specialty.name, specialty.id);
  }

  // 2. Tài khoản và hồ sơ bác sĩ
  const doctorsData = readJson<DoctorSeed[]>('doctors.json');
  for (const item of doctorsData) {
    const specialtyId = specialtyMap.get(item.specialtyName);
    if (!specialtyId) {
      throw new Error(
        `Không tìm thấy chuyên khoa "${item.specialtyName}" cho bác sĩ ${item.email}`,
      );
    }

    const user = await prisma.user.upsert({
      where: { email: item.email },
      update: { role: 'DOCTOR', passwordHash },
      create: {
        email: item.email,
        passwordHash,
        role: 'DOCTOR',
      },
    });

    await prisma.doctor.upsert({
      where: { userId: user.id },
      update: {
        specialtyId,
        fullName: item.fullName,
        title: item.title,
        avatarUrl: item.avatarUrl,
        room: item.room,
        floor: item.floor,
        experience: item.experience,
        scopeText: item.scopeText,
        tags: item.tags,
      },
      create: {
        userId: user.id,
        specialtyId,
        fullName: item.fullName,
        title: item.title,
        avatarUrl: item.avatarUrl,
        room: item.room,
        floor: item.floor,
        experience: item.experience,
        scopeText: item.scopeText,
        tags: item.tags,
      },
    });
  }

  // 3. Tài khoản và hồ sơ bệnh nhân mẫu
  const patientsData = readJson<PatientSeed[]>('patients.json');
  for (const item of patientsData) {
    const user = await prisma.user.upsert({
      where: { email: item.email },
      update: { role: 'PATIENT', passwordHash },
      create: {
        email: item.email,
        passwordHash,
        role: 'PATIENT',
      },
    });

    await prisma.patient.upsert({
      where: { userId: user.id },
      update: {
        patientCode: item.patientCode,
        fullName: item.fullName,
        dateOfBirth: new Date(`${item.dateOfBirth}T00:00:00.000Z`),
        gender: item.gender,
        phone: item.phone,
        provinceCode: item.provinceCode,
        ward: item.ward,
        street: item.street,
        allergyStatus: item.allergyStatus,
        allergyNote: item.allergyNote,
      },
      create: {
        userId: user.id,
        patientCode: item.patientCode,
        fullName: item.fullName,
        dateOfBirth: new Date(`${item.dateOfBirth}T00:00:00.000Z`),
        gender: item.gender,
        phone: item.phone,
        provinceCode: item.provinceCode,
        ward: item.ward,
        street: item.street,
        allergyStatus: item.allergyStatus,
        allergyNote: item.allergyNote,
      },
    });
  }

  // 4. Bài viết sức khỏe (Long điền ở SE-65)
  const articlesData = readJson<ArticleSeed[]>('articles.json');
  for (const item of articlesData) {
    const specialtyId = specialtyMap.get(item.specialtyName);
    if (!specialtyId) {
      throw new Error(
        `Không tìm thấy chuyên khoa "${item.specialtyName}" cho bài viết ${item.slug}`,
      );
    }

    await prisma.article.upsert({
      where: { slug: item.slug },
      update: {
        title: item.title,
        excerpt: item.excerpt,
        content: item.content,
        coverImageUrl: item.coverImageUrl,
        specialtyId,
        readingMinutes: item.readingMinutes,
        isFeatured: item.isFeatured,
        publishedAt: new Date(item.publishedAt),
      },
      create: {
        slug: item.slug,
        title: item.title,
        excerpt: item.excerpt,
        content: item.content,
        coverImageUrl: item.coverImageUrl,
        specialtyId,
        readingMinutes: item.readingMinutes,
        isFeatured: item.isFeatured,
        publishedAt: new Date(item.publishedAt),
      },
    });
  }

  console.log(
    `Seed hoàn tất: ${specialtiesData.length} chuyên khoa, ${doctorsData.length} bác sĩ, ${patientsData.length} bệnh nhân, ${articlesData.length} bài viết.`,
  );
}

main()
  .catch((err) => {
    console.error('Lỗi khi chạy seed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
