import type { DoctorCard, Specialty } from '../types';

// Đồng bộ 100% với server/prisma/seed/data/doctors.json (30 bác sĩ, 5 bác sĩ/chuyên khoa) và specialties.json
export const MOCK_SPECIALTIES: Specialty[] = [
  {
    "id": 1,
    "name": "Tiêu hóa",
    "shortDescription": "Khám dạ dày, đại tràng, gan mật và các rối loạn tiêu hóa thường gặp.",
    "price": 150000,
    "scope": [
      "Đau thượng vị, trào ngược dạ dày thực quản",
      "Rối loạn tiêu hóa kéo dài, đầy bụng khó tiêu",
      "Tư vấn xét nghiệm vi khuẩn HP và theo dõi gan mật"
    ],
    "note": "Nhịn ăn ít nhất 6 giờ nếu dự kiến xét nghiệm máu hoặc siêu âm bụng.",
    "doctors": [
      {
        "id": 1,
        "fullName": "Nguyễn Văn An",
        "title": "BS.",
        "room": "Phòng 101"
      },
      {
        "id": 2,
        "fullName": "Trần Thị Bình",
        "title": "BS.",
        "room": "Phòng 102"
      },
      {
        "id": 13,
        "fullName": "Lương Quang Vinh",
        "title": "BS.",
        "room": "Phòng 107"
      },
      {
        "id": 14,
        "fullName": "Mai Phương Thảo",
        "title": "BS.",
        "room": "Phòng 108"
      },
      {
        "id": 15,
        "fullName": "Châu Đình Phong",
        "title": "ThS. BS.",
        "room": "Phòng 109"
      }
    ]
  },
  {
    "id": 2,
    "name": "Nội tiết",
    "shortDescription": "Theo dõi đái tháo đường, tuyến giáp và rối loạn chuyển hóa.",
    "price": 150000,
    "scope": [
      "Đái tháo đường tuýp 1, 2",
      "Bệnh lý tuyến giáp",
      "Rối loạn mỡ máu"
    ],
    "note": "Mang theo kết quả xét nghiệm đường huyết gần nhất nếu có.",
    "doctors": [
      {
        "id": 3,
        "fullName": "Lê Hoàng Cường",
        "title": "BS.",
        "room": "Phòng 103"
      },
      {
        "id": 4,
        "fullName": "Phạm Thu Hằng",
        "title": "BS.",
        "room": "Phòng 104"
      },
      {
        "id": 16,
        "fullName": "Tạ Hồng Nhung",
        "title": "BS.",
        "room": "Phòng 110"
      },
      {
        "id": 17,
        "fullName": "Cao Minh Triết",
        "title": "BS.",
        "room": "Phòng 111"
      },
      {
        "id": 18,
        "fullName": "Dương Bích Ngọc",
        "title": "TS. BS.",
        "room": "Phòng 112"
      }
    ]
  },
  {
    "id": 3,
    "name": "Da liễu",
    "shortDescription": "Điều trị viêm da, dị ứng da, mụn trứng cá và bệnh lý tóc móng.",
    "price": 150000,
    "scope": [
      "Viêm da cơ địa, mề đay",
      "Mụn trứng cá, nấm da",
      "Tư vấn chăm sóc da bệnh lý"
    ],
    "note": "Không bôi thuốc ngoài da ít nhất 4 giờ trước khi khám.",
    "doctors": [
      {
        "id": 5,
        "fullName": "Hoàng Minh Đức",
        "title": "BS.",
        "room": "Phòng 105"
      },
      {
        "id": 6,
        "fullName": "Vũ Ngọc Lan",
        "title": "BS.",
        "room": "Phòng 106"
      },
      {
        "id": 19,
        "fullName": "Kiều Thanh Bình",
        "title": "BS.",
        "room": "Phòng 113"
      },
      {
        "id": 20,
        "fullName": "Hồ Tuyết Anh",
        "title": "BS.",
        "room": "Phòng 114"
      },
      {
        "id": 21,
        "fullName": "Tô Quốc Bảo",
        "title": "ThS. BS.",
        "room": "Phòng 115"
      }
    ]
  },
  {
    "id": 4,
    "name": "Tai mũi họng",
    "shortDescription": "Khám viêm xoang, viêm họng, viêm tai giữa và rối loạn thính lực.",
    "price": 150000,
    "scope": [
      "Viêm mũi xoang mạn tính",
      "Viêm amidan, khàn tiếng",
      "Ù tai, viêm tai giữa"
    ],
    "note": "Hạn chế dùng thuốc xịt co mạch mũi ngay trước giờ khám.",
    "doctors": [
      {
        "id": 7,
        "fullName": "Đặng Quốc Hùng",
        "title": "BS.",
        "room": "Phòng 201"
      },
      {
        "id": 8,
        "fullName": "Bùi Mỹ Linh",
        "title": "BS.",
        "room": "Phòng 202"
      },
      {
        "id": 22,
        "fullName": "Văn Thị Diệu",
        "title": "BS.",
        "room": "Phòng 207"
      },
      {
        "id": 23,
        "fullName": "Ông Gia Huy",
        "title": "BS.",
        "room": "Phòng 208"
      },
      {
        "id": 24,
        "fullName": "Phan Ngọc Yến",
        "title": "ThS. BS.",
        "room": "Phòng 209"
      }
    ]
  },
  {
    "id": 5,
    "name": "Mắt",
    "shortDescription": "Khám khúc xạ, khô mắt, viêm kết mạc và tầm soát bệnh lý đáy mắt.",
    "price": 150000,
    "scope": [
      "Cận, viễn, loạn thị",
      "Viêm kết mạc, khô mắt",
      "Tầm soát tăng nhãn áp"
    ],
    "note": "Mang theo kính đang đeo hoặc toa kính cũ để bác sĩ đối chiếu.",
    "doctors": [
      {
        "id": 9,
        "fullName": "Ngô Thanh Tùng",
        "title": "BS.",
        "room": "Phòng 203"
      },
      {
        "id": 10,
        "fullName": "Đỗ Khánh Vân",
        "title": "BS.",
        "room": "Phòng 204"
      },
      {
        "id": 25,
        "fullName": "Lại Thanh Sơn",
        "title": "BS.",
        "room": "Phòng 210"
      },
      {
        "id": 26,
        "fullName": "Từ Bảo Châu",
        "title": "BS.",
        "room": "Phòng 211"
      },
      {
        "id": 27,
        "fullName": "Quách Minh Hiếu",
        "title": "TS. BS.",
        "room": "Phòng 212"
      }
    ]
  },
  {
    "id": 6,
    "name": "Thần kinh",
    "shortDescription": "Khám đau đầu, rối loạn giấc ngủ, chóng mặt và tê bì tay chân.",
    "price": 300000,
    "scope": [
      "Đau đầu, đau nửa đầu",
      "Mất ngủ kéo dài, rối loạn tiền đình",
      "Đau dây thần kinh"
    ],
    "note": "Ghi chú lại các thuốc đang sử dụng hằng ngày trước khi đến khám.",
    "doctors": [
      {
        "id": 11,
        "fullName": "Trịnh Minh Khôi",
        "title": "ThS. BS.",
        "room": "Phòng 205"
      },
      {
        "id": 12,
        "fullName": "Lý Thảo Nguyên",
        "title": "BS.",
        "room": "Phòng 206"
      },
      {
        "id": 28,
        "fullName": "Trương Hải Đăng",
        "title": "BS.",
        "room": "Phòng 213"
      },
      {
        "id": 29,
        "fullName": "Nghiêm Thị Mỹ Duyên",
        "title": "BS.",
        "room": "Phòng 214"
      },
      {
        "id": 30,
        "fullName": "Giang Văn Lợi",
        "title": "ThS. BS.",
        "room": "Phòng 215"
      }
    ]
  }
];

