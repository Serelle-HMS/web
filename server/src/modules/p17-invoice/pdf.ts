import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';
import { formatCurrencyVN, formatDateVN } from '../../lib/email.js';
import type { InvoiceDto } from './service.js';

const FONT_REGULAR = fileURLToPath(
  new URL('../../../assets/fonts/BeVietnamPro-Regular.ttf', import.meta.url),
);
const FONT_BOLD = fileURLToPath(
  new URL('../../../assets/fonts/BeVietnamPro-Bold.ttf', import.meta.url),
);

const PAYMENT_METHOD_TEXT: Record<InvoiceDto['paymentMethod'], string> = {
  QR: 'Chuyển khoản QR',
  EWALLET: 'Ví điện tử',
};

/**
 * Tạo file PDF hóa đơn bằng PDFKit với font Be Vietnam Pro hỗ trợ đầy đủ tiếng Việt có dấu.
 * Mục 5.18: không có dòng thuế.
 */
export async function renderInvoicePdfBuffer(invoice: InvoiceDto): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 50,
      info: {
        Title: `Hóa đơn ${invoice.invoiceNumber}`,
        Author: invoice.seller.name,
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.registerFont('Regular', FONT_REGULAR);
    doc.registerFont('Bold', FONT_BOLD);

    // Tiêu đề phòng khám & hóa đơn
    doc.font('Bold').fontSize(18).fillColor('#1b4332').text(invoice.seller.name);
    doc.font('Regular').fontSize(10).fillColor('#475569');
    doc.text(invoice.seller.address);
    doc.text(`Email: ${invoice.seller.email}`);

    doc.moveDown(1.2);
    doc
      .font('Bold')
      .fontSize(16)
      .fillColor('#0f172a')
      .text('HÓA ĐƠN THANH TOÁN DỊCH VỤ KHÁM BỆNH', {
        align: 'center',
      });
    doc.moveDown(0.4);
    doc
      .font('Regular')
      .fontSize(10)
      .fillColor('#334155')
      .text(
        `Số hóa đơn: ${invoice.invoiceNumber}   |   Ngày lập: ${formatDateVN(invoice.issuedDate)}`,
        { align: 'center' },
      );

    doc.moveDown(1.2);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#cbd5e1').lineWidth(1).stroke();
    doc.moveDown(0.8);

    // Thông tin người mua
    doc.font('Bold').fontSize(11).fillColor('#0f172a').text('Thông tin người bệnh');
    doc.moveDown(0.3);
    doc.font('Regular').fontSize(10).fillColor('#1e293b');
    doc.text(`Họ và tên: ${invoice.buyer.fullName}`);
    doc.text(`Mã người bệnh: ${invoice.buyer.patientCode}`);
    doc.text(`Email: ${invoice.buyer.email}`);
    doc.text(`Phương thức thanh toán: ${PAYMENT_METHOD_TEXT[invoice.paymentMethod]}`);

    doc.moveDown(1.2);

    // Bảng dịch vụ
    doc.font('Bold').fontSize(11).fillColor('#0f172a').text('Chi tiết dịch vụ');
    doc.moveDown(0.5);

    const tableTop = doc.y;
    doc.rect(50, tableTop, 495, 24).fill('#f1f5f9');
    doc.fillColor('#0f172a').font('Bold').fontSize(10);
    doc.text('Dịch vụ', 58, tableTop + 7, { width: 350 });
    doc.text('Thành tiền', 415, tableTop + 7, { width: 122, align: 'right' });

    let rowY = tableTop + 32;
    doc.font('Regular').fontSize(10).fillColor('#1e293b');

    for (const item of invoice.items) {
      const descHeight = doc.heightOfString(item.description, { width: 350 });
      doc.text(item.description, 58, rowY, { width: 350 });
      doc.text(formatCurrencyVN(item.amount), 415, rowY, { width: 122, align: 'right' });
      rowY += Math.max(descHeight, 18) + 10;
      doc
        .moveTo(50, rowY - 4)
        .lineTo(545, rowY - 4)
        .strokeColor('#e2e8f0')
        .lineWidth(0.5)
        .stroke();
    }

    // Tổng cộng (không có dòng thuế theo mục 5.18)
    doc.y = rowY + 8;
    doc.font('Bold').fontSize(12).fillColor('#0f172a');
    doc.text('Tổng cộng:', 300, doc.y, { width: 110, align: 'right' });
    doc.text(formatCurrencyVN(invoice.total), 415, doc.y - 15, { width: 122, align: 'right' });

    doc.moveDown(2.5);
    doc
      .font('Regular')
      .fontSize(9)
      .fillColor('#64748b')
      .text(
        'Hóa đơn điện tử mô phỏng được phát hành bởi hệ thống SERELLE. Cảm ơn bạn đã tin tưởng sử dụng dịch vụ.',
        50,
        doc.y,
        { width: 495, align: 'center' },
      );

    doc.end();
  });
}
