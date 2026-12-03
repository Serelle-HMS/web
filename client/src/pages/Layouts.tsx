import { Outlet } from 'react-router-dom';
import { DoctorSidebar, Footer, Header } from '../components';

export function PublicOrPatientLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Header />
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-6 py-10">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export function DoctorLayout() {
  return (
    <div className="flex min-h-screen bg-canvas">
      <DoctorSidebar />
      <main className="flex-1 px-10 py-10">
        <Outlet />
      </main>
    </div>
  );
}
