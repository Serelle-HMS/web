import type { ReactNode } from 'react';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className = '' }: EmptyStateProps) {
  return (
    <div
      className={[
        'flex flex-col items-center justify-center rounded-lg border border-line bg-surface px-8 py-12 text-center',
        className,
      ].join(' ')}
    >
      {icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-sage-50 text-forest">
          {icon}
        </div>
      )}
      <h3 className="font-display text-[20px] leading-[28px] font-semibold text-forest">{title}</h3>
      <p className="mt-2 max-w-[440px] text-[14px] leading-[22px] text-ink-secondary">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
