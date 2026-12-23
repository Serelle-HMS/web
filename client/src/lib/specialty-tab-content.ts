import {
  Stethoscope,
  Activity,
  Droplets,
  ScanLine,
  Droplet,
  Network,
  Layers,
  Sparkles,
  Ear,
  Wind,
  Mic,
  Moon,
  Glasses,
  Eye,
  Focus,
  Brain,
  Move,
  Zap,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

type ScopeGroup = { Icon: LucideIcon; title: string; items: string[] };
type Preparation = { title: string; detail: string };

export const SPECIALTY_TAB_CONTENT: Record<number, { scope: ScopeGroup[]; notes: Preparation[] }> =
  {
    1: {
      scope: [
        {
          Icon: Stethoscope,
          title: 'Thực quản và dạ dày',
          items: [
            'Trào ngược dạ dày thực quản',
            'Viêm loét dạ dày–tá tràng',
            'Nhiễm Helicobacter pylori',
          ],
        },
        {
          Icon: Activity,
          title: 'Đường ruột',
          items: ['Hội chứng ruột kích thích', 'Táo bón kéo dài', 'Viêm đại tràng'],
        },
        {
          Icon: Droplets,
          title: 'Gan và đường mật',
          items: ['Gan nhiễm mỡ', 'Viêm gan mạn', 'Sỏi mật'],
        },
        {
          Icon: ScanLine,
          title: 'Tầm soát tiêu hóa',
          items: [
            'Polyp đại trực tràng',
            'Xét nghiệm máu ẩn trong phân',
            'Đánh giá chỉ định nội soi',
          ],
        },
      ],
      notes: [
        {
          title: 'Nhật ký tiêu hóa',
          detail: 'Ghi lại thời điểm đau bụng, thay đổi đại tiện và món ăn liên quan.',
        },
        {
          title: 'Kết quả nội soi',
          detail: 'Mang theo báo cáo nội soi, sinh thiết hoặc siêu âm bụng đã có.',
        },
        {
          title: 'Thuốc đang sử dụng',
          detail: 'Liệt kê thuốc dạ dày, kháng sinh và thực phẩm bổ sung đang dùng.',
        },
        {
          title: 'Chuẩn bị nếu có nội soi',
          detail: 'Nếu có chỉ định nội soi, hãy hỏi nơi thực hiện về cách chuẩn bị.',
        },
      ],
    },
    2: {
      scope: [
        {
          Icon: Droplet,
          title: 'Đái tháo đường',
          items: ['Đái tháo đường tuýp 1 và 2', 'Tiền đái tháo đường', 'Theo dõi đường huyết'],
        },
        {
          Icon: Activity,
          title: 'Bệnh lý tuyến giáp',
          items: ['Suy giáp', 'Cường giáp', 'Bướu giáp và nhân giáp'],
        },
        {
          Icon: Network,
          title: 'Rối loạn chuyển hóa',
          items: ['Rối loạn lipid máu', 'Hội chứng chuyển hóa', 'Thừa cân và béo phì'],
        },
        {
          Icon: Stethoscope,
          title: 'Rối loạn nội tiết',
          items: [
            'Bệnh lý tuyến thượng thận',
            'Bệnh lý tuyến yên',
            'Rối loạn canxi và tuyến cận giáp',
          ],
        },
      ],
      notes: [
        {
          title: 'Kết quả xét nghiệm',
          detail: 'Mang theo kết quả đường huyết, HbA1c hoặc xét nghiệm tuyến giáp gần nhất.',
        },
        {
          title: 'Thuốc đang sử dụng',
          detail: 'Ghi tên và liều thuốc, kể cả insulin nếu đang dùng.',
        },
        {
          title: 'Nhật ký đường huyết',
          detail: 'Mang theo sổ hoặc dữ liệu đo đường huyết tại nhà nếu có.',
        },
        {
          title: 'Kiểm tra lịch hẹn',
          detail: 'Xác nhận giờ khám và hướng dẫn chuẩn bị nếu lịch có xét nghiệm.',
        },
      ],
    },
    3: {
      scope: [
        {
          Icon: Layers,
          title: 'Da viêm và dị ứng',
          items: ['Viêm da cơ địa', 'Viêm da tiếp xúc', 'Mề đay'],
        },
        {
          Icon: ScanLine,
          title: 'Mụn và sắc tố',
          items: ['Mụn trứng cá', 'Thâm sau viêm', 'Nám da'],
        },
        { Icon: Activity, title: 'Nhiễm trùng da', items: ['Nấm da', 'Chốc lở', 'Mụn cóc'] },
        {
          Icon: Sparkles,
          title: 'Tóc, da đầu và móng',
          items: ['Rụng tóc', 'Viêm da tiết bã', 'Nấm móng'],
        },
      ],
      notes: [
        {
          title: 'Ảnh vùng da thay đổi',
          detail: 'Mang ảnh chụp lúc tổn thương rõ nhất nếu biểu hiện xuất hiện từng đợt.',
        },
        {
          title: 'Sản phẩm đã dùng',
          detail: 'Ghi tên mỹ phẩm, kem bôi và thuốc đã sử dụng gần đây.',
        },
        {
          title: 'Kết quả khám da',
          detail: 'Mang theo kết quả soi da, xét nghiệm nấm hoặc sinh thiết nếu có.',
        },
        {
          title: 'Diễn biến triệu chứng',
          detail: 'Ghi lại thời điểm bắt đầu và những yếu tố làm triệu chứng thay đổi.',
        },
      ],
    },
    4: {
      scope: [
        {
          Icon: Ear,
          title: 'Tai và thính lực',
          items: ['Viêm tai giữa', 'Ù tai', 'Suy giảm thính lực'],
        },
        {
          Icon: Wind,
          title: 'Mũi và xoang',
          items: ['Viêm mũi dị ứng', 'Viêm xoang mạn', 'Polyp mũi'],
        },
        {
          Icon: Mic,
          title: 'Họng và giọng nói',
          items: ['Viêm amidan', 'Viêm họng kéo dài', 'Khàn tiếng'],
        },
        {
          Icon: Moon,
          title: 'Hô hấp khi ngủ',
          items: ['Ngáy kéo dài', 'Nghẹt mũi về đêm', 'Đánh giá nghi ngờ ngưng thở khi ngủ'],
        },
      ],
      notes: [
        {
          title: 'Kết quả đo thính lực',
          detail: 'Mang theo thính lực đồ hoặc kết quả nội soi tai mũi họng gần nhất.',
        },
        {
          title: 'Thuốc và dung dịch xịt',
          detail: 'Ghi tên các loại thuốc uống, thuốc nhỏ tai và xịt mũi đang dùng.',
        },
        {
          title: 'Diễn biến triệu chứng',
          detail: 'Ghi rõ triệu chứng ở một hay hai bên và thời điểm xuất hiện.',
        },
        {
          title: 'Thông tin về giấc ngủ',
          detail: 'Ghi lại tình trạng ngáy hoặc thức giấc nếu đây là lý do đi khám.',
        },
      ],
    },
    5: {
      scope: [
        { Icon: Glasses, title: 'Khúc xạ và thị lực', items: ['Cận thị', 'Viễn thị', 'Loạn thị'] },
        {
          Icon: Eye,
          title: 'Bề mặt nhãn cầu',
          items: ['Khô mắt', 'Viêm kết mạc', 'Viêm giác mạc'],
        },
        {
          Icon: ScanLine,
          title: 'Thủy tinh thể và nhãn áp',
          items: ['Đục thủy tinh thể', 'Tăng nhãn áp', 'Glôcôm'],
        },
        {
          Icon: Focus,
          title: 'Võng mạc',
          items: [
            'Bệnh võng mạc đái tháo đường',
            'Thoái hóa hoàng điểm',
            'Theo dõi tổn thương võng mạc',
          ],
        },
      ],
      notes: [
        {
          title: 'Kính đang sử dụng',
          detail: 'Mang theo kính hiện tại và đơn kính gần nhất nếu có.',
        },
        {
          title: 'Thuốc nhỏ mắt',
          detail: 'Mang theo lọ thuốc hoặc ghi tên các thuốc nhỏ mắt đang dùng.',
        },
        {
          title: 'Hồ sơ nhãn khoa',
          detail:
            'Mang theo kết quả đo thị lực, ảnh đáy mắt hoặc kết quả chụp cắt lớp võng mạc nếu có.',
        },
        {
          title: 'Kiểm tra lịch khám',
          detail: 'Xem hướng dẫn của cơ sở khám nếu lịch hẹn có giãn đồng tử.',
        },
      ],
    },
    6: {
      scope: [
        {
          Icon: Brain,
          title: 'Đau đầu và chóng mặt',
          items: ['Đau nửa đầu', 'Đau đầu căng cơ', 'Chóng mặt tái diễn'],
        },
        {
          Icon: Activity,
          title: 'Thần kinh ngoại biên',
          items: ['Tê bì tay chân', 'Hội chứng ống cổ tay', 'Đau dây thần kinh'],
        },
        {
          Icon: Move,
          title: 'Rối loạn vận động',
          items: ['Run tay', 'Bệnh Parkinson', 'Loạn trương lực cơ'],
        },
        {
          Icon: Zap,
          title: 'Cơn và nhận thức',
          items: ['Động kinh', 'Cơn mất ý thức tái diễn', 'Suy giảm trí nhớ'],
        },
      ],
      notes: [
        {
          title: 'Nhật ký triệu chứng',
          detail: 'Ghi lại thời điểm, thời gian kéo dài và số lần xảy ra của mỗi cơn.',
        },
        { title: 'Danh sách thuốc', detail: 'Liệt kê tên, liều và thời điểm uống thuốc hiện tại.' },
        {
          title: 'Kết quả thăm dò',
          detail: 'Mang theo kết quả MRI, CT, điện não hoặc điện cơ nếu có.',
        },
        {
          title: 'Thông tin từ người chứng kiến',
          detail: 'Nếu người thân từng chứng kiến cơn, nhờ họ ghi lại diễn biến.',
        },
      ],
    },
  };
