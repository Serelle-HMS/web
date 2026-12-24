export function schedulePath(
  specialtyId: number,
  doctorId?: number,
  date?: string,
  extra?: { followUpFrom?: number; reason?: string },
) {
  const params = new URLSearchParams({ specialtyId: String(specialtyId) });
  if (doctorId) {
    params.set('doctorId', String(doctorId));
    params.set('preferredDoctorId', String(doctorId));
  }
  if (date) params.set('date', date);
  if (extra?.followUpFrom) params.set('followUpFrom', String(extra.followUpFrom));
  if (extra?.reason) params.set('reason', extra.reason);
  return '/dat-lich/bac-si?' + params;
}
