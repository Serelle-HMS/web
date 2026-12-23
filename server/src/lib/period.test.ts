import { describe, expect, it } from 'vitest';
import {
  countDays,
  countWeekdays,
  currentRange,
  instantRange,
  lastDaysRange,
  previousRange,
} from './period.js';

const at = (iso: string) => new Date(iso);

describe('currentRange (mục 5.42)', () => {
  it.each([
    ['2026-12-21T00:00:00+07:00', '2026-12-21', '2026-12-27'],
    ['2026-12-27T23:59:00+07:00', '2026-12-21', '2026-12-27'],
    // 00:30 thứ Hai giờ Việt Nam vẫn là Chủ nhật theo giờ UTC.
    ['2026-12-28T00:30:00+07:00', '2026-12-28', '2027-01-03'],
  ])('WEEK lúc %s', (now, from, to) => {
    expect(currentRange('WEEK', at(now))).toEqual({ from, to });
  });

  it.each([
    ['2026-12-23T10:00:00+07:00', '2026-12-01', '2026-12-31'],
    ['2026-02-28T10:00:00+07:00', '2026-02-01', '2026-02-28'],
    ['2028-02-01T10:00:00+07:00', '2028-02-01', '2028-02-29'],
    ['2027-01-01T00:30:00+07:00', '2027-01-01', '2027-01-31'],
  ])('MONTH lúc %s', (now, from, to) => {
    expect(currentRange('MONTH', at(now))).toEqual({ from, to });
  });
});

describe('countDays và previousRange', () => {
  it('đếm cả hai đầu', () => {
    expect(countDays({ from: '2026-12-01', to: '2026-12-01' })).toBe(1);
    expect(countDays({ from: '2025-01-01', to: '2026-01-01' })).toBe(366);
  });

  it.each([
    ['2026-12-21', '2026-12-27', '2026-12-14', '2026-12-20'],
    ['2026-12-01', '2026-12-31', '2026-10-31', '2026-11-30'],
    ['2026-03-05', '2026-03-05', '2026-03-04', '2026-03-04'],
  ])('kỳ liền trước cùng độ dài của %s – %s', (from, to, prevFrom, prevTo) => {
    expect(previousRange({ from, to })).toEqual({ from: prevFrom, to: prevTo });
  });
});

describe('lastDaysRange, countWeekdays và instantRange', () => {
  it('N ngày gần nhất tính cả hôm nay, theo giờ Việt Nam', () => {
    expect(lastDaysRange(7, at('2026-12-23T00:30:00+07:00'))).toEqual({
      from: '2026-12-17',
      to: '2026-12-23',
    });
    expect(lastDaysRange(30, at('2026-12-23T10:00:00+07:00')).from).toBe('2026-11-24');
  });

  it.each([
    ['2026-12-21', '2026-12-27', 5],
    ['2026-12-26', '2026-12-27', 0],
    ['2026-12-01', '2026-12-31', 23],
    ['2026-10-31', '2026-11-30', 21],
  ])('%s – %s có %d ngày làm việc', (from, to, expected) => {
    expect(countWeekdays({ from, to })).toBe(expected);
  });

  it('khoảng thời điểm từ 00:00 ngày đầu đến trước 00:00 sau ngày cuối, giờ Việt Nam', () => {
    expect(instantRange({ from: '2026-12-17', to: '2026-12-23' })).toEqual({
      gte: at('2026-12-16T17:00:00.000Z'),
      lt: at('2026-12-23T17:00:00.000Z'),
    });
  });
});
