import { useQuery } from '@tanstack/react-query';
import { Check, Info } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { apiClient } from '../api/client';
import type { Specialty } from '../api/types';
import { BookingSummary, Button, EmptyState, Modal } from '../components';
import { formatVND } from '../lib/time';
import { OrganDisplay } from '../components/glass/OrganDisplay';
import { SPECIALTY_DOCTOR_PROFILES } from '../lib/specialty-doctor-profiles';
import { SPECIALTY_ORGANS } from '../lib/specialty-paths';
import { BookingFrame } from './BookingFrame';

export function BookingSpecialtyPage() {
  const [params, setParams] = useSearchParams();
  const [details, setDetails] = useState<Specialty>();
  const detailsTrigger = useRef<HTMLButtonElement>(null);
  const navigate = useNavigate();
  const specialties = useQuery({
    queryKey: ['specialties'],
    queryFn: async ({ signal }) => {
      const response = await apiClient.get<Specialty[]>('/api/specialties', { signal });
      if (!Array.isArray(response)) throw new Error('Invalid specialty list');
      return response;
    },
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

  return (
    <BookingFrame
      step={1}
      title="Bạn muốn khám chuyên khoa nào?"
      subtitle="Chọn chuyên khoa phù hợp với nhu cầu của bạn."
    >
      <div className="booking-columns">
        <div>
          {specialties.isPending ? (
            <p className="mt-8 text-ink-secondary" role="status">
              Đang tải chuyên khoa…
            </p>
          ) : specialties.isError ? (
            <div className="mt-8 rounded-lg border border-line p-5">
              <p role="alert">Chưa tải được danh sách chuyên khoa.</p>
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
              <fieldset className="booking-specialties">
                <legend className="sr-only">Chuyên khoa khám</legend>
                {list.map((specialty) => {
                  const { id, name, shortDescription, price } = specialty;
                  const active = selected?.id === id;
                  return (
                    <article key={id} className="booking-specialty">
                      <label>
                        <input
                          type="radio"
                          name="specialtyId"
                          value={id}
                          checked={active}
                          onChange={() => selectSpecialty(id)}
                          aria-label={name}
                          className="sr-only"
                        />
                        {SPECIALTY_ORGANS[id] && <OrganDisplay organ={SPECIALTY_ORGANS[id]} />}
                        {active && (
                          <span className="booking-specialty__check">
                            <Check size={14} aria-hidden="true" />
                          </span>
                        )}
                        <span className="booking-specialty__name">{name}</span>
                        <span className="booking-muted">{shortDescription}</span>
                      </label>
                      <span className="text-body-14-medium">{formatVND(price)}</span>
                      <button
                        type="button"
                        className="w-fit cursor-pointer text-left text-body-14 underline"
                        aria-label={`Xem chi tiết ${name}`}
                        onClick={(event) => {
                          detailsTrigger.current = event.currentTarget;
                          setDetails(specialty);
                        }}
                      >
                        Xem chi tiết
                      </button>
                    </article>
                  );
                })}
              </fieldset>
            </>
          )}
        </div>
        <BookingSummary
          compact
          specialtyName={selected?.name}
          price={selected?.price}
          footer={
            <button
              type="button"
              className="booking-button"
              disabled={!selected}
              onClick={() => {
                if (selected) navigate(`/dat-lich/bac-si?specialtyId=${selected.id}`);
              }}
            >
              Tiếp tục
            </button>
          }
        />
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
            {(SPECIALTY_DOCTOR_PROFILES[details.id]?.length ?? 0) > 0 && (
              <div className="booking-reference">
                <h3 className="text-title-16">Bác sĩ tham khảo</h3>
                <p className="booking-muted">Hồ sơ từ BVĐK Tâm Anh.</p>
                <ul className="booking-reference__list">
                  {SPECIALTY_DOCTOR_PROFILES[details.id].map(({ name, slug, image }) => (
                    <li key={slug}>
                      <img
                        src={`/images/doctors/${image}.webp`}
                        alt=""
                        width={36}
                        height={42}
                        loading="lazy"
                      />
                      <a
                        href={`https://tamanhhospital.vn/chuyen-gia/${slug}/`}
                        className="hover:underline"
                      >
                        {name}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {details.note && (
              <p className="flex gap-2.5 rounded-md border border-line p-3 text-ink-secondary">
                <Info size={18} className="shrink-0" aria-hidden="true" />
                {details.note}
              </p>
            )}
          </div>
        </Modal>
      )}
    </BookingFrame>
  );
}
