import articleSeeds from './fixtures/articles.json';

export interface HealthArticleItem {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  specialtyName: string;
  readingMinutes: number;
  isFeatured: boolean;
  publishedAt: string;
  category: string;
  authorLabel?: string;
}

const seedOverrides: Record<string, Partial<HealthArticleItem>> = {
  'mau-cham-soc-da-day-moi-ngay': {
    title: '5 thói quen khoa học giúp bảo vệ niêm mạc dạ dày mỗi ngày',
    excerpt:
      'Ăn đúng giờ, giữ khoảng cách 3 giờ trước khi nằm và kiểm soát căng thẳng giúp giảm rõ rệt triệu chứng trào ngược dạ dày thực quản.',
    content:
      '## 1. Duy trì nhịp bữa ăn cố định\n\nBỏ bữa kéo dài khiến lượng axit dịch vị dư thừa tiếp xúc trực tiếp với niêm mạc dạ dày. Nên chia đều ba bữa chính đúng giờ và hạn chế ăn tối muộn sau 20:00.\n\n## 2. Không nằm ngay sau khi ăn\n\nGiữ tư thế ngồi thẳng hoặc đi bộ nhẹ từ 2 đến 3 giờ sau bữa ăn giúp cơ thắt thực quản dưới đóng kín, hạn chế ợ nóng và trào ngược ban đêm.\n\n## 3. Hạn chế chất kích thích lúc bụng đói\n\nCà phê đặc, trà đặc, đồ uống có cồn và món nhiều dầu mỡ làm tăng tiết axit. Nếu cần dùng, hãy uống sau bữa sáng nhẹ.\n\n## 4. Khi nào nên khám chuyên khoa Tiêu hóa?\n\nNếu đau vùng thượng vị, ợ chua, buồn nôn hoặc sụt cân không rõ nguyên nhân kéo dài quá hai tuần, hãy đặt lịch khám Tiêu hóa để được đánh giá nội soi hoặc xét nghiệm vi khuẩn HP kịp thời.',
    category: 'Dinh dưỡng & Phòng ngừa',
    readingMinutes: 4,
    isFeatured: true,
    authorLabel: 'Chuyên khoa Tiêu hóa · SERELLE',
  },
  'ba-dieu-nen-ghi-lai-truoc-buoi-kham': {
    title: 'Checklist 3 thông tin cần chuẩn bị trước buổi khám ngoại trú',
    excerpt:
      'Ghi nhanh diễn biến triệu chứng, danh sách thuốc đang dùng và câu hỏi ưu tiên giúp bác sĩ chẩn đoán chính xác ngay trong lần gặp đầu.',
    content:
      '## 1. Thời điểm khởi phát và mức độ triệu chứng\n\nHãy ghi lại thời điểm cơn đau hoặc dấu hiệu bất thường xuất hiện, tần suất lặp lại trong ngày và yếu tố khiến triệu chứng nặng lên hoặc dịu đi.\n\n## 2. Thuốc đang dùng và tiền sử dị ứng\n\nChuẩn bị ảnh chụp vỏ thuốc, thực phẩm chức năng đang sử dụng cùng thông tin dị ứng thuốc trong hồ sơ SERELLE để tránh tương tác bất lợi.\n\n## 3. Các câu hỏi bạn muốn bác sĩ giải đáp\n\nSắp xếp 2–3 thắc mắc quan trọng nhất trước buổi hẹn giúp buổi tư vấn rõ ràng, tránh bỏ sót lưu ý sau khi về nhà.',
    category: 'Chuẩn bị khám',
    readingMinutes: 3,
    isFeatured: true,
    authorLabel: 'Ban Tiếp nhận Lâm sàng · SERELLE',
  },
  'hoi-gi-khi-nhan-ket-qua-kham': {
    title: 'Cách đọc và trao đổi với bác sĩ khi nhận kết quả xét nghiệm',
    excerpt:
      'Hiểu rõ ý nghĩa các chỉ số nằm ngoài ngưỡng tham chiếu, mục đích từng loại thuốc và mốc tái khám cần thiết.',
    content:
      '## 1. Hỏi về các chỉ số cần theo dõi\n\nMột chỉ số hơi cao hoặc hơi thấp hơn ngưỡng chuẩn không phải lúc nào cũng là bệnh lý cấp tính. Hãy hỏi bác sĩ chỉ số nào cần điều chỉnh sinh hoạt và chỉ số nào cần kiểm tra lại.\n\n## 2. Nắm rõ phác đồ dùng thuốc\n\nVới mỗi thuốc được kê, kiểm tra kỹ liều lượng, thời điểm uống (trước hay sau ăn) và các phản ứng phụ nhẹ có thể gặp.\n\n## 3. Ghi nhận lịch tái khám và điều kiện xét nghiệm tiếp theo\n\nNếu cần xét nghiệm máu hoặc siêu âm bụng ở lần hẹn sau, hỏi trước việc có cần nhịn ăn hay giữ nước tiểu trước giờ khám hay không.',
    category: 'Kết quả & Đơn thuốc',
    readingMinutes: 3,
    isFeatured: true,
    authorLabel: 'Phòng Khám Đa khoa SERELLE',
  },
  'tim-don-thuoc-theo-ngay-kham': {
    title: 'Hướng dẫn tra cứu đơn thuốc và kết quả khám trực tuyến trên SERELLE',
    excerpt:
      'Xem lại toàn bộ lịch sử chẩn đoán, chỉ số sinh hiệu và hướng dẫn sử dụng thuốc theo từng ngày khám chỉ trong vài bước.',
    content:
      '## 1. Truy cập mục Kết quả khám\n\nĐăng nhập tài khoản bệnh nhân SERELLE, chọn mục “Kết quả & đơn thuốc” trên thanh điều hướng tài khoản.\n\n## 2. Đối chiếu theo ngày khám và bác sĩ\n\nMỗi phiếu khám lưu đầy đủ chuyên khoa, bác sĩ phụ trách, chẩn đoán lâm sàng và đơn thuốc chi tiết kèm hướng dẫn liều dùng.\n\n## 3. Tiện lợi khi tái khám nhiều chuyên khoa\n\nViệc lưu trữ xuyên suốt giúp bạn dễ dàng đối chiếu tiến triển giữa các lần khám mà không lo thất lạc giấy tờ.',
    category: 'Kết quả & Đơn thuốc',
    readingMinutes: 2,
    isFeatured: true,
    authorLabel: 'Hướng dẫn Bệnh nhân · SERELLE',
  },
  'ghi-lai-con-dau-truoc-khi-di-kham': {
    title: 'Mô tả triệu chứng đau đúng cách để bác sĩ định hướng nhanh hơn',
    excerpt:
      'Phân biệt tính chất đau âm ỉ, đau quặn hay đau lan giúp rút ngắn thời gian chẩn đoán trong buổi khám chuyên khoa.',
    content:
      '## 1. Xác định vị trí và hướng lan của cơn đau\n\nChú ý cơn đau tập trung ở một điểm hay lan ra vai, lưng hoặc vùng bụng dưới.\n\n## 2. Ghi nhận tính chất và chu kỳ xuất hiện\n\nĐau lúc đói hay sau khi ăn no, đau tăng khi vận động hay xuất hiện về đêm đều là dữ kiện quan trọng đối với bác sĩ Tiêu hóa và Ngoại thần kinh.',
    category: 'Chuẩn bị khám',
    readingMinutes: 3,
    isFeatured: false,
    authorLabel: 'Chuyên khoa Tiêu hóa · SERELLE',
  },
  'ho-so-tai-kham-sau-dieu-tri': {
    title: 'Tái khám sau điều trị cần mang theo những hồ sơ nào?',
    excerpt:
      'Tổng hợp giấy ra viện, kết quả chẩn đoán hình ảnh gần nhất và danh sách thuốc đang dùng để bác sĩ đánh giá liên tục.',
    content:
      '## 1. Sắp xếp hồ sơ theo mốc thời gian\n\nMang theo tóm tắt bệnh án, kết quả X-quang, CT hoặc xét nghiệm máu gần nhất đặt cạnh mốc đối chiếu trước đó.\n\n## 2. Ghi nhận đáp ứng sau điều trị\n\nCho bác sĩ biết mức độ cải thiện triệu chứng hoặc bất kỳ tác dụng không mong muốn nào xuất hiện trong quá trình dùng thuốc.',
    category: 'Kết quả & Đơn thuốc',
    readingMinutes: 3,
    isFeatured: false,
    authorLabel: 'Chuyên khoa Ngoại Thần kinh · SERELLE',
  },
  'doi-chieu-ket-qua-theo-thoi-gian': {
    title: 'Ý nghĩa của việc theo dõi chỉ số đường huyết và mỡ máu định kỳ',
    excerpt:
      'Đặt các kết quả HbA1c, glucose lúc đói và lipid máu cạnh nhau giúp phát hiện sớm nguy cơ chuyển hóa trước khi có triệu chứng.',
    content:
      '## 1. Tại sao không nên chỉ xem một lần xét nghiệm đơn lẻ?\n\nXu hướng tăng dần của đường huyết lúc đói hoặc LDL-cholesterol qua nhiều lần khám phản ánh rõ thay đổi chuyển hóa hơn một con số riêng lẻ.\n\n## 2. Chuẩn bị trước buổi xét nghiệm định kỳ\n\nNên nhịn ăn từ 8–10 giờ (chỉ uống nước lọc) trước khi lấy máu buổi sáng để đảm bảo độ chính xác cho các chỉ số đường huyết và triglyceride.',
    category: 'Kết quả & Đơn thuốc',
    readingMinutes: 4,
    isFeatured: false,
    authorLabel: 'Chuyên khoa Nội tiết · SERELLE',
  },
  'chuan-bi-cau-hoi-ve-goi-kham': {
    title: 'Kinh nghiệm lựa chọn gói khám sức khỏe tổng quát phù hợp độ tuổi',
    excerpt:
      'Phân biệt danh mục khám xin việc cơ bản, gói TT25 nam/nữ và các gói tầm soát chuyên sâu theo nhu cầu thực tế.',
    content:
      '## 1. Xác định mục đích kiểm tra sức khỏe\n\nNếu cần hoàn thiện hồ sơ hành chính, gói khám xin việc đã đáp ứng đầy đủ xét nghiệm cơ bản và X-quang ngực. Với người muốn kiểm tra toàn diện hằng năm, các gói TT25 bổ sung chức năng gan thận, điện tim và siêu âm chuyên biệt.\n\n## 2. Lưu ý khi đặt lịch gói khám trên SERELLE\n\nSau khi chọn gói khám phù hợp, phòng khám sẽ điều phối đội ngũ đa chuyên khoa đón tiếp theo khung giờ đã đặt để giảm thời gian chờ đợi.',
    category: 'Chuẩn bị khám',
    readingMinutes: 3,
    isFeatured: false,
    authorLabel: 'Tư vấn Gói khám · SERELLE',
  },
  'chuan-bi-thong-tin-khi-dua-tre-di-kham': {
    title: 'Đưa trẻ đi khám Tai Mũi Họng: Cha mẹ cần lưu ý những gì?',
    excerpt:
      'Chuẩn bị sổ tiêm chủng, nhật ký sốt và các thuốc hạ sốt đã dùng giúp buổi thăm khám nhẹ nhàng và an toàn hơn cho trẻ.',
    content:
      '## 1. Theo dõi thân nhiệt và triệu chứng đi kèm\n\nGhi lại các mốc giờ trẻ sốt, liều thuốc hạ sốt đã sử dụng, tình trạng ăn uống và số lần nôn hoặc ho.\n\n## 2. Chuẩn bị tâm lý cho trẻ trước khi khám\n\nGiải thích nhẹ nhàng với trẻ về việc bác sĩ sẽ soi tai, mũi, họng không đau để trẻ hợp tác tốt hơn trong phòng khám.',
    category: 'Chuẩn bị khám',
    readingMinutes: 3,
    isFeatured: false,
    authorLabel: 'Chuyên khoa Tai Mũi Họng · SERELLE',
  },
};

