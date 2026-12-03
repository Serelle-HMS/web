import {
  STATUS_CHIP_DOT_CLASSES,
  STATUS_CHIP_TONE_CLASSES,
  statusChipLabel,
  statusChipTone,
  type StatusChipCode,
} from '../lib/labels';

export type StatusChipKey = StatusChipCode;

export interface StatusChipProps {
  status: StatusChipKey;
  label?: string;
  className?: string;
}

export function StatusChip({ status, label, className = '' }: StatusChipProps) {
  const tone = statusChipTone(status);
  return (
    <span
      className={[
        'inline-flex h-6 items-center justify-center gap-1.5 rounded-full px-2.5 text-caption-12-medium whitespace-nowrap',
        STATUS_CHIP_TONE_CLASSES[tone],
        className,
      ].join(' ')}
    >
      <span
        aria-hidden="true"
        className={['h-1.5 w-1.5 shrink-0 rounded-full', STATUS_CHIP_DOT_CLASSES[tone]].join(' ')}
      />
      <span>{label ?? statusChipLabel(status)}</span>
    </span>
  );
}

export function DemoChip({
  className = '',
  label = 'Bản demo',
}: {
  className?: string;
  label?: string;
}) {
  return (
    <span
      className={[
        'inline-flex h-6 items-center justify-center rounded-full bg-mist px-2.5 text-caption-12-medium text-ink-secondary whitespace-nowrap',
        className,
      ].join(' ')}
    >
      {label}
    </span>
  );
}
