import { describe, expect, it } from 'vitest';
import { CLINIC_INFO } from '../../config/clinic.js';
import { renderInvoicePdfBuffer } from './pdf.js';
import { invoiceParamsSchema } from './schema.js';
import { buildInvoiceItemDescription, type InvoiceDto } from './service.js';

describe('p17-invoice — unit tests', () => {
  it('invoiceParamsSchema kiểm tra id phiếu hợp lệ', () => {
    expect(invoiceParamsSchema.safeParse({ id: '7' }).success).toBe(true);
    expect(invoiceParamsSchema.safeParse({ id: '0' }).success).toBe(false);
    expect(invoiceParamsSchema.safeParse({ id: 'abc' }).success).toBe(false);
  });

  it('buildInvoiceItemDescription ghi đủ chuyên khoa, số thứ tự, phòng, bác sĩ, ngày và khung giờ', () => {
    const desc = buildInvoiceItemDescription({
      specialtyName: 'Thần kinh',
      ticketNumber: 5,
      room: 'Phòng 205',
      doctorTitle: 'ThS. BS.',
      doctorName: 'Trịnh Minh Khôi',
      dateYmd: '2026-12-08',
      timeSlot: '09:00',
    });

    expect(desc).toBe(
      'Khám chuyên khoa Thần kinh — STT #5 · Phòng 205 · ThS. BS. Trịnh Minh Khôi · 08/12/2026 (09:00 – 11:00)',
    );
  });

  it('renderInvoicePdfBuffer tạo file PDF hợp lệ nhúng font tiếng Việt có dấu', async () => {
    const invoice: InvoiceDto = {
      invoiceNumber: 'HD-2026-000131',
      issuedDate: '2026-12-08',
      seller: {
        name: CLINIC_INFO.name,
        address: CLINIC_INFO.address,
        email: CLINIC_INFO.email,
      },
      buyer: {
        fullName: 'Nguyễn Thị Hoa',
        patientCode: 'BN000001',
        email: 'benhnhan@serelle.test',
      },
      paymentMethod: 'QR',
      items: [
        {
          description:
            'Khám chuyên khoa Tiêu hóa — STT #1 · Phòng 101 · BS. Nguyễn Văn An · 08/12/2026 (09:00 – 11:00)',
          amount: 150_000,
        },
      ],
      total: 150_000,
    };

    const buffer = await renderInvoicePdfBuffer(invoice);

    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(buffer.length).toBeGreaterThan(2_000);
  });
});
