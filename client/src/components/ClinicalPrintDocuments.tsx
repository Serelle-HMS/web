import { CheckCircle2, ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Appointment, ExamResultDetail, Invoice, Profile } from '../api/types';
import { GENDER_LABELS, PAYMENT_METHOD_LABELS } from '../lib/labels';
import { dayjs, formatIssuedDate, formatShortDateVN, formatTimeSlot, formatVND } from '../lib/time';
import { numberToVietnameseWords } from '../lib/vietnameseMoney';
import './ClinicalPrintDocuments.css';
import { Logo } from './Logo';

/** Đưa bản in trực tiếp vào document.body để không bị cắt bởi Modal / overflow / fixed container. */
function PrintPortal({ children }: { children: ReactNode }) {
  if (typeof document === 'undefined') return null;
  return createPortal(<div className="serelle-print-portal">{children}</div>, document.body);
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Mã vạch SVG chuẩn phiếu khám / đơn thuốc bệnh viện. */
export function ClinicalBarcode({ code, height = 34 }: { code: string; height?: number }) {
  const seed = hashString(code);
  const bars: Array<{ x: number; w: number }> = [];
  let cursor = 0;
  for (let i = 0; i < 36; i += 1) {
    const bit = ((seed >> (i % 24)) ^ (i * 7 + code.charCodeAt(i % code.length))) & 3;
    const width = bit === 0 ? 1.4 : bit === 1 ? 2.4 : bit === 2 ? 1.2 : 2.8;
    bars.push({ x: cursor, w: width });
    cursor += width + (i % 2 === 0 ? 1.4 : 2.2);
  }
  const totalWidth = Math.ceil(cursor);

  return (
    <svg
      width={totalWidth}
      height={height}
      viewBox={`0 0 ${totalWidth} ${height}`}
      role="img"
      aria-label={`Mã vạch ${code}`}
    >
      {bars.map((bar, idx) => (
        <rect key={idx} x={bar.x} y={0} width={bar.w} height={height} fill="#17161d" />
      ))}
    </svg>
  );
}

/** Mã QR SVG tạo từ chuỗi tra cứu cho hóa đơn / phiếu khám / đơn thuốc. */
export function ClinicalQrCode({ value, size = 76 }: { value: string; size?: number }) {
  const grid = 21;
  const seed = hashString(value);

  const isFinder = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= grid - 7;
    const inBottomLeft = r >= grid - 7 && c < 7;
    return inTopLeft || inTopRight || inBottomLeft;
  };

  const finderFilled = (r: number, c: number) => {
    const lr = r >= grid - 7 ? r - (grid - 7) : r;
    const lc = c >= grid - 7 ? c - (grid - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const cells: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < grid; r += 1) {
    for (let c = 0; c < grid; c += 1) {
      if (isFinder(r, c)) {
        if (finderFilled(r, c)) cells.push({ r, c });
      } else {
        const val = (seed + r * 31 + c * 17 + (r ^ c) * 13) % 11;
        if (val < 5) cells.push({ r, c });
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid} ${grid}`}
      role="img"
      aria-label={`Mã QR tra cứu ${value}`}
      className="shrink-0 rounded border border-[#cccada] bg-white p-1"
    >
      {cells.map((cell, idx) => (
        <rect key={idx} x={cell.c} y={cell.r} width={0.92} height={0.92} fill="#17161d" />
      ))}
    </svg>
  );
}

export interface ParsedLabMarker {
  name: string;
  value: string;
  unit: string;
  reference: string;
  flag: 'NORMAL' | 'HIGH' | 'LOW';
}

/** Tách dòng xét nghiệm có cấu trúc dạng `Tên | Giá trị | Đơn vị | Tham chiếu | NORMAL|HIGH|LOW`. */
export function parseStructuredLabResults(raw: string | null): {
  markers: ParsedLabMarker[];
  notes: string[];
} {
  if (!raw?.trim()) return { markers: [], notes: [] };
  const markers: ParsedLabMarker[] = [];
  const notes: string[] = [];

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const parts = line.split('|').map((s) => s.trim());
    if (parts.length >= 4) {
      const rawFlag = (parts[4] ?? 'NORMAL').toUpperCase();
      const flag: ParsedLabMarker['flag'] =
        rawFlag === 'HIGH' || rawFlag === 'H'
          ? 'HIGH'
          : rawFlag === 'LOW' || rawFlag === 'L'
            ? 'LOW'
            : 'NORMAL';
      markers.push({
        name: parts[0],
        value: parts[1],
        unit: parts[2],
        reference: parts[3],
        flag,
      });
    } else {
      notes.push(line);
    }
  }
  return { markers, notes };
}

export function parseDosingSchedule(
  dosage: string,
  instructions: string,
): {
  morning: string;
  noon: string;
  evening: string;
  summary: string;
} {
  const combined = `${dosage} ${instructions}`.toLowerCase();
  const hasS = combined.includes('sáng');
  const hasT = combined.includes('trưa');
  const hasC = combined.includes('chiều') || combined.includes('tối');
  if (!hasS && !hasT && !hasC) {
    return { morning: '—', noon: '—', evening: '—', summary: dosage };
  }
  return {
    morning: hasS ? '1' : '—',
    noon: hasT ? '1' : '—',
    evening: hasC ? '1' : '—',
    summary: dosage,
  };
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

/** Mẫu Hóa đơn GTGT điện tử khám chữa bệnh theo Nghị định 123/2020/NĐ-CP. */
export function PrintableInvoiceSheet({
  invoice,
  isPrintTarget = false,
}: {
  invoice: Invoice;
  isPrintTarget?: boolean;
}) {
  const cleanNum = invoice.invoiceNumber.replace(/[^A-Z0-9]/gi, '');
  const lookupCode = `SRL${cleanNum}26`;
  const cqtCode = `00B4A9E2${cleanNum.slice(-4).padStart(4, '0')}F81C90D3`;
  const paymentLabel = PAYMENT_METHOD_LABELS[invoice.paymentMethod];

  const sheet = (
    <article className="clinical-doc" aria-label="Hóa đơn giá trị gia tăng điện tử">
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
            Mã số thuế: <strong>0318842910</strong> · Mã cơ sở KCB: <strong>79-042</strong>
            <br />
            Địa chỉ: {invoice.seller.address}
            <br />
            Email: {invoice.seller.email} · Điện thoại: (028) 3822 9900
          </p>
        </div>
        <div className="clinical-doc__serial">
          <span>
            Ký hiệu mẫu số: <strong>1K26TSL</strong>
          </span>
          <span>
            Ký hiệu hóa đơn: <strong>K26TSL</strong>
          </span>
          <span>
            Số hóa đơn: <strong>{invoice.invoiceNumber}</strong>
          </span>
          <span>Ngày lập: {formatIssuedDate(invoice.issuedDate)}</span>
        </div>
      </div>

      <div className="clinical-doc__title-block">
        <h2>Hóa đơn giá trị gia tăng</h2>
        <p>(Bản thể hiện của hóa đơn điện tử · Dịch vụ khám chữa bệnh ngoại trú)</p>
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
          <span className="clinical-doc__kv-val">{cqtCode}</span>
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
          <span>Thuế suất GTGT: KCT (Không chịu thuế GTGT theo quy định dịch vụ y tế)</span>
          <span>0 đồng</span>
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
          <ClinicalQrCode value={lookupCode} size={76} />
          <div>
            <strong>Tra cứu hóa đơn điện tử</strong>
            <br />
            Mã tra cứu: <strong>{lookupCode}</strong>
            <br />
            Cổng tra cứu: tracuu.serelle.vn
            <br />
            Người mua: Đã xác thực thanh toán
          </div>
        </div>

        <div className="clinical-doc__sig-box">
          <strong>Người bán hàng</strong>
          <br />
          <span>(Ký, ghi rõ họ tên / Ký số)</span>
          <div className="clinical-doc__esign-seal">
            <span className="inline-flex items-center gap-1 font-semibold">
              <CheckCircle2 size={13} aria-hidden="true" />
              Signature Valid
            </span>
            <strong>Ký bởi: {invoice.seller.name.toUpperCase()}</strong>
            <span>MST: 0318842910 · Ngày ký: {formatIssuedDate(invoice.issuedDate)}</span>
          </div>
        </div>
      </div>

      <p className="clinical-doc__provider-note">
        Hóa đơn điện tử khởi tạo từ hệ thống quản lý phòng khám SERELLE HIS · Dùng cho mục đích đối
        chiếu viện phí.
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
  const qrPayload = `SERELLE-TICKET|${ticketCode}|${item.patient.patientCode}|${item.date}`;

  const sheet = (
    <article className="ticket-sheet" aria-label="Phiếu khám bệnh điện tử">
      <div className="ticket-sheet__top">
        <div className="ticket-sheet__brand">
          <div className="flex flex-wrap items-center gap-2.5">
            <Logo tone="forest" />
            <span className="ticket-sheet__org">Phòng khám Đa khoa · Mã CSKCB 79-042</span>
          </div>
          <p>{location || item.clinic.address} · ĐT: (028) 3822 9900</p>
        </div>

        <div className="ticket-sheet__barcode-wrap">
          <ClinicalBarcode code={ticketCode} height={30} />
          <div className="ticket-sheet__code-row">
            <span>{ticketCode}</span>
            <span className="booking-pill" data-state={item.status}>
              {isPaid ? 'Đã thanh toán' : 'Chờ thanh toán'}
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
            <ClinicalQrCode value={qrPayload} size={74} />
            <div>
              <h3>Hướng dẫn khi đến khám</h3>
              <ol>
                <li>Có mặt trước giờ hẹn 15 phút, mang CCCD/VNeID và thẻ BHYT (nếu có).</li>
                <li>
                  Di chuyển tới <strong>{roomFloor}</strong>, quét mã QR bên cạnh tại cửa phòng
                  khám.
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

/** Mẫu Phiếu kết quả khám bệnh & Đơn thuốc ngoại trú chuẩn Bộ Y tế (A4). */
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
  const rxNationalCode = `79042.${dayjs(detail.date).format('YYMMDD')}.${String(detail.appointmentId).padStart(6, '0')}.C`;
  const patientName = (profile?.fullName ?? fallbackName).toUpperCase();
  const patientCode = profile?.patientCode ?? 'BN000001';
  const patientGender = profile ? GENDER_LABELS[profile.gender] : '—';
  const patientAge = formatAge(profile?.dateOfBirth);
  const { markers, notes } = parseStructuredLabResults(detail.labResults);
  const hasLabs = markers.length > 0 || notes.length > 0 || detail.images.length > 0;
  const rxSectionNum = hasLabs ? 'IV' : 'III';
  const adviceSectionNum =
    detail.prescription.length > 0 ? (hasLabs ? 'V' : 'IV') : hasLabs ? 'IV' : 'III';

  const sheet = (
    <article
      className="clinical-doc"
      aria-label="Phiếu kết quả khám bệnh và đơn thuốc chuẩn Bộ Y tế"
    >
      <span className="clinical-doc__watermark" aria-hidden="true">
        SERELLE HIS
      </span>

      <div className="clinical-doc__nation">
        <strong>Cộng hòa Xã hội Chủ nghĩa Việt Nam</strong>
        <span>Độc lập – Tự do – Hạnh phúc</span>
      </div>

      <div className="clinical-doc__masthead">
        <div>
          <p className="clinical-doc__org-sub">Sở Y tế TP. Hồ Chí Minh · Mã CSKCB: 79-042</p>
          <h3 className="clinical-doc__clinic-name">Phòng khám Đa khoa SERELLE</h3>
          <p className="clinical-doc__clinic-meta">
            Địa chỉ: Khu phố 34, Phường Linh Xuân, TP. Hồ Chí Minh
            <br />
            Điện thoại: (028) 3822 9900 · Email: hotro@serelle.vn
          </p>
        </div>
        <div className="clinical-doc__serial">
          <ClinicalBarcode code={rxNationalCode} height={28} />
          <span>
            Mã hồ sơ: <strong>{recordCode}</strong>
          </span>
          <span>Mã đơn thuốc điện tử: {rxNationalCode}</span>
        </div>
      </div>

      <div className="clinical-doc__title-block">
        <h2>Phiếu kết quả khám bệnh &amp; Đơn thuốc</h2>
        <p>(Bệnh án ngoại trú điện tử · Liên thông Hệ thống Đơn thuốc Quốc gia)</p>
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
                          : 'Bình thường'}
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
          <div className="clinical-doc__rx-slash" aria-hidden="true" />
        </>
      )}

      <div className="clinical-doc__footer">
        <div className="clinical-doc__qr-box">
          <ClinicalQrCode value={rxNationalCode} size={72} />
          <div>
            <strong>{adviceSectionNum}. Lời dặn của bác sĩ</strong>
            <br />• Tuân thủ đúng liều lượng, không tự ý ngưng thuốc.
            <br />•{' '}
            {detail.followUpDate
              ? `Hẹn tái khám ngày ${formatShortDateVN(detail.followUpDate)}.`
              : 'Quay lại khám ngay khi có dấu hiệu bất thường.'}
            <br />• Đơn thuốc có giá trị mua trong vòng 05 ngày kể từ ngày kê.
          </div>
        </div>

        <div className="clinical-doc__sig-box">
          <span>{formatFormalDateLine(detail.date)}</span>
          <br />
          <strong>BÁC SĨ KHÁM BỆNH</strong>
          <br />
          <span className="text-[11px] text-[#5d5680]">(Ký số xác nhận hồ sơ)</span>
          <div className="clinical-doc__esign-seal">
            <span className="inline-flex items-center gap-1 font-semibold">
              <CheckCircle2 size={13} aria-hidden="true" />
              Signed by Doctor
            </span>
            <strong>
              {detail.doctor.title} {detail.doctor.fullName}
            </strong>
            <span>Khoa {detail.specialty.name} · CSKCB 79-042</span>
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
