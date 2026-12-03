import {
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
  const toneClass = STATUS_CHIP_TONE_CLASSES[statusChipTone(status)];
  return (
    <span
      className={[
        'inline-flex h-6 items-center rounded-full px-2.5 text-[12px] leading-[18px] font-medium whitespace-nowrap',
        toneClass,
        className,
      ].join(' ')}
    >
      {label ?? statusChipLabel(status)}
    </span>
  );
}

export function DemoChip({ className = '' }: { className?: string }) {
  return (
    <span
      className={[
        'inline-flex h-6 items-center rounded-full bg-mist px-2.5 text-[12px] leading-[18px] font-medium text-ink-secondary whitespace-nowrap',
        className,
      ].join(' ')}
    >
      Bản demo
    </span>
  );
}
