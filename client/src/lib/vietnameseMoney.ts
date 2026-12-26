const UNITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const SCALES = ['', 'nghìn', 'triệu', 'tỷ'];

function readThreeDigits(num: number, full: boolean): string {
  const hundreds = Math.floor(num / 100);
  const tens = Math.floor((num % 100) / 10);
  const ones = num % 10;
  const parts: string[] = [];

  if (hundreds > 0 || full) {
    parts.push(`${UNITS[hundreds]} trăm`);
  }

  if (tens > 1) {
    parts.push(`${UNITS[tens]} mươi`);
    if (ones === 1) parts.push('mốt');
    else if (ones === 4) parts.push('tư');
    else if (ones === 5) parts.push('lăm');
    else if (ones > 0) parts.push(UNITS[ones]);
  } else if (tens === 1) {
    parts.push('mười');
    if (ones === 5) parts.push('lăm');
    else if (ones > 0) parts.push(UNITS[ones]);
  } else if (ones > 0) {
    if (hundreds > 0 || full) parts.push('lẻ');
    parts.push(UNITS[ones]);
  }

  return parts.join(' ');
}

/** Chuyển số tiền VNĐ sang chữ tiếng Việt dùng trên hóa đơn tài chính. */
export function numberToVietnameseWords(amount: number): string {
  const value = Math.max(0, Math.round(amount));
  if (value === 0) return 'Không đồng';

  const groups: number[] = [];
  let remaining = value;
  while (remaining > 0) {
    groups.push(remaining % 1000);
    remaining = Math.floor(remaining / 1000);
  }

  const words: string[] = [];
  for (let i = groups.length - 1; i >= 0; i -= 1) {
    const group = groups[i];
    if (group === 0) continue;
    const isLeading = i === groups.length - 1;
    const text = readThreeDigits(group, !isLeading);
    const scale = SCALES[i] ? ` ${SCALES[i]}` : '';
    words.push(`${text}${scale}`);
  }

  const sentence = `${words.join(' ').trim()} đồng`;
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}
