import { HomeSpecialtyIcon } from './HomeSpecialtyIcon';
export function SpecialtyMark({ code }: { code: string }) {
  return (
    <span className="specialty-mark" aria-hidden="true">
      <HomeSpecialtyIcon code={code} />
    </span>
  );
}
