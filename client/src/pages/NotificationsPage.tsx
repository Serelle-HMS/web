import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, CreditCard, FileText, Pill, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient, ApiError } from '../api/client';
import type {
  Appointment,
  NotificationItem,
  NotificationsResponse,
  NotificationType,
} from '../api/types';
import { Button, EmptyState } from '../components';
import { formatDateVN, formatShortDateVN, formatTimeSlot, nowVN, todayVN } from '../lib/time';
import { ExamTicketModal } from './ExamTicketModal';

const BOOKING_PATH = '/dat-lich/chuyen-khoa';
// SE-60 dựng thẻ nhắc thuốc trong cột này; mỗi lịch nhắc đặt id `nhac-thuoc-<id>` và tabIndex={-1}.
const REMINDER_COLUMN_ID = 'nhac-thuoc';

const ICONS: Record<NotificationType, LucideIcon> = {
  MEDICATION_REMINDER: Pill,
  PAYMENT_SUCCESS: CreditCard,
  FOLLOW_UP: Calendar,
  RESULT_READY: FileText,
};

const CARD_CLASS = 'flex flex-col gap-4 rounded-lg border border-line bg-surface p-6';
const LINK_CLASS =
  'w-fit cursor-pointer text-body-14-medium text-forest underline underline-offset-4 hover:text-forest-hover';

function daysUntil(date: string): number {
  return nowVN(date).startOf('day').diff(nowVN().startOf('day'), 'day');
}

function formatSentAt(createdAt: string): string {
  const sent = nowVN(createdAt);
  return todayVN(createdAt) === todayVN()
    ? `Hôm nay, ${sent.format('HH:mm')}`
    : formatShortDateVN(sent.format('YYYY-MM-DD'));
}

function showReminder(reminderId: number) {
  const target =
    document.getElementById(`${REMINDER_COLUMN_ID}-${reminderId}`) ??
    document.getElementById(REMINDER_COLUMN_ID);
  target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  target?.focus({ preventScroll: true });
}

