import type { AdminDoctor } from '../../api/types';

/** "BS. Nguyễn Văn An". */
export function doctorName(doctor: Pick<AdminDoctor, 'title' | 'fullName'>): string {
  return `${doctor.title} ${doctor.fullName}`;
}

/** Chữ viết tắt theo Figma: từ đầu và từ cuối của họ tên ("Phạm Thu Hằng" là "PH"). */
export function doctorInitials(fullName: string): string {
  const words = fullName.trim().split(/\s+/);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase();
}

/**
 * Cột "Kinh nghiệm" chỉ ghi số năm ("12 năm") lấy từ câu giới thiệu.
 * Câu không có số năm thì hiện nguyên câu, để trống thì null.
 */
export function doctorExperience(experience: string): string | null {
  const years = /(\d+)\s*năm/i.exec(experience);
  return years ? `${years[1]} năm` : experience.trim() || null;
}
