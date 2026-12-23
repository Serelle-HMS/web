import type { AuditActor, AuditLogItem, AuditLogsResponse } from '../types';

export const MOCK_AUDIT_ACTORS: AuditActor[] = [
  { userId: 1, name: 'Quản trị viên', role: 'ADMIN' },
  { userId: 2, name: 'BS. Lý Thảo Nguyên', role: 'DOCTOR' },
  { userId: 3, name: 'ThS.BS. Phạm Hữu Khôi', role: 'DOCTOR' },
];

const [admin, nguyen, khoi] = MOCK_AUDIT_ACTORS as [AuditActor, AuditActor, AuditActor];
const byAdmin = { ...admin, subtitle: 'Quản trị hệ thống' };
const byNguyen = { ...nguyen, subtitle: 'Bác sĩ · Da liễu' };
const byKhoi = { ...khoi, subtitle: 'Bác sĩ · Tiêu hóa' };
const byPatient = {
  userId: 9,
  name: 'Nguyễn Thị Hoa',
  role: 'PATIENT' as const,
  subtitle: 'Bệnh nhân · BN000001',
};

/** Vài phút trước lúc mở trang, để bộ lọc "Hôm nay" luôn có dữ liệu. */
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const ITEMS: AuditLogItem[] = [
  {
    id: 6,
    createdAt: ago(4),
    actor: byAdmin,
    action: 'LOCK_ACCOUNT',
    targetLabel: 'Tài khoản bs.dalieu2@serelle.test',
  },
  {
    id: 5,
    createdAt: ago(18),
    actor: byKhoi,
    action: 'COMPLETE_RECORD',
    targetLabel: 'Hồ sơ khám #1284 · BN000001',
  },
  {
    id: 4,
    createdAt: ago(31),
    actor: byKhoi,
    action: 'OPEN_PATIENT_RECORD',
    targetLabel: 'Hồ sơ bệnh nhân BN000001',
  },
  {
    id: 3,
    createdAt: ago(55),
    actor: byAdmin,
    action: 'UPDATE_CATALOG',
    targetLabel: 'Chuyên khoa Da liễu',
  },
  { id: 2, createdAt: ago(62), actor: byPatient, action: 'LOGIN', targetLabel: 'Đăng nhập web' },
  {
    id: 1,
    createdAt: ago(90),
    actor: byNguyen,
    action: 'CREATE_RECORD',
    targetLabel: 'Hồ sơ khám #1283 · BN000007',
  },
];

const GROUP_OF: Record<AuditLogItem['action'], string> = {
  LOGIN: 'ACCOUNT',
  LOCK_ACCOUNT: 'ACCOUNT',
  UNLOCK_ACCOUNT: 'ACCOUNT',
  CREATE_DOCTOR: 'ACCOUNT',
  UPDATE_CATALOG: 'CATALOG',
  CREATE_RECORD: 'RECORD',
  UPDATE_RECORD: 'RECORD',
  COMPLETE_RECORD: 'RECORD',
  OPEN_PATIENT_RECORD: 'RECORD',
};

/** Lọc theo nhóm và người thực hiện; kỳ xem không lọc vì dữ liệu giả đều là mới nhất. */
export function getAdminAuditLogsMock(params: URLSearchParams): AuditLogsResponse {
  const group = params.get('group') ?? 'ALL';
  const actorUserId = Number(params.get('actorUserId'));
  const page = Number(params.get('page') ?? '1');
  const items = ITEMS.filter(
    (item) =>
      (group === 'ALL' || GROUP_OF[item.action] === group) &&
      (!actorUserId || item.actor.userId === actorUserId),
  );
  return {
    items: items.slice((page - 1) * 10, page * 10),
    page,
    pageSize: 10,
    total: items.length,
  };
}
