import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError, apiClient } from '../api/client';
import type { DoctorCard as Doctor, SlotInfo, Specialty } from '../api/types';
import { BookingCalendar } from '../components/BookingCalendar';
import {
  BookingSummary,
  Button,
  DoctorCard,
  EmptyState,
  Modal,
  Stepper,
  TimeSlot,
} from '../components';
import { useAuth } from '../contexts/AuthContext';
import { TIME_SLOTS, type TimeSlot as Slot } from '../lib/rules';
import { formatDateVN, formatTimeSlot, isWeekday, isWithinBookingWindow } from '../lib/time';
import { useBookingProfileRedirect } from './useBookingProfileRedirect';

function message(error: unknown) {
  return error instanceof ApiError
    ? error.message
    : 'Không thể tải dữ liệu. Vui lòng kiểm tra kết nối và thử lại.';
}

export function BookingDoctorPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const needsProfile = user?.hasProfile === false;
  useBookingProfileRedirect(needsProfile, location.pathname + location.search);
  const [details, setDetails] = useState<Doctor | null>(null);
  const specialtyId = Number(params.get('specialtyId'));
  const validSpecialtyId = Number.isSafeInteger(specialtyId) && specialtyId > 0;
  const dateValue = params.get('date');
  const date =
    dateValue && isWithinBookingWindow(dateValue) && isWeekday(dateValue) ? dateValue : null;
  const doctorId = Number(params.get('doctorId'));
  const specialties = useQuery({
    queryKey: ['specialties'],
    queryFn: ({ signal }) => apiClient.get<Specialty[]>('/api/specialties', { signal }),
    enabled: validSpecialtyId && !needsProfile,
    retry: false,
  });
  const specialty = specialties.data?.find((item) => item.id === specialtyId);
  const doctors = useQuery({
    queryKey: ['specialties', specialtyId, 'doctors', date],
    queryFn: ({ signal }) =>
      apiClient.get<Doctor[]>(`/api/specialties/${specialtyId}/doctors?date=${date}`, { signal }),
    enabled: Boolean(specialty && date && !needsProfile),
    retry: false,
  });
  const doctor = doctors.data?.find((item) => item.id === doctorId);
  const slots = useQuery({
    queryKey: ['doctors', doctor?.id, 'slots', date],
    queryFn: ({ signal }) =>
      apiClient.get<SlotInfo[]>(`/api/doctors/${doctor!.id}/slots?date=${date}`, { signal }),
    enabled: Boolean(doctor && date && !needsProfile),
    retry: false,
  });
  const selectedSlot = slots.data?.find(
    (slot) =>
      slot.timeSlot === params.get('timeSlot') &&
      (slot.state === 'AVAILABLE' || slot.state === 'ALMOST_FULL'),
  );

  function updateSelection(updates: { date?: string; doctorId?: number; timeSlot?: Slot }) {
    const next = new URLSearchParams(params);
    if (updates.date !== undefined) {
      next.set('date', updates.date);
      next.delete('doctorId');
      next.delete('timeSlot');
    }
    if (updates.doctorId !== undefined) {
      next.set('doctorId', String(updates.doctorId));
      next.delete('timeSlot');
    }
    if (updates.timeSlot !== undefined) next.set('timeSlot', updates.timeSlot);
    setParams(next, { replace: true });
  }
  if (needsProfile) return null;
  if (!validSpecialtyId)
    return (
      <EmptyState
        title="Chưa chọn chuyên khoa"
        description="Vui lòng chọn chuyên khoa trước khi chọn lịch khám."
        action={
          <Link to="/dat-lich/chuyen-khoa" className="text-forest underline">
            Chọn chuyên khoa
          </Link>
        }
      />
    );
  if (specialties.isPending) return <p role="status">Đang tải chuyên khoa...</p>;
  if (specialties.isError)
    return (
      <div>
        <p role="alert">{message(specialties.error)}</p>
        <Button onClick={() => void specialties.refetch()}>Thử lại</Button>
      </div>
    );
  if (!specialty)
    return (
      <EmptyState
        title="Không tìm thấy chuyên khoa"
        description="Vui lòng chọn lại chuyên khoa."
        action={
          <Link to="/dat-lich/chuyen-khoa" className="text-forest underline">
            Chọn chuyên khoa
          </Link>
        }
      />
    );

  return (
    <section className="min-[1250px]:-mx-6">
      <Stepper currentStep={2} />
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)_360px] items-start gap-8">
        <div className="space-y-6">
          <div>
            <h1 className="text-heading-32 text-forest">Chọn lịch khám</h1>
            <p className="mt-2 text-ink-secondary">
              Chọn ngày, bác sĩ và khung giờ phù hợp với bạn.
            </p>
            <Link
              className="mt-2 inline-block text-forest underline"
              to={`/dat-lich/chuyen-khoa?specialtyId=${specialty.id}`}
            >
              Đổi chuyên khoa
            </Link>
          </div>
          <BookingCalendar value={date} onChange={(next) => updateSelection({ date: next })} />
          {date && (
            <div className="space-y-4">
              <h2 className="text-heading-20 text-forest">Bác sĩ khám ngày {formatDateVN(date)}</h2>
              {doctors.isPending ? (
                <p role="status">Đang tải danh sách bác sĩ...</p>
              ) : doctors.isError ? (
                <div>
                  <p role="alert">{message(doctors.error)}</p>
                  <Button onClick={() => void doctors.refetch()}>Thử lại</Button>
                </div>
              ) : doctors.data?.length === 0 ? (
                <EmptyState
                  title="Không có bác sĩ còn lịch"
                  description="Vui lòng chọn ngày khác."
                />
              ) : (
                doctors.data?.map((item) => (
                  <DoctorCard
                    key={item.id}
                    name={`${item.title} ${item.fullName}`}
                    meta={[item.room, item.floor, item.experience].filter(Boolean).join(' · ')}
                    avatarUrl={item.avatarUrl}
                    selected={doctor?.id === item.id}
                    onSelect={() => updateSelection({ doctorId: item.id })}
                    onViewProfile={() => setDetails(item)}
                  >
                    <h3 className="mb-3 text-title-16">Chọn khung giờ</h3>
                    {slots.isPending ? (
                      <p role="status">Đang tải khung giờ...</p>
                    ) : slots.isError ? (
                      <div>
                        <p role="alert">{message(slots.error)}</p>
                        <Button onClick={() => void slots.refetch()}>Thử lại</Button>
                      </div>
                    ) : slots.data?.length === 0 ? (
                      <EmptyState
                        title="Chưa có khung giờ"
                        description="Vui lòng chọn bác sĩ hoặc ngày khác."
                      />
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        {slots.data
                          ?.filter((slot) => TIME_SLOTS.includes(slot.timeSlot))
                          .map((slot) => (
                            <TimeSlot
                              key={slot.timeSlot}
                              timeRange={formatTimeSlot(slot.timeSlot)}
                              state={
                                selectedSlot?.timeSlot === slot.timeSlot
                                  ? 'selected'
                                  : slot.state === 'ALMOST_FULL'
                                    ? 'almost-full'
                                    : (slot.state.toLowerCase() as 'available' | 'full' | 'passed')
                              }
                              subtitle={
                                slot.state === 'AVAILABLE' || slot.state === 'ALMOST_FULL'
                                  ? `Còn ${slot.remaining} chỗ`
                                  : undefined
                              }
                              onClick={() => updateSelection({ timeSlot: slot.timeSlot })}
                            />
                          ))}
                      </div>
                    )}
                  </DoctorCard>
                ))
              )}
            </div>
          )}
          <div className="flex justify-end">
            <Button
              size="lg"
              disabled={!date || !doctor || !selectedSlot}
              onClick={() => {
                if (!date || !doctor || !selectedSlot) return;
                const query = new URLSearchParams({
                  doctorId: String(doctor.id),
                  date,
                  timeSlot: selectedSlot.timeSlot,
                });
                void navigate(`/dat-lich/xac-nhan?${query}`);
              }}
            >
              Tiếp tục
            </Button>
          </div>
        </div>
        <BookingSummary
          specialtyName={specialty.name}
          price={specialty.price}
          dateLabel={date ? formatDateVN(date) : null}
          doctorName={doctor ? `${doctor.title} ${doctor.fullName}` : null}
          room={doctor?.room}
          timeSlotLabel={selectedSlot ? formatTimeSlot(selectedSlot.timeSlot) : null}
        />
      </div>
      {details && (
        <Modal
          open
          title={`${details.title} ${details.fullName}`}
          onClose={() => setDetails(null)}
          actions={<Button onClick={() => setDetails(null)}>Đóng</Button>}
        >
          <div className="space-y-3">
            <p>
              {details.room} · {details.floor}
            </p>
            <p>{details.experience}</p>
            <p>{details.scopeText}</p>
            <p>{details.tags.join(' · ')}</p>
          </div>
        </Modal>
      )}
    </section>
  );
}
