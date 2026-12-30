import { useEffect, useState } from 'react';
import { formatDateVN, nowVN } from '../lib/time';

/** Giờ và ngày hiện tại ở Việt Nam trên thanh trên cùng, cập nhật mỗi 30 giây. */
export function PortalClock() {
  const [now, setNow] = useState(() => nowVN());
  useEffect(() => {
    const id = window.setInterval(() => setNow(nowVN()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <time className="doctor-topbar__clock" dateTime={now.format('YYYY-MM-DDTHH:mm')}>
      <strong className="tabular-nums">{now.format('HH:mm')}</strong>
      <span aria-hidden="true"> · </span>
      {formatDateVN(now.format('YYYY-MM-DD'))}
    </time>
  );
}
