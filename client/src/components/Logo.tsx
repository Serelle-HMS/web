export interface LogoProps {
  /** forest: chữ mực trên nền sáng. ivory: chữ sáng trên nền tối (thanh bên bác sĩ). */
  tone?: 'forest' | 'ivory';
  size?: 'sm' | 'md';
  className?: string;
}

/** Logo chỉ gồm chữ SERELLE theo v3/Logo/20 của Figma, không còn biểu tượng chim. */
export function Logo({ tone = 'forest', size = 'md', className = '' }: LogoProps) {
  const sizeClass = size === 'sm' ? 'text-[18px] leading-[22px]' : 'text-logo-20';
  const toneClass = tone === 'ivory' ? 'text-ink-on-brand' : 'text-ink';

  return (
    <span
      className={['inline-block font-extrabold tracking-[-0.02em]', sizeClass, toneClass, className]
        .filter(Boolean)
        .join(' ')}
    >
      SERELLE
    </span>
  );
}
