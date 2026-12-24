import { ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Appointment, ExamResultDetail, Invoice, Profile } from '../api/types';
import { GENDER_LABELS, PAYMENT_METHOD_LABELS } from '../lib/labels';
import { dayjs, formatIssuedDate, formatShortDateVN, formatTimeSlot, formatVND } from '../lib/time';
import { numberToVietnameseWords } from '../lib/vietnameseMoney';
import './ClinicalPrintDocuments.css';
import { Logo } from './Logo';
import { statusLabels } from '../lib/bookingJourney';
import { parseDosingSchedule, parseStructuredLabResults } from '../lib/clinicalPrint';

/** Đưa bản in trực tiếp vào document.body để không bị cắt bởi Modal / overflow / fixed container. */
function PrintPortal({ children }: { children: ReactNode }) {
  if (typeof document === 'undefined') return null;
  return createPortal(<div className="serelle-print-portal">{children}</div>, document.body);
}

function formatAge(dob?: string): string {
  if (!dob) return '—';
  const birth = dayjs(dob.slice(0, 10));
  if (!birth.isValid()) return '—';
  return `${dayjs().diff(birth, 'year')} tuổi`;
}

function formatFullAddress(profile?: Profile | null): string {
  if (!profile) return '—';
  return [profile.street, profile.ward, profile.provinceName].filter(Boolean).join(', ');
}

function formatPhoneReadable(phone?: string | null): string {
  if (!phone) return '—';
  return phone.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3');
}

function formatFormalDateLine(ymd: string): string {
  const d = dayjs(ymd.slice(0, 10));
  if (!d.isValid()) return formatShortDateVN(ymd);
  return `Ngày ${d.format('DD')} tháng ${d.format('MM')} năm ${d.format('YYYY')}`;
}

