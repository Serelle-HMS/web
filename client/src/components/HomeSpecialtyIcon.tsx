import type { ReactNode } from 'react';

const icons: Record<string, ReactNode> = {
  tieuhoa: (
    <>
      <path d="M22 4v11c0 8 3 11 7 9 4-2 0-10 10-12 11-2 17 12 10 24-6 11-15 9-23 7s-11-1-11 7v2H9v-5c0-12 11-13 18-11 6 2 9-4 4-6C18 33 16 24 16 15V4" />
      <path d="M41 18q6 5 1 13" />
    </>
  ),
  noitiet: (
    <>
      <path d="M23 6v40m10 0V6M24 12h8m-8 6h8m-8 18h8m-8 6h8" fill="none" />
      <path d="M28 26c-7 0-7-16-16-16-9 0-5 33 1 36 8 4 8-14 15-14s7 18 15 14c6-3 10-36 1-36-9 0-9 16-16 16Z" />
      <path d="M12 19q-1 6 1 10" />
    </>
  ),
  dalieu: (
    <>
      <path d="M5 23q8-4 15 0t15 0 16 0v24H5z" />
      <path
        d="M5 30q8-4 15 0t15 0 16 0M5 40h46M19 7q9 7 9 27M32 8q7 5 7 16M12 13l2 8"
        fill="none"
      />
      <circle cx="28" cy="35" r="2" />
    </>
  ),
  taimuihong: (
    <>
      <path d="M10 25a18 18 0 1 1 31 12c-5 5-4 14-14 14-7 0-10-5-10-10" />
      <path d="M17 24a11 11 0 1 1 20 6l-5 6M18 21q8-1 9 5c1 6-5 5-5 10s7 6 8 2" fill="none" />
    </>
  ),
  mat: (
    <>
      <path d="M3 28S13 12 28 12s25 16 25 16S43 44 28 44 3 28 3 28Z" />
      <circle cx="28" cy="28" r="11" fill="none" />
      <circle cx="28" cy="28" r="5" fill="currentColor" />
      <circle cx="31" cy="25" r="2" fill="currentColor" stroke="none" />
    </>
  ),
  thankinh: (
    <>
      {[false, true].map((f) => (
        <g key={String(f)} transform={f ? 'translate(56 0) scale(-1 1)' : undefined}>
          <path d="M28 12c-1-9-13-8-14 1-6 0-10 6-7 12-6 6-2 15 4 16 1 11 16 12 17 3Z" />
          <path fill="none" d="M14 13q5 0 6 6M7 25q6-2 9 4m-5 12q4-6 9-4m8-10q-6-1-6 4" />
        </g>
      ))}
    </>
  ),
};
export function HomeSpecialtyIcon({ code }: { code: string }) {
  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 56 56"
      className="sr-anatomy"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[code]}
    </svg>
  );
}
