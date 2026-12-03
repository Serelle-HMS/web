import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './Button';

export interface DoctorCardProps {
  name: string;
  /** Ví dụ: "Phòng 101, tầng 1 · Hơn 12 năm kinh nghiệm" */
  meta: string;
  avatarUrl?: string | null;
  selected?: boolean;
  onSelect?: () => void;
  onViewProfile?: () => void;
  /** Nội dung mở rộng bên dưới khi đang chọn (dải DateChip + lưới TimeSlot). */
  children?: ReactNode;
  className?: string;
}

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[parts.length - 2]?.[0] ?? parts[0]?.[0] ?? 'B';
  const last = parts[parts.length - 1]?.[0] ?? 'S';
  return `${first}${last}`.toUpperCase();
}

export function DoctorCard({
  name,
  meta,
  avatarUrl,
  selected = false,
  onSelect,
  onViewProfile,
  children,
  className = '',
}: DoctorCardProps) {
  return (
    <article
      className={[
        'flex flex-col gap-5 rounded-lg bg-surface p-6 transition-colors',
        selected ? 'border-[1.5px] border-forest' : 'border border-line',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={name}
              className="h-14 w-14 shrink-0 rounded-full bg-mist object-cover object-top"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-sage text-title-16 text-forest">
              {initialsFromName(name)}
            </div>
          )}

          <div className="flex min-w-0 flex-col gap-1">
            <h3 className="truncate text-title-18 text-forest">{name}</h3>
            <p className="text-body-14 text-ink-secondary">{meta}</p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {selected ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sage px-3.5 py-1.5 text-caption-12-medium text-forest">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-forest text-ink-on-brand">
                <Check size={10} strokeWidth={2.75} />
              </span>
              Đang chọn
            </span>
          ) : (
            <Button variant="secondary" size="md" onClick={onSelect}>
              Chọn bác sĩ này
            </Button>
          )}

          {onViewProfile && (
            <button
              type="button"
              onClick={onViewProfile}
              className="text-body-14-medium text-forest underline underline-offset-4 transition-colors hover:text-forest-hover cursor-pointer"
            >
              Xem hồ sơ
            </button>
          )}
        </div>
      </div>

      {selected && children && (
        <>
          <div className="h-px w-full bg-line" />
          <div>{children}</div>
        </>
      )}
    </article>
  );
}
