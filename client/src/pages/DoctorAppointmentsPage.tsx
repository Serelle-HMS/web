import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiError, apiClient } from '../api/client';
import type { DoctorAppointmentDetail, DoctorDayAppointments, VisitStatus } from '../api/types';
import { AllergyAlert, Button, DateField, EmptyState, Select, StatusChip } from '../components';
import { formatAllergyLabel, GENDER_LABELS, VISIT_STATUS_LABELS } from '../lib/labels';
import {
  addDays,
  dayjs,
  formatDateVN,
  formatShortDateVN,
  formatTimeSlot,
  todayVN,
} from '../lib/time';

const statuses: VisitStatus[] = ['WAITING', 'ARRIVED', 'IN_PROGRESS', 'COMPLETED', 'NO_SHOW'];
function validDate(value: string | null): value is string {
  return Boolean(
    value &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    dayjs(value).isValid() &&
    dayjs(value).format('YYYY-MM-DD') === value,
  );
}
function message(error: unknown) {
  return error instanceof ApiError ? error.message : 'Không thể tải dữ liệu. Vui lòng thử lại.';
}

export function DoctorAppointmentsPage() {
  const [params, setParams] = useSearchParams();
  const queryDate = params.get('date');
  const date = validDate(queryDate) ? queryDate : todayVN();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const day = useQuery({
    queryKey: ['doctor', 'appointments', date],
    queryFn: ({ signal }) =>
      apiClient.get<DoctorDayAppointments>(`/api/doctor/appointments?date=${date}`, { signal }),
    retry: false,
  });
  const selectedForDate =
    day.data?.date === date &&
    day.data.slots.some((slot) => slot.appointments.some((item) => item.id === selectedId))
      ? selectedId
      : null;
  const detail = useQuery({
    queryKey: ['doctor', 'appointment', selectedForDate],
    queryFn: ({ signal }) =>
      apiClient.get<DoctorAppointmentDetail>(`/api/doctor/appointments/${selectedForDate}`, {
        signal,
      }),
    enabled: selectedForDate !== null,
    retry: false,
  });
  function setDate(nextDate: string) {
    if (!validDate(nextDate)) return;
    const next = new URLSearchParams(params);
    next.set('date', nextDate);
    setParams(next);
    setSelectedId(null);
  }
  const total = day.data?.slots.reduce((sum, slot) => sum + slot.appointments.length, 0) ?? 0;
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-heading-32 text-forest">Lịch hẹn hôm nay</h1>
        <p className="mt-2 text-ink-secondary">{formatDateVN(date)}</p>
      </div>
      <div className="flex items-end gap-3">
        <Button variant="secondary" onClick={() => setDate(addDays(date, -1))}>
          Ngày trước
        </Button>
        <DateField
          label="Ngày khám"
          value={date}
          onChange={(event) => setDate(event.target.value)}
        />
        <Button variant="secondary" onClick={() => setDate(addDays(date, 1))}>
          Ngày sau
        </Button>
        <Button variant="ghost" onClick={() => setDate(todayVN())}>
          Hôm nay
        </Button>
      </div>
      {day.isPending ? (
        <p role="status">Đang tải lịch hẹn...</p>
      ) : day.isError ? (
        <div>
          <p role="alert">{message(day.error)}</p>
          <Button onClick={() => void day.refetch()}>Thử lại</Button>
        </div>
      ) : (
        day.data && (
          <>
            <div className="grid grid-cols-5 gap-3">
              {statuses.map((status) => (
                <div key={status} className="rounded-lg border border-line bg-surface p-4">
                  <p className="text-body-14 text-ink-secondary">{VISIT_STATUS_LABELS[status]}</p>
                  <p className="mt-2 text-heading-24 text-forest">{day.data.counts[status]}</p>
                </div>
              ))}
            </div>
            {!total ? (
              <EmptyState
                title="Không có lịch hẹn"
                description="Không có bệnh nhân trong ngày đã chọn."
              />
            ) : (
              <div className="grid grid-cols-[minmax(0,1fr)_360px] items-start gap-6">
                <div className="space-y-4">
                  {day.data.slots.map((slot) => (
                    <section
                      key={slot.timeSlot}
                      className="overflow-hidden rounded-lg border border-line bg-surface"
                    >
                      <h2 className="bg-mist px-4 py-3 text-title-16">
                        {formatTimeSlot(slot.timeSlot)} · {slot.booked}/{slot.capacity}
                      </h2>
                      {slot.appointments.length === 0 ? (
                        <p className="p-4 text-ink-secondary">Không có lịch hẹn</p>
                      ) : (
                        <ul>
                          {slot.appointments.map((item) => (
                            <li
                              key={item.id}
                              className={`border-t border-line ${selectedForDate === item.id ? 'bg-sage' : ''}`}
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedId(item.id)}
                                className="flex w-full items-center justify-between gap-3 p-4 text-left"
                              >
                                <span>
                                  <span className="font-semibold text-forest">
                                    {item.ticketNumber ?? '—'} · {item.patient.fullName}
                                  </span>
                                  <span className="mt-1 block text-body-14 text-ink-secondary">
                                    {item.patient.patientCode} ·{' '}
                                    {GENDER_LABELS[item.patient.gender]} · {item.patient.birthYear}{' '}
                                    · {item.hasInsurance ? 'Có BHYT' : 'Không BHYT'}
                                  </span>
                                  <span className="mt-1 block text-body-14">
                                    {formatAllergyLabel(
                                      item.patient.allergyStatus,
                                      item.patient.allergyNote,
                                    )}
                                  </span>
                                </span>
                                <StatusChip status={item.visitStatus} />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  ))}
                </div>
                <aside
                  aria-label="Chi tiết lịch hẹn"
                  className="rounded-lg border border-line bg-surface p-6"
                >
                  {selectedForDate === null ? (
                    <p className="text-ink-secondary">Chọn một bệnh nhân để xem chi tiết.</p>
                  ) : detail.isPending ? (
                    <p role="status">Đang tải thông tin bệnh nhân...</p>
                  ) : detail.isError ? (
                    <div>
                      <p role="alert">{message(detail.error)}</p>
                      <Button onClick={() => void detail.refetch()}>Thử lại</Button>
                    </div>
                  ) : (
                    detail.data && (
                      <div className="space-y-4">
                        <div>
                          <h2 className="text-heading-20 text-forest">
                            {detail.data.patient.fullName}
                          </h2>
                          <p className="text-ink-secondary">
                            {detail.data.patient.patientCode} · Số thứ tự{' '}
                            {detail.data.ticketNumber ?? '—'}
                          </p>
                          <p>
                            {detail.data.hasInsurance ? 'Có BHYT' : 'Không BHYT'} ·{' '}
                            {detail.data.patient.phone}
                          </p>
                        </div>
                        <AllergyAlert
                          status={detail.data.patient.allergyStatus}
                          note={detail.data.patient.allergyNote}
                        />
                        <div>
                          <h3 className="text-title-16">Lần khám trước</h3>
                          {detail.data.previousVisit ? (
                            <>
                              <p>
                                {formatShortDateVN(detail.data.previousVisit.date)} ·{' '}
                                {detail.data.previousVisit.specialty.name}
                              </p>
                              <p>{detail.data.previousVisit.summary}</p>
                              <ul>
                                {detail.data.previousVisit.images.map((image) => (
                                  <li key={image.id}>
                                    <a
                                      href={image.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-forest underline"
                                    >
                                      {image.name}
                                    </a>
                                  </li>
                                ))}
                              </ul>
                            </>
                          ) : (
                            <p className="text-ink-secondary">Chưa có lần khám trước.</p>
                          )}
                        </div>
                        <Select
                          label="Trạng thái lượt khám"
                          disabled
                          title="Có ở Sprint 2"
                          value={detail.data.visitStatus}
                          options={statuses.map((status) => ({
                            value: status,
                            label: VISIT_STATUS_LABELS[status],
                          }))}
                        />
                        <div className="flex flex-col gap-2">
                          <Link
                            className="text-forest underline"
                            to={`/bac-si/nhap-ket-qua/${detail.data.id}`}
                          >
                            Nhập kết quả khám
                          </Link>
                          <Link
                            className="text-forest underline"
                            to={`/bac-si/benh-nhan/${detail.data.patient.id}`}
                          >
                            Mở hồ sơ bệnh nhân
                          </Link>
                        </div>
                      </div>
                    )
                  )}
                </aside>
              </div>
            )}
          </>
        )
      )}
    </section>
  );
}
