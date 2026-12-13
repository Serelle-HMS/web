import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const steps = [
  {
    title: 'Chọn chuyên khoa',
    description:
      'Mở Đặt lịch khám và chọn 1 trong 6 chuyên khoa. Giá khám cố định 150.000 đ, riêng Thần kinh 300.000 đ.',
  },
  {
    title: 'Chọn ngày, bác sĩ và giờ',
    description:
      'Chọn ngày trên lịch (Thứ 2 – Thứ 6, đặt trước tối đa 30 ngày), xem các bác sĩ còn lịch hôm đó rồi chọn một khung 2 tiếng. Mỗi khung nhận tối đa 15 người; khung sắp đầy hoặc hết chỗ được đánh dấu rõ.',
  },
  {
    title: 'Xác nhận và thanh toán',
    description:
      'Kiểm tra thông tin, cho biết bạn có thẻ BHYT hay không, rồi bấm Xác nhận và thanh toán. Thanh toán bằng chuyển khoản QR hoặc ví điện tử.',
  },
  {
    title: 'Nhận phiếu và đi khám',
    description:
      'Bạn nhận ngay số thứ tự và phiếu khám điện tử qua email; hệ thống nhắc lịch trước 1 ngày. Sau buổi khám, xem chẩn đoán, ảnh cận lâm sàng và đơn thuốc trong Kết quả khám, và bật nhắc uống thuốc trong Thông báo.',
  },
];

const notes = [
  {
    title: 'Giờ khám',
    description:
      'Thứ 2 – Thứ 6, các khung 07:00–09:00, 09:00–11:00, 13:00–15:00, 15:00–17:00. Nghỉ Thứ 7 và Chủ nhật.',
  },
  {
    title: 'Hủy lịch',
    description:
      'Hủy được trong Lịch hẹn trước khi bạn đến phòng khám. Phiếu đã thanh toán được hoàn tiền.',
  },
  {
    title: 'Hóa đơn',
    description: 'Tải hóa đơn PDF trong Lịch hẹn.',
  },
];

export function BookingGuidePage() {
  const { user } = useAuth();
  const bookingPath = user?.role === 'PATIENT' ? '/dat-lich/chuyen-khoa' : '/dang-nhap';

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-12 px-6 py-12 md:px-12 xl:px-[120px] xl:py-16">
      <div className="flex flex-col gap-3">
        <h1 className="text-heading-40">Đặt lịch khám trong 4 bước</h1>
        <p className="text-ink-secondary">
          Chỉ mất vài phút, không cần giấy tờ, không cần nhập số thẻ BHYT.
        </p>
      </div>
      <ol className="divide-y divide-line" role="list">
        {steps.map(({ title, description }, index) => (
          <li
            key={title}
            className="grid grid-cols-[3rem_1fr] gap-4 py-6 sm:grid-cols-[88px_1fr] sm:gap-12 sm:py-8"
          >
            <span aria-hidden="true" className="text-heading-32 sm:text-[48px] sm:leading-[56px]">
              {String(index + 1).padStart(2, '0')}
            </span>
            <div className="flex max-w-[680px] flex-col gap-2">
              <h2 className="text-heading-24">{title}</h2>
              <p className="text-ink-secondary">{description}</p>
            </div>
          </li>
        ))}
      </ol>
      <section
        className="flex flex-col gap-6 rounded-lg border border-line bg-surface p-6 sm:p-8"
        aria-labelledby="guide-notes"
      >
        <h2 id="guide-notes" className="text-heading-20">
          Lưu ý nhanh
        </h2>
        <dl className="grid gap-8 md:grid-cols-3">
          {notes.map(({ title, description }) => (
            <div key={title} className="flex flex-col gap-1.5">
              <dt className="text-title-16">{title}</dt>
              <dd className="text-body-14 text-ink-secondary">{description}</dd>
            </div>
          ))}
        </dl>
      </section>
      <Link
        to={bookingPath}
        className="flex h-[52px] w-fit items-center rounded-full bg-forest px-7 text-body-16-medium text-ink-on-brand hover:bg-forest-hover"
      >
        Đặt lịch khám
      </Link>
    </div>
  );
}
