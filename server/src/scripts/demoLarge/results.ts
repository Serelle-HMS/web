// Mẫu kết quả khám và đơn thuốc cho dữ liệu demo, theo tên chuyên khoa. Nội dung chỉ để minh họa.

export interface ResultTemplate {
  resultText: string;
  labResults: string | null;
  prescription: { name: string; dosage: string; instructions: string }[];
}

const drug = (name: string, dosage: string, instructions: string) => ({
  name,
  dosage,
  instructions,
});

export const RESULT_TEMPLATES: Record<string, ResultTemplate[]> = {
  'Tiêu hóa': [
    {
      resultText:
        'Viêm dạ dày nhẹ do trào ngược.\nĂn đúng bữa, hạn chế đồ cay nóng và cà phê khi đói.',
      labResults: 'Test hơi thở HP âm tính. Công thức máu trong giới hạn bình thường.',
      prescription: [
        drug('Esomeprazole 20mg', '1 viên/ngày', 'Uống trước bữa sáng 30 phút'),
        drug('Phosphalugel', '1 gói khi đau', 'Uống sau ăn 1 giờ'),
      ],
    },
    {
      resultText: 'Hội chứng ruột kích thích.\nHạn chế đồ nhiều dầu mỡ, uống đủ nước, ngủ đủ giấc.',
      labResults: 'Siêu âm bụng chưa phát hiện bất thường gan, mật, tụy.',
      prescription: [
        drug('Trimebutine 100mg', '1 viên x 3 lần/ngày', 'Uống trước ăn'),
        drug('Men vi sinh Lactobacillus', '1 gói x 2 lần/ngày', 'Pha nước nguội'),
      ],
    },
    {
      resultText: 'Táo bón chức năng.\nTăng rau xanh, chất xơ và vận động hằng ngày.',
      labResults: null,
      prescription: [
        drug('Macrogol 4000 10g', '1 gói/ngày', 'Pha với 200 ml nước, uống buổi sáng'),
      ],
    },
  ],
  'Nội tiết': [
    {
      resultText:
        'Đái tháo đường típ 2, đường huyết ổn định.\nDuy trì chế độ ăn ít đường, đi bộ 30 phút mỗi ngày.',
      labResults: 'HbA1c 6,8%. Đường huyết đói 7,1 mmol/L.',
      prescription: [drug('Metformin 500mg', '1 viên x 2 lần/ngày', 'Uống ngay sau ăn')],
    },
    {
      resultText: 'Suy giáp nhẹ.\nUống thuốc đều mỗi sáng và xét nghiệm lại theo hẹn.',
      labResults: 'TSH 6,4 mIU/L, FT4 trong giới hạn thấp.',
      prescription: [
        drug('Levothyroxine 50mcg', '1 viên/ngày', 'Uống lúc đói, trước ăn sáng 30 phút'),
      ],
    },
    {
      resultText: 'Rối loạn mỡ máu.\nGiảm mỡ động vật, tăng cá và rau.',
      labResults: 'LDL-C 4,1 mmol/L, Triglyceride 2,3 mmol/L.',
      prescription: [drug('Atorvastatin 10mg', '1 viên/ngày', 'Uống buổi tối')],
    },
  ],
  'Da liễu': [
    {
      resultText: 'Viêm da cơ địa đợt cấp nhẹ.\nDưỡng ẩm ngày 2 lần, tránh xà phòng tẩy mạnh.',
      labResults: null,
      prescription: [
        drug('Hydrocortisone 1% kem', 'Bôi 2 lần/ngày', 'Bôi lớp mỏng lên vùng tổn thương'),
        drug('Cetirizine 10mg', '1 viên/ngày', 'Uống buổi tối'),
      ],
    },
    {
      resultText: 'Mụn trứng cá mức độ trung bình.\nRửa mặt nhẹ nhàng, không tự nặn mụn.',
      labResults: null,
      prescription: [
        drug('Adapalene 0,1% gel', 'Bôi 1 lần/ngày', 'Bôi buổi tối, tránh vùng mắt'),
        drug('Benzoyl peroxide 2,5% gel', 'Chấm 1 lần/ngày', 'Chấm lên nốt mụn buổi sáng'),
      ],
    },
    {
      resultText: 'Nấm da thân.\nGiữ vùng da khô thoáng, không dùng chung khăn.',
      labResults: 'Soi tươi tìm thấy sợi nấm.',
      prescription: [
        drug('Clotrimazole 1% kem', 'Bôi 2 lần/ngày', 'Bôi tiếp 1 tuần sau khi hết ban'),
      ],
    },
  ],
  'Tai mũi họng': [
    {
      resultText: 'Viêm mũi dị ứng.\nTránh bụi và khói thuốc, giặt chăn gối thường xuyên.',
      labResults: null,
      prescription: [
        drug('Loratadine 10mg', '1 viên/ngày', 'Uống buổi sáng'),
        drug('Nước muối sinh lý 0,9%', '2 lần/ngày', 'Rửa mũi sáng và tối'),
      ],
    },
    {
      resultText: 'Viêm họng cấp do virus.\nUống nhiều nước ấm, nghỉ ngơi, hạn chế nói to.',
      labResults: null,
      prescription: [
        drug('Paracetamol 500mg', '1 viên khi sốt hoặc đau', 'Cách nhau ít nhất 4 giờ'),
        drug('Nước súc họng muối', '3 lần/ngày', 'Súc sau ăn'),
      ],
    },
    {
      resultText: 'Viêm ống tai ngoài.\nKhông ngoáy tai, giữ tai khô khi tắm.',
      labResults: 'Nội soi tai: ống tai đỏ nhẹ, màng nhĩ nguyên vẹn.',
      prescription: [
        drug('Thuốc nhỏ tai Ofloxacin 0,3%', '5 giọt x 2 lần/ngày', 'Nghiêng tai 5 phút'),
      ],
    },
  ],
  Mắt: [
    {
      resultText:
        'Khô mắt do dùng máy tính nhiều.\nNghỉ mắt 20 giây sau mỗi 20 phút nhìn màn hình.',
      labResults: 'Thị lực MP 10/10, MT 9/10.',
      prescription: [drug('Nước mắt nhân tạo', '1 giọt x 4 lần/ngày', 'Nhỏ cả hai mắt')],
    },
    {
      resultText: 'Viêm kết mạc dị ứng.\nKhông dụi mắt, đeo kính khi ra đường.',
      labResults: null,
      prescription: [drug('Olopatadine 0,1%', '1 giọt x 2 lần/ngày', 'Nhỏ sáng và tối')],
    },
    {
      resultText: 'Cận thị tăng độ.\nThay kính theo đơn, khám lại sau 6 tháng.',
      labResults: 'Đo khúc xạ: MP -2,25D, MT -2,00D.',
      prescription: [drug('Nước mắt nhân tạo', '1 giọt khi mỏi mắt', 'Không quá 6 lần/ngày')],
    },
  ],
  'Thần kinh': [
    {
      resultText: 'Đau đầu căng thẳng.\nNgủ đủ 7 giờ, giảm thời gian dùng màn hình buổi tối.',
      labResults: null,
      prescription: [drug('Paracetamol 500mg', '1 viên khi đau', 'Không quá 4 viên/ngày')],
    },
    {
      resultText: 'Rối loạn giấc ngủ.\nĐi ngủ và thức dậy đúng giờ, tránh cà phê sau 14 giờ.',
      labResults: null,
      prescription: [drug('Melatonin 3mg', '1 viên/ngày', 'Uống trước khi ngủ 30 phút')],
    },
    {
      resultText: 'Đau dây thần kinh tọa mức độ nhẹ.\nTập vật lý trị liệu, tránh bê vật nặng.',
      labResults: 'Nghiệm pháp Lasègue dương tính nhẹ bên phải.',
      prescription: [
        drug('Meloxicam 7,5mg', '1 viên/ngày', 'Uống sau ăn'),
        drug('Vitamin B1, B6, B12', '1 viên x 2 lần/ngày', 'Uống sau ăn'),
      ],
    },
  ],
};

/** Dùng khi chuyên khoa đã bị đổi tên trong ứng dụng. */
export const GENERIC_TEMPLATES: ResultTemplate[] = [
  {
    resultText: 'Sức khỏe ổn định.\nDuy trì ăn uống, vận động và khám lại khi có triệu chứng mới.',
    labResults: null,
    prescription: [drug('Vitamin tổng hợp', '1 viên/ngày', 'Uống sau ăn sáng')],
  },
];
