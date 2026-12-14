import { Link, Outlet } from 'react-router-dom';
import { Logo } from '../components';

export function AuthLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="flex h-20 shrink-0 items-center px-6 sm:px-10">
        <Link to="/" aria-label="SERELLE – Trang chủ">
          <Logo />
        </Link>
      </header>
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  );
}
