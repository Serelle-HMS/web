export interface DoctorAvatarProps {
  name: string;
  avatarUrl?: string | null;
  /** Kích thước và cỡ chữ của ảnh tròn, ví dụ "h-9 w-9 text-body-14-semibold". */
  className: string;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return ((parts[0]?.[0] ?? '') + last).toUpperCase();
}

/** Ảnh tròn của bác sĩ; chưa có ảnh thì hiện chữ cái đầu. Tên luôn nằm cạnh ảnh nên alt để trống. */
export function DoctorAvatar({ name, avatarUrl, className }: DoctorAvatarProps) {
  return avatarUrl ? (
    <img
      src={avatarUrl}
      alt=""
      className={`shrink-0 rounded-full bg-mist object-cover object-top ${className}`}
    />
  ) : (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full bg-sage text-forest ${className}`}
    >
      {initials(name)}
    </span>
  );
}