/** Mẫu Bản xem trước hóa đơn dịch vụ khám chữa bệnh. */
export function PrintableInvoiceSheet({
  invoice,
  isPrintTarget = false,
}: {
  invoice: Invoice;
  isPrintTarget?: boolean;
}) {
  const paymentLabel = PAYMENT_METHOD_LABELS[invoice.paymentMethod];

  const sheet = (
    <article className="clinical-doc" aria-label="Bản xem trước hóa đơn khám chữa bệnh">
      <span className="clinical-doc__watermark" aria-hidden="true">
        SERELLE CLINIC
      </span>

      <div className="clinical-doc__nation">
        <strong>Cộng hòa Xã hội Chủ nghĩa Việt Nam</strong>
        <span>Độc lập – Tự do – Hạnh phúc</span>
      </div>

      <div className="clinical-doc__masthead">
        <div>
          <p className="clinical-doc__org-sub">Đơn vị phát hành chứng từ y tế</p>
          <h3 className="clinical-doc__clinic-name">{invoice.seller.name}</h3>
          <p className="clinical-doc__clinic-meta">
            Mã số thuế và mã cơ sở KCB: Chưa có dữ liệu từ API
            <br />
            Địa chỉ: {invoice.seller.address}
            <br />
            Email: {invoice.seller.email}
          </p>
        </div>
        <div className="clinical-doc__serial">
          <span>
            Số hóa đơn: <strong>{invoice.invoiceNumber}</strong>
          </span>
          <span>Ngày lập: {formatIssuedDate(invoice.issuedDate)}</span>
        </div>
      </div>

      <div className="clinical-doc__title-block">
        <h2>Hóa đơn khám chữa bệnh</h2>
        <p>Bản xem trước · Không phải hóa đơn GTGT đã phát hành</p>
      </div>

      <div className="clinical-doc__kv">
        <div className="clinical-doc__kv-row">
          <span className="clinical-doc__kv-label">Họ tên người bệnh (Người mua):</span>
          <span className="clinical-doc__kv-val uppercase">{invoice.buyer.fullName}</span>
        </div>
        <div className="clinical-doc__kv-row">
          <span className="clinical-doc__kv-label">Mã người bệnh (PID):</span>
          <span className="clinical-doc__kv-val">{invoice.buyer.patientCode}</span>
        </div>
        <div className="clinical-doc__kv-row">
          <span className="clinical-doc__kv-label">Email nhận hóa đơn:</span>
          <span className="clinical-doc__kv-val">{invoice.buyer.email}</span>
        </div>
        <div className="clinical-doc__kv-row">
          <span className="clinical-doc__kv-label">Hình thức thanh toán:</span>
          <span className="clinical-doc__kv-val">{paymentLabel}</span>
        </div>
        <div className="clinical-doc__kv-row clinical-doc__kv-row--wide">
          <span className="clinical-doc__kv-label">Mã của Cơ quan thuế (CQT):</span>
          <span className="clinical-doc__kv-val">Chưa có dữ liệu từ API</span>
        </div>
      </div>

      <table className="clinical-doc__table">
        <thead>
          <tr>
            <th style={{ width: '42px' }}>STT</th>
            <th>Tên hàng hóa, dịch vụ khám chữa bệnh</th>
            <th style={{ width: '58px' }}>ĐVT</th>
            <th style={{ width: '46px' }}>SL</th>
            <th style={{ width: '108px' }}>Đơn giá</th>
            <th style={{ width: '116px' }}>Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((row, idx) => (
            <tr key={idx}>
              <td className="ctr">{idx + 1}</td>
              <td>{row.description}</td>
              <td className="ctr">Lần</td>
              <td className="ctr">1</td>
              <td className="num">{formatVND(row.amount)}</td>
              <td className="num">{formatVND(row.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="clinical-doc__totals">
        <div className="clinical-doc__total-line">
          <span>Cộng tiền dịch vụ khám chữa bệnh:</span>
          <strong>{formatVND(invoice.total)}</strong>
        </div>
        <div className="clinical-doc__total-line">
          <span>Thuế GTGT</span>
          <span>Chưa có dữ liệu từ API</span>
        </div>
        <div className="clinical-doc__total-line clinical-doc__total-line--grand">
          <span>Tổng cộng tiền thanh toán:</span>
          <span>{formatVND(invoice.total)}</span>
        </div>
        <div className="clinical-doc__words">
          Số tiền viết bằng chữ: <em>{numberToVietnameseWords(invoice.total)}.</em>
        </div>
      </div>

      <div className="clinical-doc__footer">
        <div className="clinical-doc__qr-box">
          <div>
            <strong>Thông tin tra cứu</strong>
            <br />
            Số hóa đơn: {invoice.invoiceNumber}
            <br />
            Tải PDF gốc từ hệ thống nếu cần đối chiếu.
          </div>
        </div>

        <div className="clinical-doc__sig-box">
          <strong>Người bán hàng</strong>
          <br />
          <span>(Ký, ghi rõ họ tên / Ký số)</span>
          <div className="clinical-doc__esign-seal">
            <span>Chữ ký số: Chưa có dữ liệu xác thực</span>
            <strong>{invoice.seller.name.toUpperCase()}</strong>
          </div>
        </div>
      </div>

      <p className="clinical-doc__provider-note">
        Bản in xem trước từ dữ liệu hóa đơn SERELLE · Không dùng thay chứng từ thuế chính thức.
      </p>
    </article>
  );

  return (
    <>
      {sheet}
      {isPrintTarget && <PrintPortal>{sheet}</PrintPortal>}
    </>
  );
}

/** Mẫu Phiếu khám bệnh ngoại trú giống phiếu tiếp nhận bệnh viện thực tế. */
export function PrintableTicketSheet({
  item,
  ticketCode,
  location,
  isPaid,
  isPrintTarget = false,
}: {
  item: Appointment;
  ticketCode: string;
  location: string;
  isPaid: boolean;
  isPrintTarget?: boolean;
}) {
  const stt = item.ticketNumber != null ? String(item.ticketNumber).padStart(2, '0') : '—';
  const roomFloor =
    [item.doctor.room, item.doctor.floor].filter(Boolean).join(' · ') || 'Quầy tiếp nhận chính';

  const sheet = (
    <article className="ticket-sheet" aria-label="Phiếu khám bệnh điện tử">
      <div className="ticket-sheet__top">
        <div className="ticket-sheet__brand">
          <div className="flex flex-wrap items-center gap-2.5">
            <Logo tone="forest" />
            <span className="ticket-sheet__org">Phòng khám Đa khoa</span>
          </div>
          <p>{location || item.clinic.address}</p>
        </div>

        <div className="ticket-sheet__barcode-wrap">
          <div className="ticket-sheet__code-row">
            <span>{ticketCode}</span>
            <span className="booking-pill" data-state={item.status}>
              {statusLabels[item.status]}
            </span>
          </div>
        </div>
      </div>

      <div className="ticket-sheet__strip">
        <div className="ticket-sheet__strip-cell ticket-sheet__strip-cell--stt">
          <span className="ticket-sheet__strip-label">Số thứ tự</span>
          <strong className="ticket-sheet__stt-num">{stt}</strong>
        </div>
        <div className="ticket-sheet__strip-cell">
          <span className="ticket-sheet__strip-label">Phòng khám</span>
          <strong className="ticket-sheet__strip-val">{roomFloor}</strong>
        </div>
        <div className="ticket-sheet__strip-cell">
          <span className="ticket-sheet__strip-label">Ngày khám</span>
          <strong className="ticket-sheet__strip-val">{formatShortDateVN(item.date)}</strong>
        </div>
        <div className="ticket-sheet__strip-cell">
          <span className="ticket-sheet__strip-label">Khung giờ dự kiến</span>
          <strong className="ticket-sheet__strip-val">{formatTimeSlot(item.timeSlot)}</strong>
        </div>
      </div>

      <div className="ticket-sheet__body">
        <div className="ticket-sheet__info-grid">
          <div className="ticket-sheet__info-item">
            <span>Họ và tên người bệnh</span>
            <strong className="uppercase">{item.patient.fullName}</strong>
          </div>
          <div className="ticket-sheet__info-item">
            <span>Mã người bệnh (PID)</span>
            <strong>{item.patient.patientCode}</strong>
          </div>
          <div className="ticket-sheet__info-item">
            <span>Chuyên khoa</span>
            <strong>{item.specialty.name}</strong>
          </div>
          <div className="ticket-sheet__info-item">
            <span>Bác sĩ phụ trách</span>
            <strong>
              {item.doctor.title} {item.doctor.fullName}
            </strong>
          </div>
          <div className="ticket-sheet__info-item">
            <span>Đối tượng khám</span>
            <strong>{item.hasInsurance ? 'Có thẻ BHYT' : 'Khám dịch vụ'}</strong>
          </div>
          <div className="ticket-sheet__info-item">
            <span>Chi phí &amp; Thanh toán</span>
            <strong>
              {formatVND(item.price)}
              {item.payment
                ? ` · ${PAYMENT_METHOD_LABELS[item.payment.method]}`
                : ' · Chưa thanh toán'}
            </strong>
          </div>
        </div>

        {item.patient.allergyStatus === 'HAS' && (
          <div className="clinical-doc__allergy-box !mb-0 flex items-center gap-2 rounded-lg">
            <ShieldAlert size={17} aria-hidden="true" className="shrink-0" />
            <span>
              Cảnh báo dị ứng (người bệnh tự khai):{' '}
              {item.patient.allergyNote || 'Có tiền sử dị ứng'}
            </span>
          </div>
        )}

        {isPaid && (
          <div className="ticket-sheet__guide">
            <div>
              <h3>Hướng dẫn khi đến khám</h3>
              <ol>
                <li>Có mặt trước giờ hẹn 15 phút, mang CCCD/VNeID và thẻ BHYT (nếu có).</li>
                <li>
                  Di chuyển tới <strong>{roomFloor}</strong>, xuất trình mã phiếu tại quầy tiếp
                  nhận.
                </li>
                <li>
                  Kết quả khám và đơn thuốc sẽ được gửi về mục Kết quả khám ngay sau buổi khám.
                </li>
              </ol>
            </div>
          </div>
        )}

        <div className="ticket-sheet__foot">
          <span>Ngày phát hành: {formatIssuedDate(item.createdAt)}</span>
          <span>Phiếu có giá trị trong ngày {formatShortDateVN(item.date)}</span>
        </div>
      </div>
    </article>
  );

  return (
    <>
      {sheet}
      {isPrintTarget && <PrintPortal>{sheet}</PrintPortal>}
    </>
  );
}

/** Bản in tham khảo kết quả khám bệnh và đơn thuốc ngoại trú (A4). */
export function PrintableExamResultSheet({
  detail,
  profile,
  fallbackName,
  isPrintTarget = false,
  printOnly = false,
}: {
  detail: ExamResultDetail;
  profile: Profile | null;
  fallbackName: string;
  isPrintTarget?: boolean;
  printOnly?: boolean;
}) {
  const recordCode = `HS-${String(detail.appointmentId).padStart(5, '0')}`;
  const patientName = (profile?.fullName ?? fallbackName).toUpperCase();
  const patientCode = profile?.patientCode ?? '—';
  const patientGender = profile ? GENDER_LABELS[profile.gender] : '—';
  const patientAge = formatAge(profile?.dateOfBirth);
  const { markers, notes } = parseStructuredLabResults(detail.labResults);
  const hasLabs = markers.length > 0 || notes.length > 0 || detail.images.length > 0;
  const rxSectionNum = hasLabs ? 'IV' : 'III';
  const adviceSectionNum =
    detail.prescription.length > 0 ? (hasLabs ? 'V' : 'IV') : hasLabs ? 'IV' : 'III';

  const sheet = (
    <article className="clinical-doc" aria-label="Bản in kết quả khám và đơn thuốc">
      <span className="clinical-doc__watermark" aria-hidden="true">
        SERELLE HIS
      </span>

      <div className="clinical-doc__nation">
        <strong>Cộng hòa Xã hội Chủ nghĩa Việt Nam</strong>
        <span>Độc lập – Tự do – Hạnh phúc</span>
      </div>

      <div className="clinical-doc__masthead">
        <div>
          <p className="clinical-doc__org-sub">Bản in tham khảo · SERELLE</p>
          <h3 className="clinical-doc__clinic-name">Phòng khám Đa khoa SERELLE</h3>
          <p className="clinical-doc__clinic-meta">
            Địa chỉ: Khu phố 34, Phường Linh Xuân, TP. Hồ Chí Minh
            <br />
            Điện thoại: (028) 3822 9900 · Email: hotro@serelle.vn
          </p>
        </div>
        <div className="clinical-doc__serial">
          <span>
            Mã lượt khám: <strong>{recordCode}</strong>
          </span>
        </div>
      </div>

      <div className="clinical-doc__title-block">
        <h2>Phiếu kết quả khám bệnh &amp; Đơn thuốc</h2>
        <p>Bản tham khảo từ hồ sơ SERELLE · Chưa xác thực chữ ký số</p>
      </div>

      <p className="clinical-doc__section-heading">I. Thông tin hành chính người bệnh</p>
      <div className="clinical-doc__admin-grid">
        <div className="clinical-doc__cell clinical-doc__cell--span2">
          <span className="clinical-doc__cell-label">Họ và tên người bệnh</span>
          <span className="clinical-doc__cell-val uppercase">{patientName}</span>
        </div>
        <div className="clinical-doc__cell" style={{ borderRight: 0 }}>
          <span className="clinical-doc__cell-label">Mã người bệnh (PID)</span>
          <span className="clinical-doc__cell-val">{patientCode}</span>
        </div>

        <div className="clinical-doc__cell">
          <span className="clinical-doc__cell-label">Ngày sinh</span>
          <span className="clinical-doc__cell-val">
            {profile ? formatShortDateVN(profile.dateOfBirth.slice(0, 10)) : '—'}
          </span>
        </div>
        <div className="clinical-doc__cell">
          <span className="clinical-doc__cell-label">Tuổi</span>
          <span className="clinical-doc__cell-val">{patientAge}</span>
        </div>
        <div className="clinical-doc__cell" style={{ borderRight: 0 }}>
          <span className="clinical-doc__cell-label">Giới tính</span>
          <span className="clinical-doc__cell-val">{patientGender}</span>
        </div>

        <div className="clinical-doc__cell">
          <span className="clinical-doc__cell-label">Số điện thoại</span>
          <span className="clinical-doc__cell-val">{formatPhoneReadable(profile?.phone)}</span>
        </div>
        <div className="clinical-doc__cell">
          <span className="clinical-doc__cell-label">Khoa khám bệnh</span>
          <span className="clinical-doc__cell-val">{detail.specialty.name}</span>
        </div>
        <div className="clinical-doc__cell" style={{ borderRight: 0 }}>
          <span className="clinical-doc__cell-label">Phòng khám</span>
          <span className="clinical-doc__cell-val">{detail.doctor.room}</span>
        </div>

        <div className="clinical-doc__cell clinical-doc__cell--span3" style={{ borderRight: 0 }}>
          <span className="clinical-doc__cell-label">Địa chỉ liên hệ</span>
          <span className="clinical-doc__cell-val">{formatFullAddress(profile)}</span>
        </div>

        <div className="clinical-doc__cell clinical-doc__cell--span2" style={{ borderBottom: 0 }}>
          <span className="clinical-doc__cell-label">Bác sĩ khám bệnh</span>
          <span className="clinical-doc__cell-val">
            {detail.doctor.title} {detail.doctor.fullName}
          </span>
        </div>
        <div className="clinical-doc__cell" style={{ borderRight: 0, borderBottom: 0 }}>
          <span className="clinical-doc__cell-label">Thời gian khám</span>
          <span className="clinical-doc__cell-val">
            {formatShortDateVN(detail.date)} ({formatTimeSlot(detail.timeSlot)})
          </span>
        </div>
      </div>

      {profile?.allergyStatus === 'HAS' && (
        <div className="clinical-doc__allergy-box">
          TIỀN SỬ DỊ ỨNG GHI NHẬN: {profile.allergyNote || 'Có dị ứng thuốc / tác nhân'}
        </div>
      )}

      <p className="clinical-doc__section-heading">II. Chẩn đoán và kết luận lâm sàng</p>
      <div className="clinical-doc__note-box">{detail.resultText}</div>

      {hasLabs && (
        <>
          <p className="clinical-doc__section-heading">III. Kết quả cận lâm sàng</p>
          {markers.length > 0 && (
            <table className="clinical-doc__table">
              <thead>
                <tr>
                  <th>Tên chỉ số xét nghiệm</th>
                  <th style={{ width: '90px' }}>Kết quả</th>
                  <th style={{ width: '80px' }}>Đơn vị</th>
                  <th style={{ width: '130px' }}>Khoảng tham chiếu</th>
                  <th style={{ width: '95px' }}>Đánh giá</th>
                </tr>
              </thead>
              <tbody>
                {markers.map((m, idx) => (
                  <tr key={idx}>
                    <td>{m.name}</td>
                    <td className="ctr">
                      <strong>{m.value}</strong>
                    </td>
                    <td className="ctr">{m.unit}</td>
                    <td className="ctr">{m.reference}</td>
                    <td className="ctr">
                      {m.flag === 'HIGH'
                        ? 'Cao (H)'
                        : m.flag === 'LOW'
                          ? 'Thấp (L)'
                          : m.flag === 'NORMAL'
                            ? 'Bình thường'
                            : 'Chưa đánh giá'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {notes.length > 0 && (
            <div className="clinical-doc__note-box">
              <strong>Chẩn đoán hình ảnh &amp; ghi chú:</strong> {notes.join(' · ')}
            </div>
          )}
          {detail.images.length > 0 && (
            <div className="clinical-doc__images">
              {detail.images.map((img, idx) => (
                <figure key={img.id} className="clinical-doc__image-card">
                  <img src={img.url} alt={img.name} />
                  <figcaption>
                    Hình {idx + 1}: {img.name}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </>
      )}

      {detail.prescription.length > 0 && (
        <>
          <p className="clinical-doc__section-heading">
            {rxSectionNum}. Đơn thuốc điều trị ngoại trú
          </p>
          <table className="clinical-doc__table">
            <thead>
              <tr>
                <th style={{ width: '38px' }}>STT</th>
                <th>Tên thuốc và hàm lượng</th>
                <th style={{ width: '44px' }}>Sáng</th>
                <th style={{ width: '44px' }}>Trưa</th>
                <th style={{ width: '44px' }}>Tối</th>
                <th style={{ width: '115px' }}>Số lượng &amp; Liều</th>
                <th>Cách dùng</th>
              </tr>
            </thead>
            <tbody>
              {detail.prescription.map((med, idx) => {
                const dose = parseDosingSchedule(med.dosage, med.instructions);
                return (
                  <tr key={med.id}>
                    <td className="ctr">{idx + 1}</td>
                    <td>
                      <strong>{med.name}</strong>
                    </td>
                    <td className="ctr">{dose.morning}</td>
                    <td className="ctr">{dose.noon}</td>
                    <td className="ctr">{dose.evening}</td>
                    <td>{dose.summary}</td>
                    <td>{med.instructions}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="text-[11px]">
            Liều theo buổi chưa có dữ liệu cấu trúc; xem nguyên văn liều và cách dùng.
          </p>
          <div className="clinical-doc__rx-slash" aria-hidden="true" />
        </>
      )}

      <div className="clinical-doc__footer">
        <div className="clinical-doc__qr-box">
          <div>
            <strong>{adviceSectionNum}. Lịch tái khám</strong>
            <br />
            {detail.followUpDate
              ? formatShortDateVN(detail.followUpDate)
              : 'Chưa có lịch tái khám.'}
          </div>
        </div>

        <div className="clinical-doc__sig-box">
          <span>{formatFormalDateLine(detail.date)}</span>
          <br />
          <strong>BÁC SĨ KHÁM BỆNH</strong>
          <br />
          <span className="text-[11px] text-[#485f65]">(Chưa xác thực chữ ký số)</span>
          <div className="clinical-doc__esign-seal">
            <strong>
              {detail.doctor.title} {detail.doctor.fullName}
            </strong>
            <span>Khoa {detail.specialty.name}</span>
          </div>
        </div>
      </div>
    </article>
  );

  return (
    <>
      {!printOnly && sheet}
      {(isPrintTarget || printOnly) && <PrintPortal>{sheet}</PrintPortal>}
    </>
  );
}
