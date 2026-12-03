export interface PlaceholderPageProps {
  code: string;
  title: string;
}

export function PlaceholderPage({ code, title }: PlaceholderPageProps) {
  return (
    <section className="rounded-lg border border-line bg-surface p-8">
      <span className="inline-flex h-6 items-center rounded-full bg-jade-soft px-2.5 text-[12px] font-medium text-jade-text">
        {code}
      </span>
      <h1 className="mt-3 font-display text-[32px] leading-[40px] font-normal text-forest">
        {title}
      </h1>
      <p className="mt-2 text-[14px] leading-[22px] text-ink-secondary">
        Trang khung sẵn cho chức năng {code}. Giao diện chi tiết sẽ được hoàn thiện theo Figma.
      </p>
    </section>
  );
}
