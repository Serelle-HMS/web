import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import type { DoctorMe } from '../api/types';
import { useDoctorMe } from '../api/useDoctorMe';
import { Button, DoctorAvatar, EmptyState } from '../components';
import { homePathFor } from '../lib/roles';
import { formatVND } from '../lib/time';

// Lịch cố định của mọi bác sĩ (Danh sách chức năng, dòng P5); API D1 không trả trường này.
const FIXED_SCHEDULE = 'Thứ 2 – Thứ 6, 07:00–11:00 và 13:00–17:00';

const OUTLINE_LINK =
  'inline-flex h-11 shrink-0 items-center rounded-full border border-forest px-5 text-body-14-medium text-forest transition-colors hover:bg-sage-50';

function ProfileCard({ doctor }: { doctor: DoctorMe }) {
  const room = `${doctor.room}, ${doctor.floor.toLowerCase()}`;
  const rows = [
    ['Email đăng nhập', doctor.email],
    ['Chuyên khoa và giá', `${doctor.specialty.name}, ${formatVND(doctor.specialty.price)} / lượt`],
    ['Phòng khám', room],
    ['Lịch làm việc cố định', FIXED_SCHEDULE],
    ['Giới hạn', `${doctor.capacityPerSlot} bệnh nhân mỗi khung 2 tiếng`],
  ];

  return (
    <article className="flex w-[720px] max-w-full flex-col gap-6 rounded-lg border border-line bg-surface p-8">
      <div className="flex items-center gap-5">
        <DoctorAvatar
          name={doctor.fullName}
          avatarUrl={doctor.avatarUrl}
          className="h-[72px] w-[72px] text-heading-24"
        />
        <div className="flex flex-col gap-1">
          <h2 className="text-heading-24 text-forest">
            {doctor.title} {doctor.fullName}
          </h2>
          <p className="text-body-16 text-ink-secondary">
            {`Chuyên khoa ${doctor.specialty.name}, ${room.toLowerCase()}`}
          </p>
        </div>
      </div>
      <div className="h-px bg-line" />
      <dl className="flex flex-col gap-3.5 text-body-14">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-6">
            <dt className="text-ink-secondary">{label}</dt>
            <dd className="text-right text-body-14-semibold text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="h-px bg-line" />
      <div className="flex items-center justify-between gap-4">
        <p className="text-caption-12 text-ink-secondary">
          Thông tin do phòng khám quản lý. Liên hệ quản trị để thay đổi.
        </p>
        <Link to="/bac-si/lich-lam-viec" className={OUTLINE_LINK}>
          Xem lịch làm việc
        </Link>
      </div>
    </article>
  );
}

function LoadError({
  error,
  retrying,
  onRetry,
}: {
  error: Error;
  retrying: boolean;
  onRetry: () => void;
}) {
  const blocked = error instanceof ApiError && (error.status === 403 || error.status === 404);
  return (
    <div role="alert">
      <EmptyState
        title="Chưa tải được hồ sơ"
        description={
          error instanceof ApiError ? error.message : 'Không thể kết nối. Vui lòng thử lại.'
        }
        action={
          blocked ? (
            <Link to={homePathFor('DOCTOR')} className={OUTLINE_LINK}>
              Về trang chính
            </Link>
          ) : (
            <Button variant="secondary" isLoading={retrying} onClick={onRetry}>
              Thử lại
            </Button>
          )
        }
      />
    </div>
  );
}

/** D1 · Hồ sơ bác sĩ, chỉ xem. */
export function DoctorProfilePage() {
  const { data: doctor, error, isFetching, refetch } = useDoctorMe();

  return (
    <section className="flex flex-col gap-6 pt-2">
      <h1 className="text-heading-32 text-forest">Hồ sơ bác sĩ</h1>
      {doctor ? (
        <ProfileCard doctor={doctor} />
      ) : error ? (
        <LoadError error={error} retrying={isFetching} onRetry={() => void refetch()} />
      ) : (
        <p
          role="status"
          className="rounded-lg border border-line bg-surface p-12 text-center text-body-14 text-ink-secondary"
        >
          Đang tải hồ sơ bác sĩ…
        </p>
      )}
    </section>
  );
}
