import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ExamTicket } from './ExamTicket';

describe('client/src/components/ExamTicket.tsx', () => {
  const baseProps = {
    queueNumber: '04',
    room: 'Phòng 101, tầng 1',
    specialtyName: 'Tiêu hóa',
    doctorName: 'BS. Nguyễn Văn An',
    dateLabel: 'Thứ Sáu, 04/12/2026',
    timeSlotLabel: '09:00 – 11:00',
    hasInsurance: true,
    patientName: 'Nguyễn Thị Hoa (BN000001)',
  };

  it('hiện số thứ tự và phòng khám trên cuống trái', () => {
    render(<ExamTicket {...baseProps} />);

    expect(screen.getByText('Số thứ tự')).toBeInTheDocument();
    expect(screen.getByText('04')).toBeInTheDocument();
    expect(screen.getByText('Phòng 101, tầng 1')).toBeInTheDocument();
  });

  it('cuống trái nền #E6EAFF, chữ mực, không còn nền xanh rừng và chữ sáng', () => {
    render(<ExamTicket {...baseProps} />);

    const stub = screen.getByText('04').parentElement;
    expect(stub).toHaveClass('bg-[#e6eaff]', 'text-ink');
    expect(stub).not.toHaveClass('bg-forest');
    expect(screen.getByText('Số thứ tự')).not.toHaveClass('text-ink-on-brand-muted');
  });

  it('hiện thẻ BHYT theo hasInsurance và tên người khám', () => {
    const { rerender } = render(<ExamTicket {...baseProps} />);
    expect(screen.getByText('Có thẻ BHYT')).toBeInTheDocument();
    expect(screen.getByText('Nguyễn Thị Hoa (BN000001)')).toBeInTheDocument();

    rerender(<ExamTicket {...baseProps} hasInsurance={false} />);
    expect(screen.getByText('Không có thẻ BHYT')).toBeInTheDocument();
  });
});
