// Mục 5.34: "Bệnh nhân của bác sĩ" là bệnh nhân có ít nhất một phiếu đã thanh toán với bác sĩ đó,
// kể cả phiếu sau này bị hủy. Dùng cho D6a, D6, D5b và quyền xem ảnh ở mục 5.9.

import { prisma } from './prisma.js';

export async function isDoctorsPatient(doctorId: number, patientId: number): Promise<boolean> {
  const match = await prisma.appointment.findFirst({
    where: {
      doctorId,
      patientId,
      OR: [{ status: 'PAID' }, { payment: { isNot: null } }],
    },
    select: { id: true },
  });

  return match !== null;
}
