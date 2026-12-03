import type { ReactNode } from 'react';

export interface EmptyStateProps {
  /** Đường dẫn tranh màu nước (áp dụng mix-blend-multiply theo Figma). */
  illustrationSrc?: string;
  illustrationAlt?: string;
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  illustrationSrc,
  illustrationAlt = '',
  icon,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={[
        'flex flex-col items-center justify-center gap-4 rounded-lg border border-line bg-surface p-12 text-center',
        className,
      ].join(' ')}
    >
      {illustrationSrc ? (
        <div className="h-[160px] w-[240px] mix-blend-multiply">
          <img
            src={illustrationSrc}
            alt={illustrationAlt}
            className="h-full w-full object-contain"
          />
        </div>
      ) : icon ? (
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-sage text-forest">
          {icon}
        </div>
      ) : null}
      <h3 className="text-heading-24 text-forest">{title}</h3>
      <p className="max-w-[420px] text-body-16 text-ink-secondary">{description}</p>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
