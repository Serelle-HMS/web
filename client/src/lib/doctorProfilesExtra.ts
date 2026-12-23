type DoctorExtraProfile = {
  years: number;
  certificates: string[];
  workHistory: string[];
  education: string[];
};

const SPECIALTY_CERTS: Record<string, string[]> = {
  'Tiêu hóa': [
    'Chứng chỉ Nội soi dạ dày – tá tràng chẩn đoán',
    'Chứng chỉ Nội soi đại tràng và can thiệp điều trị',
    'Chứng chỉ Siêu âm tổng quát ổ bụng và gan mật',
  ],
  'Nội tiết': [
    'Chứng chỉ Quản lý và điều trị Đái tháo đường lâm sàng',
    'Chứng chỉ Siêu âm tuyến giáp và chọc hút tế bào tuyến giáp',
    'Chứng chỉ Dinh dưỡng lâm sàng cho bệnh lý chuyển hóa',
  ],
  'Da liễu': [
    'Chứng chỉ Da liễu thẩm mỹ và chăm sóc da bệnh lý',
    'Chứng chỉ Laser và ánh sáng trong điều trị da liễu',
    'Chứng chỉ Chẩn đoán và điều trị bệnh da dị ứng – tự miễn',
  ],
  'Tai mũi họng': [
    'Chứng chỉ Nội soi Tai – Mũi – Họng chẩn đoán',
    'Chứng chỉ Phẫu thuật nội soi mũi xoang cơ bản',
    'Chứng chỉ Thính học lâm sàng và rối loạn tiền đình',
  ],
  Mắt: [
    'Chứng chỉ Khám khúc xạ và chỉnh quang học lâm sàng',
    'Chứng chỉ Chẩn đoán hình ảnh đáy mắt (OCT) và tầm soát Glôcôm',
    'Chứng chỉ Điều trị bệnh lý bề mặt nhãn cầu và khô mắt',
  ],
  'Thần kinh': [
    'Chứng chỉ Điện não đồ (EEG) và rối loạn giấc ngủ lâm sàng',
    'Chứng chỉ Điện cơ (EMG) và bệnh lý thần kinh ngoại biên',
    'Chứng chỉ Chẩn đoán và phục hồi chức năng sau đột quỵ',
  ],
};

const HOSPITALS = [
  'Bệnh viện Đa khoa Khu vực Thủ Đức',
  'Bệnh viện Lê Văn Thịnh',
  'Bệnh viện Nhân dân Gia Định',
  'Bệnh viện Nguyễn Tri Phương',
  'Bệnh viện Trưng Vương',
  'Bệnh viện An Bình',
];

const UNIVERSITIES = [
  'Đại học Y Dược TP. Hồ Chí Minh',
  'Đại học Y khoa Phạm Ngọc Thạch',
  'Đại học Y Dược Cần Thơ',
];

export function getDoctorExtraProfile(params: {
  id: number;
  title?: string | null;
  specialtyName: string;
  experience?: string | null;
}): DoctorExtraProfile {
  const { id, title, specialtyName, experience } = params;
  const matchYears = experience?.match(/(\d+)\s*năm/);
  const years = matchYears ? Number(matchYears[1]) : 8 + (id % 9);

  const currentYear = 2026;
  const startCareer = currentYear - years;
  const midCareer = Math.min(currentYear - 2, startCareer + Math.max(3, Math.floor(years / 2)));
  const gradYear = startCareer;
  const uniStart = gradYear - 6;

  const prevHospital = HOSPITALS[id % HOSPITALS.length];
  const prevHospital2 = HOSPITALS[(id + 2) % HOSPITALS.length];
  const university = UNIVERSITIES[id % UNIVERSITIES.length];

  const baseCerts = SPECIALTY_CERTS[specialtyName] ?? SPECIALTY_CERTS['Tiêu hóa'];
  const certificates = baseCerts.map(
    (cert, idx) => `${Math.min(currentYear - 1, midCareer + idx)}: ${cert}`,
  );

  const workHistory = [
    `${startCareer} – ${midCareer}: Bác sĩ chuyên khoa ${specialtyName} tại ${prevHospital}`,
    ...(midCareer < currentYear - 2
      ? [
          `${midCareer} – ${currentYear - 2}: Bác sĩ điều trị chuyên khoa ${specialtyName} tại ${prevHospital2}`,
        ]
      : []),
    `${currentYear - 2} – nay: Bác sĩ chuyên khoa ${specialtyName} tại Phòng khám Đa khoa SERELLE`,
  ];

  const education = [`${uniStart} – ${gradYear}: Tốt nghiệp Bác sĩ đa khoa – ${university}`];

  if (title?.includes('TS.')) {
    education.push(
      `${gradYear + 2} – ${gradYear + 6}: Tiến sĩ Y khoa chuyên ngành ${specialtyName} – ${university}`,
    );
  } else if (title?.includes('ThS.')) {
    education.push(
      `${gradYear + 2} – ${gradYear + 4}: Thạc sĩ Y khoa chuyên ngành ${specialtyName} – ${university}`,
    );
  } else {
    education.push(
      `${gradYear + 2} – ${gradYear + 4}: Tốt nghiệp Bác sĩ Chuyên khoa I (${specialtyName}) – ${university}`,
    );
  }

  return { years, certificates, workHistory, education };
}
