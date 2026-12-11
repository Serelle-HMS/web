import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { supportEmail } from '../lib/homeContact';

export function BookingGuidePage() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash === '#cau-hoi-thuong-gap') {
      document.getElementById('cau-hoi-thuong-gap')?.scrollIntoView();
    }
  }, [hash]);

  return (
    <div className="mx-auto max-w-[1000px] space-y-10 px-6 py-14">
      <div>
        <h1 className="text-4xl font-semibold">Hướng dẫn đặt lịch</h1>
        <p className="mt-4">
          Đăng nhập, chọn chuyên khoa và bác sĩ, rồi kiểm tra thông tin trước khi xác nhận lịch hẹn.
        </p>
      </div>
      <section
        id="cau-hoi-thuong-gap"
        className="scroll-mt-24 space-y-4"
        aria-labelledby="booking-faq-title"
      >
        <h2 id="booking-faq-title" className="text-2xl font-semibold">
          Câu hỏi thường gặp
        </h2>
        <details className="border-t border-line py-4">
          <summary className="cursor-pointer font-medium">
            Tôi có cần đăng nhập để đặt lịch?
          </summary>
          <p className="mt-3">Bạn cần đăng nhập bằng tài khoản bệnh nhân để chọn lịch khám.</p>
        </details>
        <details className="border-t border-line py-4">
          <summary className="cursor-pointer font-medium">Tôi xem lại lịch hẹn ở đâu?</summary>
          <p className="mt-3">
            Sau khi đăng nhập, mở mục Lịch hẹn để xem thông tin lịch khám của bạn.
          </p>
        </details>
        <details className="border-t border-line py-4">
          <summary className="cursor-pointer font-medium">
            Tôi liên hệ với SERELLE bằng cách nào?
          </summary>
          <p className="mt-3">
            Gửi email đến{' '}
            <a className="underline" href={`mailto:${supportEmail}`}>
              {supportEmail}
            </a>
            .
          </p>
        </details>
      </section>
    </div>
  );
}
