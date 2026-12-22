import type { ReactNode } from 'react';

export interface AdminEmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function AdminEmptyState({ icon, title, description, action }: AdminEmptyStateProps) {
  return (
    <div className="m-auto flex w-full max-w-[560px] flex-col items-center gap-4 p-12 text-center">
      <span
        aria-hidden="true"
        className="flex size-16 items-center justify-center rounded-pill bg-admin-accent-soft text-admin-accent"
      >
        {icon}
      </span>
      <h2 className="text-admin-greeting">{title}</h2>
      <p className="max-w-[420px] text-admin-body text-ink-secondary">{description}</p>
      {action}
    </div>
  );
}