function UpcomingCard({
  appointment,
  onOpenTicket,
}: {
  appointment: Appointment | null;
  onOpenTicket: (appointmentId: number) => void;
}) {
  const days = appointment ? daysUntil(appointment.date) : 0;

  return (
    <section aria-labelledby="upcoming-title" className={CARD_CLASS}>
      <div className="flex items-center justify-between gap-4">
        <h2 id="upcoming-title" className="text-heading-20 text-ink">
          Lịch khám sắp tới
        </h2>
        {appointment && (
          <span className="rounded-full bg-sage px-2.5 py-1 text-caption-12-medium text-ink">
            {days > 0 ? `Còn ${days} ngày` : 'Hôm nay'}
          </span>
        )}
      </div>

      {appointment ? (
        <>
          <div className="flex flex-col gap-1">
            <p className="text-title-18 text-ink">
              {formatDateVN(appointment.date)}, {formatTimeSlot(appointment.timeSlot)}
            </p>
            <p className="text-body-14-medium text-ink">
              {[
                appointment.ticketNumber !== null &&
                  `STT ${String(appointment.ticketNumber).padStart(2, '0')}`,
                appointment.doctor.room?.replace(/^Phòng/, 'phòng'),
                `khoa ${appointment.specialty.name}`,
                [appointment.doctor.title, appointment.doctor.fullName].filter(Boolean).join(' '),
              ]
                .filter(Boolean)
                .join(', ')}
            </p>
            <p className="text-body-14 text-ink-secondary">
              {appointment.hasInsurance
                ? 'Đến trước 15 phút và mang thẻ BHYT.'
                : 'Đến trước 15 phút.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="secondary"
              size="sm"
              className="h-9"
              onClick={() => onOpenTicket(appointment.id)}
            >
              Xem phiếu khám
            </Button>
            {/* SE-56 thêm nút gửi thử email nhắc lịch (kèm nhãn Bản demo) ở đây. */}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-start gap-3">
          <p className="text-body-14 text-ink-secondary">Bạn chưa có lịch khám sắp tới.</p>
          <Link
            to={BOOKING_PATH}
            className="inline-flex h-10 items-center rounded-full bg-forest px-5 text-body-14-medium text-ink-on-brand hover:bg-forest-hover"
          >
            Đặt lịch khám
          </Link>
        </div>
      )}
    </section>
  );
}

function NotificationAction({
  item,
  onOpenTicket,
}: {
  item: NotificationItem;
  onOpenTicket: (appointmentId: number) => void;
}) {
  if (item.target.type === 'REMINDER') {
    return (
      <button type="button" className={LINK_CLASS} onClick={() => showReminder(item.target.id)}>
        Xem đơn thuốc
      </button>
    );
  }
  if (item.target.type === 'APPOINTMENT') {
    return (
      <button type="button" className={LINK_CLASS} onClick={() => onOpenTicket(item.target.id)}>
        Xem phiếu khám
      </button>
    );
  }
  // Nhắc tái khám cũng trỏ tới lượt khám cũ, nhưng nút của Figma là đặt lịch mới.
  return item.type === 'FOLLOW_UP' ? (
    <Link to={BOOKING_PATH} className={LINK_CLASS}>
      Đặt lịch tái khám
    </Link>
  ) : (
    <Link to={`/ket-qua-kham?appointmentId=${item.target.id}`} className={LINK_CLASS}>
      Xem kết quả
    </Link>
  );
}

function RecentCard({
  items,
  onOpenTicket,
}: {
  items: NotificationItem[];
  onOpenTicket: (appointmentId: number) => void;
}) {
  if (items.length === 0) {
    return (
      <EmptyState
        title="Chưa có thông báo nào"
        description="Thông báo thanh toán, kết quả khám và nhắc uống thuốc sẽ hiện ở đây."
      />
    );
  }

  return (
    <section aria-labelledby="recent-title" className={CARD_CLASS}>
      <h2 id="recent-title" className="text-heading-20 text-ink">
        Thông báo gần đây
      </h2>
      <ul className="flex flex-col divide-y divide-line">
        {items.map((item) => {
          const Icon = ICONS[item.type];
          return (
            <li key={item.id} className="flex gap-4 py-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-sage-50 text-forest">
                <Icon aria-hidden="true" className="size-[18px]" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex items-start gap-3">
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                    <h3 className="text-title-16 text-ink">{item.title}</h3>
                    {!item.isRead && (
                      <span className="rounded-full bg-sage-50 px-2 py-0.5 text-caption-12-medium text-forest">
                        Mới
                      </span>
                    )}
                  </div>
                  <time dateTime={item.createdAt} className="text-caption-12 text-ink-secondary">
                    {formatSentAt(item.createdAt)}
                  </time>
                </div>
                <p className="text-body-14 text-ink-secondary">{item.body}</p>
                <NotificationAction item={item} onOpenTicket={onOpenTicket} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const [ticketId, setTicketId] = useState<number | null>(null);
  const markedRead = useRef(false);
  const list = useQuery({
    queryKey: ['notifications', 'list'],
    queryFn: ({ signal }) =>
      apiClient.get<NotificationsResponse>('/api/me/notifications', { signal }),
    // Tải lại giữa chừng sẽ làm mất nhãn "Mới" của những dòng người dùng đang đọc.
    refetchOnWindowFocus: false,
    retry: false,
  });
  const loaded = list.isSuccess && list.isFetchedAfterMount;

  useEffect(() => {
    if (!loaded || markedRead.current) return;
    markedRead.current = true;
    void apiClient
      .post('/api/me/notifications/read-all')
      .then(async () => {
        const unreadKey = ['notifications', 'unread-count'];
        await queryClient.cancelQueries({ queryKey: unreadKey });
        queryClient.setQueryData(unreadKey, { count: 0 });
      })
      // Thao tác nền: nếu lỗi thì số trên chuông giữ nguyên và lần mở sau thử lại.
      .catch(() => undefined);
  }, [loaded, queryClient]);

  const forbidden =
    list.error instanceof ApiError && (list.error.status === 403 || list.error.status === 404);

  return (
    <section
      aria-labelledby="notifications-title"
      className="flex flex-col gap-8 py-2 min-[1250px]:-mx-6"
    >
      <h1 id="notifications-title" className="text-heading-32 text-ink">
        Thông báo và nhắc thuốc
      </h1>

      {list.isPending ? (
        <p role="status" className="text-body-14 text-ink-secondary">
          Đang tải thông báo…
        </p>
      ) : list.isError ? (
        <EmptyState
          title="Chưa tải được thông báo"
          description={list.error.message}
          action={
            forbidden ? (
              <Link to="/" className={LINK_CLASS}>
                Về trang chính
              </Link>
            ) : (
              <Button onClick={() => void list.refetch()}>Thử lại</Button>
            )
          }
        />
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_408px]">
          <div className="flex flex-col gap-6">
            <UpcomingCard appointment={list.data.upcoming} onOpenTicket={setTicketId} />
            <RecentCard items={list.data.items} onOpenTicket={setTicketId} />
          </div>
          <aside
            id={REMINDER_COLUMN_ID}
            aria-label="Nhắc uống thuốc"
            tabIndex={-1}
            className="rounded-lg focus-visible:ring-2 focus-visible:ring-line-strong"
          />
        </div>
      )}

      <ExamTicketModal appointmentId={ticketId} onClose={() => setTicketId(null)} />
    </section>
  );
}
