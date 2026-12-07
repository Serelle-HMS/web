import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { User } from '../api/types';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { renderWithProviders } from '../test/render';
import { HomePage } from './HomePage';

describe('client/src/pages/HomePage.tsx', () => {
  it('hiển thị đầy đủ khẩu hiệu, ảnh thực tế, 4 thẻ bác sĩ, 6 chuyên khoa và phần Nơi bạn sẽ đến cho khách', async () => {
    const { user } = renderWithProviders(
      <>
        <Header />
        <HomePage />
        <Footer />
      </>,
      { route: '/' },
    );

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /Chăm sóc sức khỏe,\s*bắt đầu từ sự lắng nghe\./,
      }),
    ).toBeInTheDocument();

    const bookingLink = screen.getByRole('link', { name: 'Đặt lịch khám' });
    expect(bookingLink).toHaveAttribute('href', '/dang-nhap');

    expect(
      screen.getByAltText('Bác sĩ mặc áo blouse trắng nhẹ nhàng nắm tay bệnh nhân'),
    ).toHaveAttribute('src', '/images/landing/doctor-holding-patient-hand.png');

    const ribbon = within(screen.getByRole('region', { name: 'Hệ thống chuyên khoa tại SERELLE' }));
    expect(ribbon.getAllByRole('link')).toHaveLength(6);
    expect(ribbon.getByRole('link', { name: 'Thần kinh' })).toHaveAttribute(
      'href',
      '/chuyen-khoa/than-kinh',
    );
    expect(screen.queryByText('Tra cứu chi tiết chuyên khoa')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Chuyên khoa thăm khám' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Gợi ý triệu chứng')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Đặt lịch ngay' })).toHaveAttribute(
      'href',
      '/dang-nhap',
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Nơi bạn sẽ đến' })).toBeInTheDocument();
    expect(screen.getByAltText('Ảnh minh họa khu vực sảnh chờ')).toHaveAttribute(
      'src',
      '/images/clinic/sanh-cho.jpg',
    );
    expect(screen.getByAltText('Ảnh minh họa phòng khám chuyên khoa')).toHaveAttribute(
      'src',
      '/images/clinic/phong-kham.jpg',
    );

    const expectedDoctors = [
      {
        name: 'BS. Nguyễn Văn An',
        specialty: 'Chuyên khoa Tiêu hóa',
        src: '/images/doctors/bs-nguyen-van-an.jpg',
      },
      {
        name: 'BS. Trần Thị Bình',
        specialty: 'Chuyên khoa Tiêu hóa',
        src: '/images/doctors/bs-tran-thi-binh.jpg',
      },
      {
        name: 'BS. Lê Hoàng Cường',
        specialty: 'Chuyên khoa Nội tiết',
        src: '/images/doctors/bs-le-hoang-cuong.jpg',
      },
      {
        name: 'BS. Hoàng Minh Đức',
        specialty: 'Chuyên khoa Da liễu',
        src: '/images/doctors/bs-hoang-minh-duc.jpg',
      },
    ];

    const team = within(screen.getByRole('region', { name: /Vững chuyên môn/ }));
    const doctorCards = team.getAllByRole('article');
    expect(doctorCards).toHaveLength(expectedDoctors.length);
    expect(team.getByRole('link', { name: 'Xem toàn bộ đội ngũ' })).toHaveAttribute(
      'href',
      '/doi-ngu-bac-si',
    );
    expect(team.queryByRole('group', { name: 'Lọc theo chuyên khoa' })).not.toBeInTheDocument();
    expect(team.queryByText(/phòng \d+/i)).not.toBeInTheDocument();

    expectedDoctors.forEach((doctor, index) => {
      const card = within(doctorCards[index]);
      expect(card.getByRole('heading', { level: 3, name: doctor.name })).toBeInTheDocument();
      expect(card.getByText(doctor.specialty)).toBeInTheDocument();
      expect(card.getByAltText(`Ảnh minh họa cho hồ sơ ${doctor.name}`)).toHaveAttribute(
        'src',
        doctor.src,
      );
      expect(card.getByRole('link', { name: `Đặt lịch hẹn với ${doctor.name}` })).toHaveAttribute(
        'href',
        '/dang-nhap',
      );
    });

    // Không công khai giá khám trên trang chủ
    expect(screen.queryByText(/150\.000/)).not.toBeInTheDocument();
    expect(screen.queryByText(/300\.000/)).not.toBeInTheDocument();

    const searchInput = screen.getByRole('searchbox', {
      name: 'Tìm chuyên khoa, triệu chứng hoặc bác sĩ',
    });
    await user.type(searchInput, 'mất ngủ');
    const search = within(screen.getByRole('search', { name: 'Tra cứu tại SERELLE' }));
    await user.click(search.getByRole('button', { name: /ThS. BS. Trịnh Minh Khôi/ }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('điều hướng CTA hero và thẻ bác sĩ cho bệnh nhân', async () => {
    const patientUser: User = {
      id: 1,
      email: 'hoa@serelle.test',
      role: 'PATIENT',
      fullName: 'Nguyễn Thị Hoa',
      avatarUrl: null,
      hasProfile: true,
    };

    const { user } = renderWithProviders(
      <>
        <Header />
        <HomePage />
        <Footer />
      </>,
      { route: '/', authUser: patientUser },
    );

    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Đặt lịch ngay' })).toHaveAttribute(
        'href',
        '/dat-lich/chuyen-khoa',
      );
    });

    const doctorBookingLinks = screen.getAllByRole('link', { name: /Đặt lịch hẹn với/ });
    expect(doctorBookingLinks).toHaveLength(4);
    for (const link of doctorBookingLinks) {
      expect(link).toHaveAttribute('href', '/dat-lich/chuyen-khoa');
    }
    await user.click(doctorBookingLinks[0]);
    expect(await screen.findByTestId('location')).toHaveTextContent('/dat-lich/chuyen-khoa');
  });
});
