// 대영광송을 빼는 시기(대림·사순)를 날짜로 판별한다. 대축일 예외는 다루지 않는다.
export type Season = '대림' | '사순' | null;

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);
const add = (date: Date, days: number) => day(date.getFullYear(), date.getMonth() + 1, date.getDate() + days);

// 그레고리력 부활절 (Meeus/Jones/Butcher)
export function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return day(y, Math.floor(n / 31), (n % 31) + 1);
}

export function seasonOf(date: Date): Season {
  const y = date.getFullYear();
  const today = day(y, date.getMonth() + 1, date.getDate());
  // 대림 첫 주일: 성탄 전 네 번째 주일
  const christmas = day(y, 12, 25);
  const advent = add(christmas, -(christmas.getDay() || 7) - 21);
  if (today >= advent && today < christmas) return '대림';
  // 사순: 재의 수요일부터 성주간 수요일까지
  const e = easter(y);
  if (today >= add(e, -46) && today <= add(e, -4)) return '사순';
  return null;
}
