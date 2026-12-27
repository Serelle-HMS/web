import { USE_MOCKS } from '../api/mocks';

/**
 * Công tắc các chức năng chưa có API trên máy chủ (main). Khi chạy với dữ liệu mẫu
 * (VITE_USE_MOCKS=true) mọi chức năng đều hiện để trình diễn; khi chạy với API thật thì ẩn,
 * để người dùng không gặp nút dẫn tới lỗi 404.
 *
 * Khi API của chức năng nào đã vào main: thêm biến môi trường tương ứng (ví dụ
 * VITE_FEATURE_HEALTH_PACKAGES=true) hoặc đổi `enabledFlag` của chức năng đó thành `true`,
 * rồi xóa công tắc khi không còn cần nữa.
 */
function enabledFlag(envValue: string | undefined): boolean {
  return USE_MOCKS || envValue === 'true';
}

export const FEATURES = {
  /** Nháp và lịch sử phiên bản bệnh án (cần /versions và trạng thái DRAFT khi lưu). */
  recordVersions: enabledFlag(import.meta.env.VITE_FEATURE_RECORD_VERSIONS),
  /** Yêu cầu hiệu chỉnh bệnh án của người bệnh và hàng đợi của bác sĩ. */
  amendments: enabledFlag(import.meta.env.VITE_FEATURE_AMENDMENTS),
  /** Khai báo trước buổi khám của người bệnh và thẻ xác nhận của bác sĩ. */
  preVisit: enabledFlag(import.meta.env.VITE_FEATURE_PRE_VISIT),
  /** Danh mục gói khám công khai, đặt lịch theo gói và quản trị giá gói. */
  healthPackages: enabledFlag(import.meta.env.VITE_FEATURE_HEALTH_PACKAGES),
  /** Quản lý bài viết sức khỏe trong cổng quản trị. */
  adminArticles: enabledFlag(import.meta.env.VITE_FEATURE_ADMIN_ARTICLES),
} as const;

export type FeatureKey = keyof typeof FEATURES;
