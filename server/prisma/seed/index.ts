import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  type AllergyStatus,
  type AppointmentStatus,
  type Gender,
  type PaymentMethod,
  type PaymentStatus,
  PrismaClient,
  type VisitStatus,
} from '@prisma/client';
import bcrypt from 'bcryptjs';
import { addDays, dayjs, toDbDate, todayVN, VN_TIMEZONE } from '../../src/lib/time.js';

const prisma = new PrismaClient();
const currentDir = dirname(fileURLToPath(import.meta.url));
const dataDir = join(currentDir, 'data');
const seedImagesDir = join(currentDir, 'images');
const uploadsDir = resolve(currentDir, '../../uploads');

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

interface AppointmentPrescriptionSeed {
  name: string;
  dosage: string;
  instructions: string;
}

interface AppointmentExamResultSeed {
  resultText: string;
  labResults: string | null;
  followUpDayOffset: number | null;
  prescription: AppointmentPrescriptionSeed[];
  images: string[];
}

interface AppointmentSeed {
  patientEmail: string;
  doctorEmail: string;
  dayOffset: number;
  timeSlot: string;
  status: AppointmentStatus;
  visitStatus: VisitStatus | null;
  hasInsurance: boolean;
  payment: {
    method: PaymentMethod;
    status: PaymentStatus;
  } | null;
  examResult: AppointmentExamResultSeed | null;
}

function readJson<T>(fileName: string): T {
  const content = readFileSync(join(dataDir, fileName), 'utf-8');
  return JSON.parse(content) as T;
}

/**
 * Cộng dayOffset vào ngày hôm nay theo giờ Việt Nam.
 * Nếu rơi vào Thứ 7/CN: dời sang Thứ 2 kế tiếp (dayOffset >= 0) hoặc Thứ 6 trước đó (dayOffset < 0).
 */
function resolveWeekdayOffset(baseTodayYmd: string, dayOffset: number): string {
  const target = addDays(baseTodayYmd, dayOffset);
  const dow = dayjs.tz(target, 'YYYY-MM-DD', VN_TIMEZONE).day();
  if (dow === 6) {
    return dayOffset < 0 ? addDays(target, -1) : addDays(target, 2);
  }
  if (dow === 0) {
    return dayOffset < 0 ? addDays(target, -2) : addDays(target, 1);
  }
  return target;
}

