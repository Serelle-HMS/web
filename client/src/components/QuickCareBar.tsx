import { useSyncExternalStore } from 'react';
import { BookOpen, CalendarDays, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import './QuickCareBar.css';

const links = [
  { to: '/dat-lich/chuyen-khoa', text: 'Đặt lịch hẹn', Icon: CalendarDays },
  { to: '/huong-dan-dat-lich', text: 'Hướng dẫn đặt lịch', Icon: BookOpen },
  { to: '/#sr-lien-he', text: 'Liên hệ', Icon: Phone },
];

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
