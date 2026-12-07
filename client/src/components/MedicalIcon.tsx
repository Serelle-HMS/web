const glyphs = {
  stomach: (
    <>
      <path
        fill="var(--medical-tint)"
        d="M11 4h4v5c0 1.9 1.2 2.6 2.4 1.4 2.1-2.1 4.8-3 7.6-1.3 3 1.8 3.8 5.4 2.5 9.4-1.4 4.3-5.4 6.9-10.3 6.9-2.2 0-4.4-1.2-6.1-1.2-1.6 0-2.7 1.2-2.7 3.2v.6H4.6v-1.3c0-4.3 2.6-6.2 6.2-6.2 1.6 0 2.7.4 3.2-.6.7-1.4-3-4.2-3-8.5Z"
      />
      <path
        fill="var(--medical-shadow)"
        stroke="none"
        d="M14.7 22.6c3.6.5 9.4-1.3 9.8-6.8.8 0 1.7-.3 2.9-1-.2 5.9-4.1 9.7-10.2 9.9-1.9 0-3.9-.9-5.5-1.2Z"
      />
      <path d="M20 12.4c2.2-1.2 4.6-.4 5.4 2.3M12.4 21c2 .8 4.4 1.1 6.7.4" strokeWidth="1.05" />
    </>
  ),
  thyroid: (
    <>
      <rect x="13" y="5" width="6" height="22" rx="2.5" fill="var(--medical-tint)" />
      <path d="M14 8.5h4m-4 15h4" strokeWidth="1.05" />
      <path
        fill="var(--medical-tint)"
        d="M16 15.2c-1.9 0-2.7-3.6-4-5.6C9.8 6.3 6 7.5 5 11.1c-1.1 3.7.7 10.3 3.8 12.6 2.5 1.8 4.9-.1 5.7-3.4.4-1.5 2.7-1.5 3 0 .8 3.3 3.2 5.2 5.7 3.4 3.1-2.3 4.9-8.9 3.8-12.6-1-3.6-4.8-4.8-7-1.5-1.3 2-2.1 5.6-4 5.6Z"
      />
      <path
        d="M7.2 17.6c.5 2.4 1.7 4.1 3.6 4.6m14-4.6c-.5 2.4-1.7 4.1-3.6 4.6"
        strokeWidth="1.05"
      />
      <path
        d="M8.1 12.5c.9 1 1.5 2.4 1.6 3.7m14.2-3.7c-.9 1-1.5 2.4-1.6 3.7"
        stroke="var(--medical-shadow)"
      />
    </>
  ),
  skin: (
    <>
      <path
        fill="var(--medical-tint)"
        d="M4.5 10c2 0 2.6-1.5 4.5-1.5s2.6 1.5 4.5 1.5 2.6-1.5 4.5-1.5 2.6 1.5 4.5 1.5 2.6-1.5 5-1.5V23a3 3 0 0 1-3 3h-17a3 3 0 0 1-3-3Z"
      />
      <path
        fill="var(--medical-shadow)"
        stroke="none"
        d="M5.3 20.2c3.3-1.5 5.1 2.3 7.9 1.1l.6-.2c.5 2.6 4 2.9 4.9-.3 3.1 1.6 5-1.7 8-.5V23a2.2 2.2 0 0 1-2.2 2.2h-17A2.2 2.2 0 0 1 5.3 23Z"
      />
      <path d="M5 14c2.5-1.4 5.4 1.3 8.3.4m7.4.2c2 .3 4.1-1.5 6.4-1.1" strokeWidth="1.05" />
      <path d="M18.5 4.1c-2.6 4.1-.3 8.4-2.4 12.2-1 1.9-2.5 2.4-2.5 4a2.4 2.4 0 0 0 4.8 0c0-1.3-.7-2.1-.7-3.4" />
    </>
  ),
  ear: (
    <>
      <path
        fill="var(--medical-tint)"
        d="M8 15c-1.2-3.7 0-7.1 2.8-9.2a9 9 0 0 1 12.8 2.8c2.1 3.5 1.4 7.6-1.2 10.2-1.5 1.5-2.7 2.1-3.4 4.2-.9 2.8-2.4 4.7-5 4.7-2.3 0-4-1.8-3.8-3.8.1-1.6 1.2-2.7 2.8-3.2"
      />
      <path
        fill="var(--medical-shadow)"
        stroke="none"
        d="M18 16c1 1.7-1 3.5-2.5 3.5-.7-1.2-2-1.9-3.5-2.8.2-2.5 4.2-3.6 6-.7Z"
      />
      <path d="M11.6 13.3c-.6-2.8 1.4-5.1 4.4-5.2 3.1-.1 5.4 2.2 5.3 5.1-.1 2.1-1.2 3-2.7 4.2M12.7 17.7c1.5.4 2.4 1.5 2.2 2.9m.1-8.3c1-1 2.7-.7 3.3.5" />
    </>
  ),
  eye: (
    <>
      <path
        fill="var(--medical-tint)"
        d="M3.5 16s4.6-7 12.5-7 12.5 7 12.5 7-4.6 7-12.5 7S3.5 16 3.5 16Z"
      />
      <circle cx="16" cy="16" r="5" fill="var(--medical-shadow)" />
      <circle cx="16" cy="16" r="2" fill="currentColor" stroke="none" />
      <path d="M6 8.5a15.6 15.6 0 0 1 20 0M9 24.9a16 16 0 0 0 14 0" strokeWidth="1.05" />
    </>
  ),
  brain: (
    <>
      <path
        fill="var(--medical-tint)"
        d="M16 7c-1.2-2.4-4.8-2.7-6.1.1-2.5-.2-4.7 2-4.4 4.8-2.1 1.6-2.3 4.6-.6 6.6-.5 2.5 1.2 4.6 3.7 4.9C9 27 14 28.3 16 25c2 3.3 7 2 7.4-1.6 2.5-.3 4.2-2.4 3.7-4.9 1.7-2 1.5-5-.6-6.6.3-2.8-1.9-5-4.4-4.8C20.8 4.3 17.2 4.6 16 7Z"
      />
      <path
        fill="var(--medical-shadow)"
        stroke="none"
        d="M5.7 18.6c1.6 1.4 3.6.5 4.1 2.4.5 2 1.9 2.7 3.8 2.4l-.2 2.8c-1.9.7-3.8-.8-4-2.7l-.1-.7c-2-.1-3.7-1.4-3.6-4.2Zm20.6 0c-1.6 1.4-3.6.5-4.1 2.4-.5 2-1.9 2.7-3.8 2.4l.2 2.8c1.9.7 3.8-.8 4-2.7l.1-.7c2-.1 3.7-1.4 3.6-4.2Z"
      />
      <path
        d="M16 7v18M9.9 7.1c-.3 1.8 1 3.2 2.7 3.6m-7.1 1.2c2.1-.1 3.6 1.1 3.8 3m-4.4 3.6c1.9 1 3.4.7 4.7-.1 1.2-1 2.1-1 3-.4m9.5-10.9c.3 1.8-1 3.2-2.7 3.6m7.1 1.2c-2.1-.1-3.6 1.1-3.8 3m4.4 3.6c-1.9 1-3.4.7-4.7-.1-1.2-1-2.1-1-3-.4"
        strokeWidth="1.1"
      />
    </>
  ),
  location: (
    <>
      <path fill="var(--medical-tint)" d="M25 13c0 6-9 14-9 14s-9-8-9-14a9 9 0 1 1 18 0Z" />
      <circle cx="16" cy="13" r="3.4" fill="var(--medical-shadow)" />
    </>
  ),
  hours: (
    <>
      <circle cx="16" cy="16" r="11" fill="var(--medical-tint)" />
      <path d="M16 26.2c5.6 0 10.2-4.6 10.2-10.2H16Z" fill="var(--medical-shadow)" stroke="none" />
      <path d="M16 9.5V16l4.3 2.4" />
    </>
  ),
  clipboard: (
    <>
      <rect x="7" y="7.5" width="18" height="20" rx="3" fill="var(--medical-tint)" />
      <rect x="11" y="4.5" width="10" height="6" rx="2" fill="var(--medical-shadow)" />
      <path d="m11.8 18.7 2.6 2.6 5.8-5.8" />
    </>
  ),
  stethoscope: (
    <>
      <path d="M8 6v2m10-2v2M8 7H6v6a7 7 0 0 0 14 0V7h-2" fill="var(--medical-tint)" />
      <path d="M13 20v2a5.5 5.5 0 0 0 11 0v-2" />
      <circle cx="24" cy="17" r="3" fill="var(--medical-shadow)" />
    </>
  ),
  calendar: (
    <>
      <rect x="5.5" y="7.5" width="21" height="19" rx="3" fill="var(--medical-tint)" />
      <path d="M6 12h20M11 5v5m10-5v5" />
      <rect
        x="17.5"
        y="16"
        width="5"
        height="5"
        rx="1"
        fill="var(--medical-shadow)"
        stroke="none"
      />
      <path d="M10 16.5h3m-3 4h3" strokeWidth="1.05" />
    </>
  ),
  payment: (
    <>
      <rect x="4.5" y="8" width="23" height="16" rx="3" fill="var(--medical-tint)" />
      <path d="M5 13h22" />
      <rect x="8" y="16.5" width="6" height="4" rx="1" fill="var(--medical-shadow)" stroke="none" />
      <path d="M19 19h4" strokeWidth="1.05" />
    </>
  ),
  cancelBooking: (
    <>
      <path
        d="M25 13V10a3 3 0 0 0-3-3H8a3 3 0 0 0-3 3v13a3 3 0 0 0 3 3h7"
        fill="var(--medical-tint)"
      />
      <path d="M10 5v4m10-4v4M5 12h19" />
      <circle cx="22" cy="22" r="6" fill="var(--medical-shadow)" />
      <path d="m20 20 4 4m0-4-4 4" />
    </>
  ),
  receipt: (
    <>
      <path d="M8 5h16v22l-4-2.5-4 2.5-4-2.5L8 27Z" fill="var(--medical-tint)" />
      <rect x="11" y="9" width="10" height="4" rx="1" fill="var(--medical-shadow)" stroke="none" />
      <path d="M12 17h8m-8 4h6" strokeWidth="1.05" />
    </>
  ),
  imaging: (
    <>
      <rect x="5.5" y="5.5" width="21" height="21" rx="6" fill="var(--medical-tint)" />
      <circle cx="16" cy="15.5" r="6.2" fill="var(--medical-shadow)" />
      <path d="M13.4 16.9h5.2l3.5 7.2H9.9Z" fill="var(--medical-tint)" />
    </>
  ),
  examBed: (
    <>
      <path d="M5 25v-7m22 7v-6m-22 3h22" />
      <path
        fill="var(--medical-tint)"
        d="m5 18 3-6.1a2.4 2.4 0 0 1 3.2-1l4.3 2.1H24a3 3 0 0 1 3 3v3H5Z"
      />
      <path d="M22 5.5v5m-2.5-2.5h5" />
      <path
        d="M12.7 15.5H24a1.5 1.5 0 0 1 1.5 1.5v.5H8Z"
        fill="var(--medical-shadow)"
        stroke="none"
      />
    </>
  ),
  records: (
    <>
      <path
        fill="var(--medical-tint)"
        d="M4.5 23.5V9a2.6 2.6 0 0 1 2.6-2.6h6l2.7 3H25a2.5 2.5 0 0 1 2.5 2.5v11.6a2.5 2.5 0 0 1-2.5 2.5H7a2.5 2.5 0 0 1-2.5-2.5Z"
      />
      <rect
        x="9"
        y="12.7"
        width="14"
        height="10"
        rx="2.3"
        fill="var(--medical-shadow)"
        stroke="none"
      />
      <path d="M16 14.5V21m-3.3-3.3h6.6" />
    </>
  ),
};

export type MedicalIconName = keyof typeof glyphs;

export function MedicalIcon({ name }: { name: MedicalIconName }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="medical-icon"
      data-medical-icon={name}
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {glyphs[name]}
    </svg>
  );
}