const additionalArticles: HealthArticleItem[] = [
  {
    slug: 'nhan-biet-som-roi-loan-tuyen-giap',
    title: 'Dấu hiệu nhận biết sớm rối loạn tuyến giáp dễ bị bỏ qua',
    excerpt:
      'Mệt mỏi kéo dài, thay đổi cân nặng bất thường hoặc tim đập nhanh có thể là tín hiệu sớm từ tuyến giáp cần được tầm soát.',
    content:
      '## 1. Cường giáp và suy giáp khác nhau thế nào?\n\nSuy giáp thường gây mệt mỏi, tăng cân, sợ lạnh và rụng tóc; trong khi cường giáp gây hồi hộp, sụt cân nhanh, run tay và khó ngủ.\n\n## 2. Phương pháp chẩn đoán đơn giản\n\nChỉ với xét nghiệm máu định lượng TSH, FT4 kết hợp siêu âm tuyến giáp tại chuyên khoa Nội tiết, bác sĩ có thể đánh giá chính xác chức năng tuyến giáp.',
    coverImageUrl: '/images/packages/hm-tt25-nu.webp',
    specialtyName: 'Nội tiết',
    readingMinutes: 4,
    isFeatured: false,
    publishedAt: '2026-12-19T02:00:00.000Z',
    category: 'Bệnh lý thường gặp',
    authorLabel: 'Chuyên khoa Nội tiết · SERELLE',
  },
  {
    slug: 'bao-ve-thi-luc-cho-nguoi-lam-viec-van-phong',
    title: 'Bảo vệ thị lực và phòng hội chứng khô mắt khi dùng máy tính',
    excerpt:
      'Áp dụng quy tắc 20-20-20, điều chỉnh ánh sáng màn hình và khám khúc xạ định kỳ giúp hạn chế mỏi mắt mãn tính.',
    content:
      '## 1. Quy tắc 20-20-20 đơn giản mà hiệu quả\n\nCứ mỗi 20 phút làm việc trước màn hình, hãy nhìn ra xa khoảng 6 mét trong tối thiểu 20 giây để cơ điều tiết mắt được thư giãn.\n\n## 2. Khi nào cần gặp bác sĩ chuyên khoa Mắt?\n\nNếu xuất hiện cộm rát mắt kéo dài, nhìn mờ thoáng qua vào cuối ngày hoặc chói sáng bất thường, hãy kiểm tra nhãn áp và bề mặt nhãn cầu kịp thời.',
    coverImageUrl: '/images/specialty-detail/mat-overview.jpg',
    specialtyName: 'Mắt',
    readingMinutes: 3,
    isFeatured: false,
    publishedAt: '2026-12-15T02:00:00.000Z',
    category: 'Dinh dưỡng & Phòng ngừa',
    authorLabel: 'Chuyên khoa Mắt · SERELLE',
  },
  {
    slug: 'cham-soc-da-nhay-cam-giam-kich-ung-thoi-tiet',
    title: 'Chăm sóc da nhạy cảm đúng cách khi giao mùa',
    excerpt:
      'Phục hồi hàng rào bảo vệ da với sữa rửa mặt dịu nhẹ, dưỡng ẩm kịp thời và tránh tự ý bôi thuốc chứa corticoid.',
    content:
      '## 1. Tối giản quy trình chăm sóc da hằng ngày\n\nƯu tiên làm sạch dịu nhẹ độ pH cân bằng và thoa kem dưỡng ẩm ngay sau khi rửa mặt khi da còn ẩm.\n\n## 2. Cảnh giác với kem trộn và thuốc bôi không rõ nguồn gốc\n\nCác chế phẩm chứa corticoid mạnh có thể giảm đỏ nhanh nhưng gây teo da, giãn mạch và bùng phát viêm da nặng hơn khi ngưng thuốc.',
    coverImageUrl: '/images/specialty-detail/da-lieu-overview.jpg',
    specialtyName: 'Da liễu',
    readingMinutes: 4,
    isFeatured: false,
    publishedAt: '2026-12-11T02:00:00.000Z',
    category: 'Dinh dưỡng & Phòng ngừa',
    authorLabel: 'Chuyên khoa Da liễu · SERELLE',
  },
];

const mergedSeedArticles: HealthArticleItem[] = articleSeeds.map((seed) => {
  const override = seedOverrides[seed.slug] ?? {};
  return {
    slug: seed.slug,
    title: override.title ?? seed.title,
    excerpt: override.excerpt ?? seed.excerpt,
    content: override.content ?? seed.content,
    coverImageUrl: override.coverImageUrl ?? seed.coverImageUrl,
    specialtyName: override.specialtyName ?? seed.specialtyName,
    readingMinutes: override.readingMinutes ?? seed.readingMinutes,
    isFeatured: override.isFeatured ?? seed.isFeatured,
    publishedAt: seed.publishedAt,
    category: override.category ?? seed.category ?? 'Dinh dưỡng & Phòng ngừa',
    authorLabel: override.authorLabel ?? `Chuyên khoa ${seed.specialtyName} · SERELLE`,
  };
});

export const HEALTH_ARTICLES_CATALOG: HealthArticleItem[] = [
  ...additionalArticles,
  ...mergedSeedArticles,
].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
