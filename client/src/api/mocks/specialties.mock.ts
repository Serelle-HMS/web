import type { Specialty } from '../types';

export const MOCK_SPECIALTIES: Specialty[] = [
  {
    id: 1,
    name: 'Tiêu hóa',
    shortDescription: 'Khám dạ dày, đại tràng, gan mật và rối loạn tiêu hóa.',
    price: 150000,
    scope: ['Đau thượng vị, trào ngược dạ dày', 'Rối loạn tiêu hóa kéo dài', 'Tư vấn nội soi'],
    note: 'Nhịn ăn ít nhất 6 giờ nếu dự kiến xét nghiệm máu hoặc siêu âm bụng.',
    doctors: [
      { id: 1, fullName: 'Nguyễn Văn An', title: 'BS.', room: 'Phòng 101' },
      { id: 2, fullName: 'Trần Thị Bình', title: 'BS.', room: 'Phòng 102' },
    ],
  },
  {
    id: 2,
    name: 'Nội tiết',
    shortDescription: 'Theo dõi đái tháo đường, tuyến giáp và rối loạn chuyển hóa.',
    price: 150000,
    scope: ['Đái tháo đường tuýp 1, 2', 'Bệnh lý tuyến giáp', 'Rối loạn mỡ máu'],
    note: 'Mang theo kết quả xét nghiệm đường huyết gần nhất nếu có.',
    doctors: [
      { id: 3, fullName: 'Lê Hoàng Cường', title: 'BS.', room: 'Phòng 103' },
      { id: 4, fullName: 'Phạm Thu Hằng', title: 'BS.', room: 'Phòng 104' },
    ],
  },
  {
    id: 3,
    name: 'Da liễu',
    shortDescription: 'Điều trị viêm da, dị ứng da, mụn trứng cá và bệnh lý tóc móng.',
    price: 150000,
    scope: ['Viêm da cơ địa, mề đay', 'Mụn trứng cá, nấm da', 'Tư vấn chăm sóc da bệnh lý'],
    note: 'Không bôi thuốc ngoài da ít nhất 4 giờ trước khi khám.',
    doctors: [
      { id: 5, fullName: 'Đặng Minh Đức', title: 'BS.', room: 'Phòng 201' },
      { id: 6, fullName: 'Vũ Thị Mai', title: 'BS.', room: 'Phòng 202' },
    ],
  },
  {
    id: 4,
    name: 'Tai mũi họng',
    shortDescription: 'Khám viêm xoang, viêm họng, viêm tai giữa và rối loạn thính lực.',
    price: 150000,
    scope: ['Viêm mũi xoang mạn tính', 'Viêm amidan, khàn tiếng', 'Ù tai, viêm tai giữa'],
    note: 'Hạn chế dùng thuốc xịt co mạch mũi ngay trước giờ khám.',
    doctors: [
      { id: 7, fullName: 'Bùi Quang Huy', title: 'BS.', room: 'Phòng 203' },
      { id: 8, fullName: 'Hoàng Lan Anh', title: 'BS.', room: 'Phòng 204' },
    ],
  },
  {
    id: 5,
    name: 'Mắt',
    shortDescription: 'Khám khúc xạ, khô mắt, viêm kết mạc và tầm soát bệnh lý đáy mắt.',
    price: 150000,
    scope: ['Cận, viễn, loạn thị', 'Viêm kết mạc, khô mắt', 'Tầm soát tăng nhãn áp'],
    note: 'Mang theo kính đang đeo hoặc toa kính cũ để bác sĩ đối chiếu.',
    doctors: [
      { id: 9, fullName: 'Ngô Quốc Khánh', title: 'BS.', room: 'Phòng 301' },
      { id: 10, fullName: 'Đỗ Ngọc Linh', title: 'BS.', room: 'Phòng 302' },
    ],
  },
  {
    id: 6,
    name: 'Thần kinh',
    shortDescription: 'Khám đau đầu, rối loạn giấc ngủ, chóng mặt và tê bì tay chân.',
    price: 300000,
    scope: ['Đau đầu, đau nửa đầu', 'Mất ngủ kéo dài, rối loạn tiền đình', 'Đau dây thần kinh'],
    note: 'Ghi chú lại các thuốc đang sử dụng hằng ngày trước khi đến khám.',
    doctors: [
      { id: 11, fullName: 'Trịnh Văn Nam', title: 'ThS. BS.', room: 'Phòng 303' },
      { id: 12, fullName: 'Lý Thảo Phương', title: 'ThS. BS.', room: 'Phòng 304' },
    ],
  },
];

export function getSpecialtiesMock(): Specialty[] {
  return MOCK_SPECIALTIES;
}
