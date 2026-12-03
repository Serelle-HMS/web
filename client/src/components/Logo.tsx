export interface LogoProps {
  tone?: 'forest' | 'ivory';
  size?: 'sm' | 'md';
  className?: string;
}

export function Logo({ tone = 'forest', size = 'md', className = '' }: LogoProps) {
  const iconSrc =
    tone === 'ivory' ? '/images/brand-mark-ivory.svg' : '/images/brand-mark-forest.svg';
  const iconSize = size === 'sm' ? 'h-6 w-6' : 'h-7 w-7';
  const wordmarkSize =
    size === 'sm'
      ? 'text-[18px] leading-[24px] tracking-[2.16px]'
      : 'text-[22px] leading-[28px] tracking-[2.64px]';
  const textColor = tone === 'ivory' ? 'text-ink-on-brand' : 'text-forest';

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`.trim()}>
      <img src={iconSrc} alt="" aria-hidden="true" className={`${iconSize} shrink-0`} />
      <span className={`font-display font-semibold ${wordmarkSize} ${textColor}`}>SERELLE</span>
    </span>
  );
}
