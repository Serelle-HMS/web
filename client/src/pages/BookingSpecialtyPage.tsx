import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiError, apiClient } from '../api/client';
import type { Specialty } from '../api/types';
import { BookingSummary, Button, EmptyState, Modal, Stepper } from '../components';
import { useAuth } from '../contexts/AuthContext';
import { formatVND } from '../lib/time';
import { useBookingProfileRedirect } from './useBookingProfileRedirect';

export function BookingSpecialtyPage() {
  const [params, setParams] = useSearchParams();
  const [details, setDetails] = useState<Specialty>();
  const detailsTrigger = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { user } = useAuth();
  const needsProfile = user?.hasProfile === false;
  useBookingProfileRedirect(needsProfile, pathname + search);
  const specialties = useQuery({
    queryKey: ['specialties'],
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<Specialty[]>('/api/specialties', { signal });
      if (!Array.isArray(response)) throw new Error('Invalid specialty list');
      return response;
    },
    enabled: !needsProfile,
    retry: false,
  });
  const list = specialties.data ?? [];
  const selected = list.find(({ id }) => String(id) === params.get('specialtyId'));

  function selectSpecialty(id: number) {
    setParams({ specialtyId: String(id) }, { replace: true });
  }

  function closeDetails() {
    setDetails(undefined);
    detailsTrigger.current?.focus();
  }

  if (needsProfile) return null;

  return (
    <section aria-labelledby="booking-specialty-title" className="min-[1250px]:-mx-6">
      <Stepper currentStep={1} />
      <div className="mt-12 grid grid-cols-[minmax(0,1fr)_360px] items-start gap-8">
        <div>
          <h1 id="booking-specialty-title" className="text-heading-32 text-forest">
            Bạn muốn khám chuyên khoa nào?
          </h1>
          {list.length > 0 && (
            <p className="mt-1 text-body-16 text-ink-secondary">
              {list.length} chuyên khoa, khám từ Thứ 2 đến Thứ 6
            </p>
          )}

          {specialties.isPending ? (
            <p className="mt-8 text-ink-secondary" role="status">
              Đang tải chuyên khoa…
            </p>
          ) : specialties.isError ? (
            <div className="mt-8 rounded-lg border border-line p-5">
              <p role="alert">
                {specialties.error instanceof ApiError
                  ? specialties.error.message
                  : 'Chưa tải được danh sách chuyên khoa.'}
              </p>
              <Button
                className="mt-3"
                variant="secondary"
                onClick={() => void specialties.refetch()}
              >
                Thử lại
              </Button>
            </div>
          ) : list.length === 0 ? (
            <EmptyState
              className="mt-8"
              title="Chưa có chuyên khoa"
              description="Danh sách chuyên khoa hiện đang trống."
            />
          ) : (
            <>
              <fieldset className="mt-8 grid grid-cols-2 gap-x-8 gap-y-6">
                <legend className="sr-only">Chuyên khoa khám</legend>
                {list.map((specialty) => {
                  const { id, name, shortDescription, price } = specialty;
                  const active = selected?.id === id;
                  return (
                    <article
                      key={id}
                      className={`relative rounded-lg border px-6 py-5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-line-strong ${active ? 'border-forest bg-sage' : 'border-line bg-surface'}`}
                    >
                      <label className="block cursor-pointer">
                        <input
                          type="radio"
                          name="specialtyId"
                          value={id}
                          checked={active}
                          onChange={() => selectSpecialty(id)}
                          aria-label={name}
                          className="sr-only"
                        />
                        <span aria-hidden="true" className="absolute inset-0 rounded-lg" />
                        <span className="flex items-center justify-between gap-2 text-heading-20 text-forest">
                          {name}
                          {active && (
                            <span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-forest text-ink-on-brand">
                              <img src="/images/booking/specialty-check.svg" alt="" />
                            </span>
                          )}
                        </span>
                        <span className="mt-1.5 block text-body-14 text-ink-secondary">
                          {shortDescription}
                        </span>
                      </label>
                      <div className="mt-5 flex items-center justify-between gap-3">
                        <span className="text-body-16-medium tabular-nums">{formatVND(price)}</span>
                        <button
                          type="button"
                          className="relative cursor-pointer text-body-14-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
                          aria-label={`Xem chi tiết ${name}`}
                          onClick={(event) => {
                            detailsTrigger.current = event.currentTarget;
                            setDetails(specialty);
                          }}
                        >
                          Xem chi tiết
                        </button>
                      </div>
                    </article>
                  );
                })}
              </fieldset>
              <div className="mt-8 flex justify-end">
                <Button
                  size="lg"
                  variant="secondary"
                  disabled={!selected}
                  onClick={() => {
                    if (selected) navigate(`/dat-lich/bac-si?specialtyId=${selected.id}`);
                  }}
                >
                  Tiếp tục
                </Button>
              </div>
            </>
          )}
        </div>
        <BookingSummary compact specialtyName={selected?.name} price={selected?.price} />
      </div>

      {details && (
        <Modal
          open
          title={`Chuyên khoa ${details.name}`}
          onClose={closeDetails}
          maxWidthClass="max-w-[560px]"
          actions={
            <>
              <Button variant="secondary" onClick={closeDetails} autoFocus>
                Đóng
              </Button>
              <Button
                onClick={() => {
                  selectSpecialty(details.id);
                  closeDetails();
                }}
              >
                Chọn chuyên khoa này
              </Button>
            </>
          }
        >
          <div className="space-y-3">
            <p className="inline-block rounded-full bg-sage px-3 py-1">
              Giá khám: {formatVND(details.price)} / lượt
            </p>
            <div>
              <h3 className="text-title-16">Phạm vi khám</h3>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-ink-secondary">
                {details.scope.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            {details.doctors.length > 0 && (
              <div>
                <h3 className="text-title-16">Bác sĩ phụ trách</h3>
                <p className="mt-1">
                  {details.doctors
                    .map(({ fullName, title, room }) => `${title} ${fullName} (${room})`)
                    .join(' và ')}
                </p>
              </div>
            )}
            {details.note && (
              <p className="flex gap-2.5 rounded-md border border-line p-3 text-ink-secondary">
                <img
                  src="/images/booking/specialty-info.svg"
                  alt=""
                  className="shrink-0 self-start"
                />
                {details.note}
              </p>
            )}
          </div>
        </Modal>
      )}
    </section>
  );
}
