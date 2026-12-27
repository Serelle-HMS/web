import {
  ArrowRight,
  CalendarCheck2,
  ClipboardCheck,
  Clock3,
  CreditCard,
  FileHeart,
  HelpCircle,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { CareBanner } from '../components/CareBanner';
import { FEATURES } from '../lib/features';
import './BookingGuidePage.css';

const GUIDE_STEPS = [
  {
    number: '01',
    icon: Stethoscope,
    title: 'Chọn hình thức khám phù hợp',
    detail: FEATURES.healthPackages
      ? 'Chọn Khám chuyên khoa nếu bạn muốn tự chọn chuyên khoa và bác sĩ cụ thể, hoặc chọn Đặt gói khám sức khỏe để phòng khám điều phối đa chuyên khoa theo gói.'
      : 'Chọn chuyên khoa và bác sĩ bạn muốn khám, hoặc để hệ thống gợi ý bác sĩ còn lịch trống phù hợp với chuyên khoa đó.',
  },
  {
    number: '02',
    icon: CalendarCheck2,
    title: 'Chọn ngày và khung giờ tiếp nhận',
    detail:
      'Xem các ngày làm việc còn trống và nhấn chọn khung giờ thuận tiện. Thông tin cá nhân và tiền sử dị ứng từ hồ sơ bệnh nhân sẽ được điền sẵn tự động.',
  },
  {
    number: '03',
    icon: CreditCard,
    title: 'Xác nhận thông tin & thanh toán',
    detail:
      'Rà soát lại thông tin người khám, cảnh báo dị ứng lâm sàng, thẻ BHYT (nếu có) rồi xác nhận để chuyển sang bước Thanh toán trực tuyến (QR hoặc Ví điện tử).',
  },
  {
    number: '04',
    icon: ClipboardCheck,
    title: 'Nhận phiếu hẹn & chuẩn bị trước khám',
    detail:
      'Sau khi đặt lịch thành công, bạn nhận mã phiếu khám trong mục Lịch hẹn và có thể điền trước thông tin liên hệ khẩn cấp, thuốc đang dùng hoặc tài liệu y tế.',
  },
] as const;

export function BookingGuidePage() {
  const { hash } = useLocation();
  if (hash === '#cau-hoi-thuong-gap') return <Navigate replace to="/#sr-hoi-dap" />;

  return (
    <section className="booking-guide" aria-labelledby="directory-title">
      <CareBanner title="Hướng dẫn đặt lịch" photo="guide">
        Đặt lịch khám trực tuyến trong hai bước đơn giản. Hoàn tất hồ sơ bệnh nhân trước để tiết
        kiệm thời gian tại quầy tiếp nhận.
      </CareBanner>

      <div className="booking-guide__container">
        <header className="booking-guide__head">
          <h2>Quy trình 4 bước đặt lịch tại SERELLE</h2>
          <p>
            {FEATURES.healthPackages
              ? 'Áp dụng thống nhất cho cả lượt khám chuyên khoa riêng lẻ và các gói tầm soát sức khỏe tổng quát.'
              : 'Áp dụng thống nhất cho mọi lượt khám chuyên khoa tại phòng khám.'}
          </p>
        </header>

        <ol className="booking-guide__steps">
          {GUIDE_STEPS.map(({ number, icon: Icon, title, detail }) => (
            <li key={number} className="booking-guide__card">
              <div className="booking-guide__card-top">
                <span className="booking-guide__num">{number}</span>
                <span className="booking-guide__icon" aria-hidden="true">
                  <Icon size={20} strokeWidth={1.8} />
                </span>
              </div>
              <h3>{title}</h3>
              <p>{detail}</p>
            </li>
          ))}
        </ol>

        <div className="booking-guide__notes" aria-label="Lưu ý quan trọng">
          <div className="booking-guide__note">
            <Clock3 size={20} strokeWidth={1.8} aria-hidden="true" />
            <div>
              <h3>Giờ tiếp nhận ngoại trú</h3>
              <p>Thứ 2 – Thứ 6 · Buổi sáng 07:00 – 11:00 và buổi chiều 13:00 – 17:00.</p>
            </div>
          </div>
          <div className="booking-guide__note">
            <ShieldAlert size={20} strokeWidth={1.8} aria-hidden="true" />
            <div>
              <h3>Khai báo tiền sử dị ứng</h3>
              <p>
                Cập nhật dị ứng thuốc, thực phẩm và mức độ phản ứng trong hồ sơ để bác sĩ sàng lọc
                an toàn.
              </p>
            </div>
          </div>
          <div className="booking-guide__note">
            <FileHeart size={20} strokeWidth={1.8} aria-hidden="true" />
            <div>
              <h3>Theo dõi phiếu khám &amp; đơn thuốc</h3>
              <p>
                Mọi lịch hẹn, phiếu chuẩn bị và kết quả sau khám được lưu đồng bộ trong tài khoản
                bệnh nhân.
              </p>
            </div>
          </div>
        </div>

        <div className="booking-guide__actions">
          <Link className="booking-button" to="/dat-lich/chuyen-khoa">
            Đặt lịch khám ngay <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link className="booking-guide__btn-outline" to="/ho-so">
            Cập nhật hồ sơ bệnh nhân <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link className="booking-guide__btn-outline" to="/#sr-hoi-dap">
            <HelpCircle size={16} aria-hidden="true" /> Câu hỏi thường gặp
          </Link>
        </div>
      </div>
    </section>
  );
}