export const MOCK_DOCTOR_CARDS_BY_SPECIALTY: Record<number, DoctorCard[]> = {
  "1": [
    {
      "id": 1,
      "fullName": "Nguyễn Văn An",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-nguyen-van-an.jpg",
      "room": "Phòng 101",
      "floor": "Tầng 1",
      "experience": "Hơn 12 năm kinh nghiệm khám và điều trị bệnh lý tiêu hóa, gan mật.",
      "scopeText": "Chuyên sâu bệnh lý dạ dày tá tràng, trào ngược thực quản, hội chứng ruột kích thích và theo dõi viêm gan mạn tính.",
      "tags": [
        "Dạ dày - tá tràng",
        "Trào ngược thực quản",
        "Gan mật"
      ],
      "price": 150000
    },
    {
      "id": 2,
      "fullName": "Trần Thị Bình",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-tran-thi-binh.jpg",
      "room": "Phòng 102",
      "floor": "Tầng 1",
      "experience": "Bác sĩ chuyên khoa Tiêu hóa.",
      "scopeText": "Khám dạ dày, đại tràng, gan mật và các rối loạn tiêu hóa thường gặp.",
      "tags": [],
      "price": 150000
    },
    {
      "id": 13,
      "fullName": "Lương Quang Vinh",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-luong-quang-vinh.jpg",
      "room": "Phòng 107",
      "floor": "Tầng 1",
      "experience": "Hơn 13 năm kinh nghiệm nội soi tiêu hóa và điều trị bệnh lý đại trực tràng.",
      "scopeText": "Nội soi dạ dày, đại tràng chẩn đoán và theo dõi polyp, viêm loét đại tràng, bệnh lý hậu môn trực tràng.",
      "tags": [
        "Nội soi tiêu hóa",
        "Polyp đại tràng",
        "Viêm loét đại tràng"
      ],
      "price": 150000
    },
    {
      "id": 14,
      "fullName": "Mai Phương Thảo",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-mai-phuong-thao.jpg",
      "room": "Phòng 108",
      "floor": "Tầng 1",
      "experience": "Hơn 8 năm kinh nghiệm khám gan mật và tư vấn dinh dưỡng cho bệnh nhân tiêu hóa.",
      "scopeText": "Theo dõi gan nhiễm mỡ, viêm gan virus, sỏi mật, kết hợp tư vấn chế độ ăn phù hợp từng bệnh lý.",
      "tags": [
        "Gan nhiễm mỡ",
        "Viêm gan",
        "Sỏi mật"
      ],
      "price": 150000
    },
    {
      "id": 15,
      "fullName": "Châu Đình Phong",
      "title": "ThS. BS.",
      "avatarUrl": "/images/doctors/bs-chau-dinh-phong.jpg",
      "room": "Phòng 109",
      "floor": "Tầng 1",
      "experience": "Hơn 15 năm kinh nghiệm nội khoa tiêu hóa, từng công tác tại khoa Nội soi tuyến tỉnh.",
      "scopeText": "Điều trị loét dạ dày tá tràng, xuất huyết tiêu hóa, hội chứng ruột kích thích và các rối loạn tiêu hóa mạn tính.",
      "tags": [
        "Loét dạ dày",
        "Xuất huyết tiêu hóa",
        "Ruột kích thích"
      ],
      "price": 150000
    }
  ],
  "2": [
    {
      "id": 3,
      "fullName": "Lê Hoàng Cường",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-le-hoang-cuong.jpg",
      "room": "Phòng 103",
      "floor": "Tầng 1",
      "experience": "Bác sĩ chuyên khoa Nội tiết.",
      "scopeText": "Theo dõi đái tháo đường, tuyến giáp và rối loạn chuyển hóa.",
      "tags": [],
      "price": 150000
    },
    {
      "id": 4,
      "fullName": "Phạm Thu Hằng",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-pham-thu-hang.jpg",
      "room": "Phòng 104",
      "floor": "Tầng 1",
      "experience": "Bác sĩ chuyên khoa Nội tiết.",
      "scopeText": "Theo dõi đái tháo đường, tuyến giáp và rối loạn chuyển hóa.",
      "tags": [],
      "price": 150000
    },
    {
      "id": 16,
      "fullName": "Tạ Hồng Nhung",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-ta-hong-nhung.jpg",
      "room": "Phòng 110",
      "floor": "Tầng 1",
      "experience": "Hơn 9 năm kinh nghiệm theo dõi đái tháo đường thai kỳ và rối loạn nội tiết nữ.",
      "scopeText": "Quản lý đường huyết ở phụ nữ mang thai, hội chứng buồng trứng đa nang, rối loạn kinh nguyệt có nguồn gốc nội tiết.",
      "tags": [
        "Đái tháo đường thai kỳ",
        "Buồng trứng đa nang",
        "Nội tiết nữ"
      ],
      "price": 150000
    },
    {
      "id": 17,
      "fullName": "Cao Minh Triết",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-cao-minh-triet.jpg",
      "room": "Phòng 111",
      "floor": "Tầng 1",
      "experience": "Hơn 11 năm kinh nghiệm điều trị bệnh lý tuyến giáp và tuyến thượng thận.",
      "scopeText": "Theo dõi cường giáp, suy giáp, bướu giáp nhân và các bệnh lý tuyến thượng thận.",
      "tags": [
        "Cường giáp",
        "Suy giáp",
        "Bướu giáp nhân"
      ],
      "price": 150000
    },
    {
      "id": 18,
      "fullName": "Dương Bích Ngọc",
      "title": "TS. BS.",
      "avatarUrl": "/images/doctors/bs-duong-bich-ngoc.jpg",
      "room": "Phòng 112",
      "floor": "Tầng 1",
      "experience": "Hơn 17 năm kinh nghiệm nội tiết - chuyển hóa, tham gia giảng dạy nội khoa.",
      "scopeText": "Điều trị đái tháo đường khó kiểm soát, loãng xương, béo phì và rối loạn chuyển hóa lipid.",
      "tags": [
        "Loãng xương",
        "Béo phì",
        "Đái tháo đường"
      ],
      "price": 150000
    }
  ],
  "3": [
    {
      "id": 5,
      "fullName": "Hoàng Minh Đức",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-hoang-minh-duc.jpg",
      "room": "Phòng 105",
      "floor": "Tầng 1",
      "experience": "Bác sĩ chuyên khoa Da liễu.",
      "scopeText": "Điều trị viêm da, dị ứng da, mụn trứng cá và bệnh lý tóc móng.",
      "tags": [],
      "price": 150000
    },
    {
      "id": 6,
      "fullName": "Vũ Ngọc Lan",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-vu-ngoc-lan.jpg",
      "room": "Phòng 106",
      "floor": "Tầng 1",
      "experience": "Bác sĩ chuyên khoa Da liễu.",
      "scopeText": "Điều trị viêm da, dị ứng da, mụn trứng cá và bệnh lý tóc móng.",
      "tags": [],
      "price": 150000
    },
    {
      "id": 19,
      "fullName": "Kiều Thanh Bình",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-kieu-thanh-binh.jpg",
      "room": "Phòng 113",
      "floor": "Tầng 1",
      "experience": "Hơn 10 năm kinh nghiệm điều trị bệnh da mạn tính và da liễu trẻ em.",
      "scopeText": "Khám vảy nến, chàm, viêm da tiếp xúc, các bệnh da thường gặp ở trẻ nhỏ.",
      "tags": [
        "Vảy nến",
        "Chàm",
        "Da liễu trẻ em"
      ],
      "price": 150000
    },
    {
      "id": 20,
      "fullName": "Hồ Tuyết Anh",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-ho-tuyet-anh.jpg",
      "room": "Phòng 114",
      "floor": "Tầng 1",
      "experience": "Hơn 7 năm kinh nghiệm chăm sóc da và điều trị mụn, nám, sẹo.",
      "scopeText": "Điều trị mụn trứng cá, nám, tàn nhang, sẹo rỗ và tư vấn chăm sóc da theo loại da.",
      "tags": [
        "Mụn trứng cá",
        "Nám da",
        "Sẹo rỗ"
      ],
      "price": 150000
    },
    {
      "id": 21,
      "fullName": "Tô Quốc Bảo",
      "title": "ThS. BS.",
      "avatarUrl": "/images/doctors/bs-to-quoc-bao.jpg",
      "room": "Phòng 115",
      "floor": "Tầng 1",
      "experience": "Hơn 12 năm kinh nghiệm điều trị nhiễm trùng da và bệnh da do nấm, ký sinh trùng.",
      "scopeText": "Khám nấm da, ghẻ, zona, mụn cóc, mụn rộp và các bệnh da liễu lây nhiễm.",
      "tags": [
        "Nấm da",
        "Zona",
        "Mụn cóc"
      ],
      "price": 150000
    }
  ],
  "4": [
    {
      "id": 7,
      "fullName": "Đặng Quốc Hùng",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-dang-quoc-hung.jpg",
      "room": "Phòng 201",
      "floor": "Tầng 2",
      "experience": "Bác sĩ chuyên khoa Tai mũi họng.",
      "scopeText": "Khám viêm xoang, viêm họng, viêm tai giữa và rối loạn thính lực.",
      "tags": [],
      "price": 150000
    },
    {
      "id": 8,
      "fullName": "Bùi Mỹ Linh",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-bui-my-linh.jpg",
      "room": "Phòng 202",
      "floor": "Tầng 2",
      "experience": "Bác sĩ chuyên khoa Tai mũi họng.",
      "scopeText": "Khám viêm xoang, viêm họng, viêm tai giữa và rối loạn thính lực.",
      "tags": [],
      "price": 150000
    },
    {
      "id": 22,
      "fullName": "Văn Thị Diệu",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-van-thi-dieu.jpg",
      "room": "Phòng 207",
      "floor": "Tầng 2",
      "experience": "Hơn 9 năm kinh nghiệm khám Tai mũi họng trẻ em.",
      "scopeText": "Viêm VA, viêm amidan, viêm tai giữa tái phát và các bệnh hô hấp trên ở trẻ.",
      "tags": [
        "Viêm VA",
        "Amidan trẻ em",
        "Viêm tai giữa"
      ],
      "price": 150000
    },
    {
      "id": 23,
      "fullName": "Ông Gia Huy",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-ong-gia-huy.jpg",
      "room": "Phòng 208",
      "floor": "Tầng 2",
      "experience": "Hơn 11 năm kinh nghiệm phẫu thuật nội soi mũi xoang.",
      "scopeText": "Chẩn đoán và điều trị viêm xoang mạn, polyp mũi, lệch vách ngăn bằng nội soi.",
      "tags": [
        "Polyp mũi",
        "Lệch vách ngăn",
        "Viêm xoang mạn"
      ],
      "price": 150000
    },
    {
      "id": 24,
      "fullName": "Phan Ngọc Yến",
      "title": "ThS. BS.",
      "avatarUrl": "/images/doctors/bs-phan-ngoc-yen.webp",
      "room": "Phòng 209",
      "floor": "Tầng 2",
      "experience": "Hơn 13 năm kinh nghiệm khám tai - thính học và bệnh lý thanh quản.",
      "scopeText": "Đánh giá giảm thính lực, chóng mặt do tai, khàn tiếng kéo dài và bệnh lý thanh quản.",
      "tags": [
        "Giảm thính lực",
        "Chóng mặt do tai",
        "Khàn tiếng"
      ],
      "price": 150000
    }
  ],
  "5": [
    {
      "id": 9,
      "fullName": "Ngô Thanh Tùng",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-ngo-thanh-tung.jpg",
      "room": "Phòng 203",
      "floor": "Tầng 2",
      "experience": "Bác sĩ chuyên khoa Mắt.",
      "scopeText": "Khám khúc xạ, khô mắt, viêm kết mạc và tầm soát bệnh lý đáy mắt.",
      "tags": [],
      "price": 150000
    },
    {
      "id": 10,
      "fullName": "Đỗ Khánh Vân",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-do-khanh-van.jpg",
      "room": "Phòng 204",
      "floor": "Tầng 2",
      "experience": "Bác sĩ chuyên khoa Mắt.",
      "scopeText": "Khám khúc xạ, khô mắt, viêm kết mạc và tầm soát bệnh lý đáy mắt.",
      "tags": [],
      "price": 150000
    },
    {
      "id": 25,
      "fullName": "Lại Thanh Sơn",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-lai-thanh-son.jpg",
      "room": "Phòng 210",
      "floor": "Tầng 2",
      "experience": "Hơn 10 năm kinh nghiệm khám khúc xạ và tư vấn kính cho trẻ em, người lớn.",
      "scopeText": "Đo khúc xạ, theo dõi cận thị học đường, tư vấn kính gọng và kính tiếp xúc.",
      "tags": [
        "Cận thị học đường",
        "Loạn thị",
        "Kính tiếp xúc"
      ],
      "price": 150000
    },
    {
      "id": 26,
      "fullName": "Từ Bảo Châu",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-tu-bao-chau.jpg",
      "room": "Phòng 211",
      "floor": "Tầng 2",
      "experience": "Hơn 8 năm kinh nghiệm điều trị bệnh lý bề mặt nhãn cầu và mắt khô.",
      "scopeText": "Khám viêm kết mạc, viêm bờ mi, khô mắt và các bệnh lý bề mặt nhãn cầu.",
      "tags": [
        "Viêm kết mạc",
        "Viêm bờ mi",
        "Khô mắt"
      ],
      "price": 150000
    },
    {
      "id": 27,
      "fullName": "Quách Minh Hiếu",
      "title": "TS. BS.",
      "avatarUrl": "/images/doctors/bs-quach-minh-hieu.webp",
      "room": "Phòng 212",
      "floor": "Tầng 2",
      "experience": "Hơn 16 năm kinh nghiệm nhãn khoa, chuyên về đục thủy tinh thể và bệnh võng mạc.",
      "scopeText": "Theo dõi đục thủy tinh thể, bệnh võng mạc đái tháo đường, thoái hóa hoàng điểm tuổi già.",
      "tags": [
        "Đục thủy tinh thể",
        "Võng mạc đái tháo đường",
        "Hoàng điểm"
      ],
      "price": 150000
    }
  ],
  "6": [
    {
      "id": 11,
      "fullName": "Trịnh Minh Khôi",
      "title": "ThS. BS.",
      "avatarUrl": "/images/doctors/bs-trinh-minh-khoi.jpg",
      "room": "Phòng 205",
      "floor": "Tầng 2",
      "experience": "Bác sĩ chuyên khoa Thần kinh.",
      "scopeText": "Khám đau đầu, rối loạn giấc ngủ, chóng mặt và tê bì tay chân.",
      "tags": [],
      "price": 300000
    },
    {
      "id": 12,
      "fullName": "Lý Thảo Nguyên",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-ly-thao-nguyen.jpg",
      "room": "Phòng 206",
      "floor": "Tầng 2",
      "experience": "Bác sĩ chuyên khoa Thần kinh.",
      "scopeText": "Khám đau đầu, rối loạn giấc ngủ, chóng mặt và tê bì tay chân.",
      "tags": [],
      "price": 300000
    },
    {
      "id": 28,
      "fullName": "Trương Hải Đăng",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-truong-hai-dang.jpg",
      "room": "Phòng 213",
      "floor": "Tầng 2",
      "experience": "Hơn 10 năm kinh nghiệm điều trị đau đầu, đau dây thần kinh và rối loạn vận động.",
      "scopeText": "Khám đau nửa đầu, đau dây thần kinh sinh ba, run tay và các rối loạn vận động.",
      "tags": [
        "Đau nửa đầu",
        "Đau dây thần kinh",
        "Rối loạn vận động"
      ],
      "price": 300000
    },
    {
      "id": 29,
      "fullName": "Nghiêm Thị Mỹ Duyên",
      "title": "BS.",
      "avatarUrl": "/images/doctors/bs-nghiem-thi-my-duyen.webp",
      "room": "Phòng 214",
      "floor": "Tầng 2",
      "experience": "Hơn 8 năm kinh nghiệm nội thần kinh, theo dõi sau đột quỵ và sa sút trí tuệ.",
      "scopeText": "Tái khám sau tai biến mạch máu não, đánh giá suy giảm trí nhớ ở người lớn tuổi.",
      "tags": [
        "Sau đột quỵ",
        "Suy giảm trí nhớ",
        "Mất ngủ"
      ],
      "price": 300000
    },
    {
      "id": 30,
      "fullName": "Giang Văn Lợi",
      "title": "ThS. BS.",
      "avatarUrl": "/images/doctors/bs-giang-van-loi.webp",
      "room": "Phòng 215",
      "floor": "Tầng 2",
      "experience": "Hơn 12 năm kinh nghiệm điện não đồ, điện cơ và bệnh lý thần kinh ngoại biên.",
      "scopeText": "Chỉ định và đọc điện não đồ, điện cơ; điều trị động kinh, bệnh lý rễ thần kinh và thần kinh ngoại biên.",
      "tags": [
        "Động kinh",
        "Điện não đồ",
        "Chèn ép rễ thần kinh"
      ],
      "price": 300000
    }
  ]
};

export function getSpecialtiesMock(): Specialty[] {
  return MOCK_SPECIALTIES;
}

export function getSpecialtyDoctorsMock(specialtyId: number): DoctorCard[] {
  return MOCK_DOCTOR_CARDS_BY_SPECIALTY[specialtyId] ?? [];
}
