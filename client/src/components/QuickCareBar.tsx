import { useSyncExternalStore } from 'react';
import { CalendarDays, HeartPulse, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FEATURES } from '../lib/features';
import './QuickCareBar.css';

const allLinks = [
  { to: '/dat-lich/chuyen-khoa', text: 'Đặt lịch hẹn', Icon: CalendarDays },
  { to: '/goi-kham', text: 'Lựa chọn gói khám', Icon: HeartPulse },
  { to: '/#sr-lien-he', text: 'Liên hệ', Icon: Phone },
];

const links = allLinks.filter(({ to }) => to !== '/goi-kham' || FEATURES.healthPackages);

function subscribeToScroll(onScroll: () => void) {
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => window.removeEventListener('scroll', onScroll);
}

function isAtTop() {
  return window.scrollY <= 1;
}

export function QuickCareBar({ bookingPath }: { bookingPath?: string } = {}) {
  const visible = useSyncExternalStore(subscribeToScroll, isAtTop);

  return (
    <nav
      className="quick-care"
      aria-label="Tiện ích khám bệnh"
      data-visible={visible}
      inert={!visible}
    >
      {links.map(({ to, text, Icon }, index) => (
        <Link key={to} to={index === 0 && bookingPath ? bookingPath : to}>
          <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
          <span>{text}</span>
        </Link>
      ))}
    </nav>
  );
}
