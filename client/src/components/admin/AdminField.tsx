import { type ReactNode, useId } from 'react';

export interface AdminFieldControlProps {
  id: string;
  className: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

export interface AdminFieldProps {
  label: string;
  error?: string;
  /** Dòng phụ dưới ô, nhường chỗ cho lỗi khi có lỗi. */
  help?: string;
  className?: string;
  /** Chiều cao và lề trong của ô; ô nhiều dòng thì truyền lớp riêng. */
  controlClass?: string;
  children: (props: AdminFieldControlProps) => ReactNode;
}

const CONTROL =
  'w-full rounded-[10px] border bg-admin-surface text-admin-body outline-none focus:border-admin-accent';

/** Nhãn, ô nhập, dòng phụ và lỗi của một trường trong hộp thoại quản trị. */
export function AdminField({
  label,
  error,
  help,
  className = '',
  controlClass = 'h-12 px-4',
  children,
}: AdminFieldProps) {
  const id = useId();
  const messageId = useId();
  const message = error ?? help;

  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-admin-table-medium">
        {label}
      </label>
      {children({
        id,
        className: `${CONTROL} ${controlClass} ${error ? 'border-danger-text' : 'border-admin-border-strong'}`,
        'aria-invalid': Boolean(error),
        'aria-describedby': message ? messageId : undefined,
      })}
      {message && (
        <p
          id={messageId}
          className={`text-admin-label ${error ? 'text-danger-text' : 'text-admin-text-secondary'}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
