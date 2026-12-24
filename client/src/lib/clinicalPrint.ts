export interface ParsedLabMarker {
  name: string;
  value: string;
  unit: string;
  reference: string;
  flag: 'NORMAL' | 'HIGH' | 'LOW' | 'UNSPECIFIED';
}

/** Tách dòng xét nghiệm có cấu trúc dạng `Tên | Giá trị | Đơn vị | Tham chiếu | NORMAL|HIGH|LOW`. */
export function parseStructuredLabResults(raw: string | null): {
  markers: ParsedLabMarker[];
  notes: string[];
} {
  if (!raw?.trim()) return { markers: [], notes: [] };
  const markers: ParsedLabMarker[] = [];
  const notes: string[] = [];

  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const parts = line.split('|').map((s) => s.trim());
    if (parts.length >= 4) {
      const rawFlag = (parts[4] ?? '').toUpperCase();
      const flag: ParsedLabMarker['flag'] =
        rawFlag === 'HIGH' || rawFlag === 'H'
          ? 'HIGH'
          : rawFlag === 'LOW' || rawFlag === 'L'
            ? 'LOW'
            : rawFlag === 'NORMAL' || rawFlag === 'N'
              ? 'NORMAL'
              : 'UNSPECIFIED';
      markers.push({
        name: parts[0],
        value: parts[1],
        unit: parts[2],
        reference: parts[3],
        flag,
      });
    } else {
      notes.push(line);
    }
  }
  return { markers, notes };
}

export function parseDosingSchedule(
  dosage: string,
  instructions: string,
): {
  morning: string;
  noon: string;
  evening: string;
  summary: string;
} {
  // API cung cấp liều và cách dùng dạng văn bản; không tự suy ra số viên theo buổi.
  void instructions;
  return { morning: '—', noon: '—', evening: '—', summary: dosage };
}