async function generateInvoiceNumber(year: string, startSeq: number): Promise<string> {
  let seq = startSeq;
  for (;;) {
    const candidate = `HD-${year}-${String(seq).padStart(6, '0')}`;
    const exists = await prisma.payment.findUnique({ where: { invoiceNumber: candidate } });
    if (!exists) return candidate;
    seq += 1;
  }
}

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // Seed chạy lại mỗi lần deploy: chỉ thêm phần còn thiếu, không ghi đè những gì ứng dụng cho sửa.
  // Tài khoản quản trị (mục 5.37)
  await prisma.user.upsert({
    where: { email: 'admin@serelle.test' },
    update: {},
    create: { email: 'admin@serelle.test', passwordHash, role: 'ADMIN' },
  });

  // 1. Chuyên khoa
  const doctorsData = readJson<DoctorSeed[]>('doctors.json');
  const specialtiesData = readJson<SpecialtySeed[]>('specialties.json');
  const specialtyMap = new Map<string, { id: number; price: number }>();

  for (const item of specialtiesData) {
    // Quản trị viên đổi được tên khoa: nhận lại khoa đó qua bác sĩ mẫu, không tạo khoa trùng.
    const sampleEmails = doctorsData
      .filter((doctor) => doctor.specialtyName === item.name)
      .map((doctor) => doctor.email);
    const renamed = await prisma.doctor.findFirst({
      where: { user: { email: { in: sampleEmails } } },
      select: { specialty: true },
    });
    const specialty =
      (await prisma.specialty.findUnique({ where: { name: item.name } })) ??
      renamed?.specialty ??
      (await prisma.specialty.create({
        data: {
          name: item.name,
          price: item.price,
          shortDescription: item.shortDescription,
          scope: item.scope,
          note: item.note,
        },
      }));
    // Danh mục dịch vụ không sửa được trong ứng dụng nên vẫn lấy theo tệp dữ liệu.
    await prisma.specialty.update({ where: { id: specialty.id }, data: { scope: item.scope } });
    specialtyMap.set(item.name, { id: specialty.id, price: specialty.price });
  }

  // 2. Tài khoản và hồ sơ bác sĩ
  const doctorMap = new Map<string, { id: number; specialtyPrice: number }>();

  for (const item of doctorsData) {
    const specialtyInfo = specialtyMap.get(item.specialtyName);
    if (!specialtyInfo) {
      throw new Error(
        `Không tìm thấy chuyên khoa "${item.specialtyName}" cho bác sĩ ${item.email}`,
      );
    }

    const user = await prisma.user.upsert({
      where: { email: item.email },
      update: {},
      create: {
        email: item.email,
        passwordHash,
        role: 'DOCTOR',
      },
    });

    const doctor = await prisma.doctor.upsert({
      where: { userId: user.id },
      update: {
        specialtyId: specialtyInfo.id,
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
        specialtyId: specialtyInfo.id,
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
    doctorMap.set(item.email, { id: doctor.id, specialtyPrice: specialtyInfo.price });
  }

  // 3. Tài khoản và hồ sơ bệnh nhân mẫu
  const patientsData = readJson<PatientSeed[]>('patients.json');
  const patientMap = new Map<string, number>();

  for (const item of patientsData) {
    const user = await prisma.user.upsert({
      where: { email: item.email },
      update: {},
      create: {
        email: item.email,
        passwordHash,
        role: 'PATIENT',
      },
    });

    const patient = await prisma.patient.upsert({
      where: { userId: user.id },
      update: {},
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
    patientMap.set(item.email, patient.id);
  }

  // 4. Bài viết sức khỏe (Long điền ở SE-65)
  const articlesData = readJson<ArticleSeed[]>('articles.json');
  // Bài "[Mẫu]" giữ chỗ trước SE-65: xóa để máy đã seed từ trước không còn hiện.
  await prisma.article.deleteMany({ where: { slug: 'mau-cham-soc-da-day-moi-ngay' } });
  for (const item of articlesData) {
    const specialtyInfo = specialtyMap.get(item.specialtyName);
    if (!specialtyInfo) {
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
        specialtyId: specialtyInfo.id,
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
        specialtyId: specialtyInfo.id,
        readingMinutes: item.readingMinutes,
        isFeatured: item.isFeatured,
        publishedAt: new Date(item.publishedAt),
      },
    });
  }

  // 5. Lịch hẹn, thanh toán, kết quả khám và ảnh cận lâm sàng mẫu (idempotent)
  const appointmentsPath = join(dataDir, 'appointments.json');
  const appointmentsData = existsSync(appointmentsPath)
    ? readJson<AppointmentSeed[]>('appointments.json')
    : [];

  const baseTodayYmd = todayVN();
  mkdirSync(uploadsDir, { recursive: true });

  // Ngày của lịch mẫu tính theo hôm nay, nên chạy lại vào ngày khác sẽ ra ngày khác.
  // Người bệnh mẫu đã có lịch thì bỏ qua, để không nhân đôi và không ghi đè lượt khám đang dùng.
  const patientsWithHistory = new Set(
    (
      await prisma.appointment.findMany({
        where: { patientId: { in: [...patientMap.values()] } },
        distinct: ['patientId'],
        select: { patientId: true },
      })
    ).map((row) => row.patientId),
  );

  let invoiceCounter = 1;
  for (const item of appointmentsData) {
    const patientId = patientMap.get(item.patientEmail);
    if (!patientId) {
      throw new Error(`Không tìm thấy bệnh nhân "${item.patientEmail}" trong patients.json`);
    }
    const doctorInfo = doctorMap.get(item.doctorEmail);
    if (!doctorInfo) {
      throw new Error(`Không tìm thấy bác sĩ "${item.doctorEmail}" trong doctors.json`);
    }
    if (patientsWithHistory.has(patientId)) continue;

    const dateYmd = resolveWeekdayOffset(baseTodayYmd, item.dayOffset);
    const dbDate = toDbDate(dateYmd);
    const price = doctorInfo.specialtyPrice;

    const existing = await prisma.appointment.findFirst({
      where: {
        patientId,
        doctorId: doctorInfo.id,
        date: dbDate,
        timeSlot: item.timeSlot,
      },
      include: { payment: true },
    });

    const needsTicket =
      item.status === 'PAID' || (item.status === 'CANCELLED' && item.payment !== null);

    let ticketNumber: number | null = null;
    if (needsTicket) {
      if (existing?.ticketNumber != null) {
        ticketNumber = existing.ticketNumber;
      } else {
        const agg = await prisma.appointment.aggregate({
          where: {
            doctorId: doctorInfo.id,
            date: dbDate,
            timeSlot: item.timeSlot,
          },
          _max: { ticketNumber: true },
        });
        ticketNumber = (agg._max.ticketNumber ?? 0) + 1;
      }
    }

    const cancelledAt = item.status === 'CANCELLED' ? (existing?.cancelledAt ?? new Date()) : null;

    const appointment = existing
      ? await prisma.appointment.update({
          where: { id: existing.id },
          data: {
            status: item.status,
            visitStatus: item.visitStatus,
            hasInsurance: item.hasInsurance,
            price,
            ticketNumber,
            cancelledAt,
          },
        })
      : await prisma.appointment.create({
          data: {
            patientId,
            doctorId: doctorInfo.id,
            date: dbDate,
            timeSlot: item.timeSlot,
            status: item.status,
            visitStatus: item.visitStatus,
            hasInsurance: item.hasInsurance,
            price,
            ticketNumber,
            cancelledAt,
          },
        });

    if (item.payment) {
      const invoiceNumber =
        existing?.payment?.invoiceNumber ??
        (await generateInvoiceNumber(dateYmd.slice(0, 4), invoiceCounter));
      invoiceCounter += 1;

      const refundedAt =
        item.payment.status === 'REFUNDED' ? (existing?.payment?.refundedAt ?? new Date()) : null;

      await prisma.payment.upsert({
        where: { appointmentId: appointment.id },
        update: {
          method: item.payment.method,
          status: item.payment.status,
          amount: price,
          refundedAt,
        },
        create: {
          appointmentId: appointment.id,
          method: item.payment.method,
          status: item.payment.status,
          amount: price,
          invoiceNumber,
          refundedAt,
        },
      });
    }

    if (item.examResult) {
      const followUpDate =
        typeof item.examResult.followUpDayOffset === 'number'
          ? toDbDate(resolveWeekdayOffset(baseTodayYmd, item.examResult.followUpDayOffset))
          : null;

      const examResult = await prisma.examResult.upsert({
        where: { appointmentId: appointment.id },
        update: {
          resultText: item.examResult.resultText,
          labResults: item.examResult.labResults,
          followUpDate,
        },
        create: {
          appointmentId: appointment.id,
          resultText: item.examResult.resultText,
          labResults: item.examResult.labResults,
          followUpDate,
        },
      });

      await prisma.prescriptionItem.deleteMany({
        where: { examResultId: examResult.id },
      });

      if (item.examResult.prescription.length > 0) {
        await prisma.prescriptionItem.createMany({
          data: item.examResult.prescription.map((med, index) => ({
            examResultId: examResult.id,
            name: med.name,
            dosage: med.dosage,
            instructions: med.instructions,
            sortOrder: index,
          })),
        });
      }

      const desiredFileNames = new Set(item.examResult.images);
      const existingImages = await prisma.examImage.findMany({
        where: { appointmentId: appointment.id },
      });

      for (const img of existingImages) {
        if (!desiredFileNames.has(img.fileName)) {
          await prisma.examImage.delete({ where: { id: img.id } });
        }
      }

      for (const fileName of item.examResult.images) {
        const srcPath = join(seedImagesDir, fileName);
        if (!existsSync(srcPath)) {
          throw new Error(`Không tìm thấy ảnh mẫu "${fileName}" trong server/prisma/seed/images/`);
        }
        const storedFilePath = `seed-${appointment.id}-${fileName}`;
        const dstPath = join(uploadsDir, storedFilePath);
        copyFileSync(srcPath, dstPath);
        const size = statSync(dstPath).size;

        const existingImg = existingImages.find((img) => img.fileName === fileName);
        if (existingImg) {
          await prisma.examImage.update({
            where: { id: existingImg.id },
            data: { filePath: storedFilePath, size },
          });
        } else {
          await prisma.examImage.create({
            data: {
              appointmentId: appointment.id,
              fileName,
              filePath: storedFilePath,
              size,
            },
          });
        }
      }
    }
  }

  // Ổ đĩa trên máy chủ deploy bị xóa sau mỗi lần deploy: chép lại ảnh mẫu đang có trong database.
  const seededImages = await prisma.examImage.findMany({
    where: { filePath: { startsWith: 'seed-' } },
  });
  for (const image of seededImages) {
    const srcPath = join(seedImagesDir, image.fileName);
    if (existsSync(srcPath)) copyFileSync(srcPath, join(uploadsDir, image.filePath));
  }

  console.log(
    `Seed hoàn tất: ${specialtiesData.length} chuyên khoa, ${doctorsData.length} bác sĩ, ${patientsData.length} bệnh nhân, ${articlesData.length} bài viết, ${appointmentsData.length} lịch hẹn.`,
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
