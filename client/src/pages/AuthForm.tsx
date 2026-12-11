import type { ReactNode } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Logo } from '../components';
import './AuthForm.css';

export function AuthLayout() {
  return (
    <div data-mode="light" className="auth-layout">
      <header className="auth-layout__header">
        <Link to="/" aria-label="SERELLE, về trang chủ">
          <Logo />
        </Link>
      </header>
      <main className="auth-layout__main">
        <Outlet />
      </main>
    </div>
  );
}

export function AuthForm({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="auth-form" aria-labelledby="auth-form-title">
      <h1 id="auth-form-title">{title}</h1>
      {children}
    </section>
  );
}
