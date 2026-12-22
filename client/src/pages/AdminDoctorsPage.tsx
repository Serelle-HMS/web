import { useId } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminTabs } from '../components/admin/AdminTabs';
import { DoctorAccountsTab } from './admin-doctors/DoctorAccountsTab';
import { DoctorBookingTab } from './admin-doctors/DoctorBookingTab';

const TABS = [
  { value: 'tai-khoan', label: 'Tài khoản' },
  { value: 'nhan-kham', label: 'Nhận khám' },
] as const;

/** A5 · Bác sĩ: hai tab giữ trên địa chỉ trang (?tab=). */
export function AdminDoctorsPage() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'nhan-kham' ? 'nhan-kham' : 'tai-khoan';
  const panelId = useId();

  return (
    <>
      <AdminTabs
        label="Bác sĩ"
        tabs={TABS}
        value={tab}
        panelId={panelId}
        // Đổi tab thì bỏ bộ lọc của tab kia.
        onChange={(next) => setParams(next === 'tai-khoan' ? {} : { tab: next }, { replace: true })}
      />
      <div id={panelId} role="tabpanel" className="flex flex-1 flex-col gap-3.5">
        {tab === 'tai-khoan' ? <DoctorAccountsTab /> : <DoctorBookingTab />}
      </div>
    </>
  );
}
