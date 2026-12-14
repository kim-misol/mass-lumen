// 대림·사순과 주요 대축일을 날짜로 판별한다. 그 밖의 대축일은 다루지 않는다.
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

// 평일이어도 주일처럼 대영광송·신앙고백·제2독서가 있는 날.
// 주일과 겹쳐 옮기는 대축일은 다음 날로 본다.
export function solemnityOf(date: Date): string | null {
  const y = date.getFullYear();
  const key = (d: Date) => `${d.getMonth() + 1}-${d.getDate()}`;
  const moved = (m: number, d: number) => {
    const base = day(y, m, d);
    return key(base.getDay() === 0 ? add(base, 1) : base);
  };
  const today = key(date);
  if (today === '1-1') return '천주의 성모 마리아 대축일';
  if (today === '8-15') return '성모 승천 대축일';
  if (today === '12-25') return '주님 성탄 대축일';
  if (today === moved(12, 8)) return '원죄 없이 잉태되신 동정 마리아 대축일';
  if (today === moved(3, 19)) return '성 요셉 대축일';
  // 성주간·부활 팔일 축제에 걸리면 부활 제2주일 다음 월요일로 옮긴다
  const e = easter(y);
  const march25 = day(y, 3, 25);
  const annunciation = march25 >= add(e, -7) && march25 <= add(e, 7) ? key(add(e, 8)) : moved(3, 25);
  if (today === annunciation) return '주님 탄생 예고 대축일';
  return null;
}

export type LiturgicalColor = 'violet' | 'rose' | 'green' | 'red' | 'white';

// 그날의 전례 이름과 전례색. 성인 기념일·축일의 색은 다루지 않는다.
export function liturgicalDayOf(date: Date): { title: string; color: LiturgicalColor } {
  const y = date.getFullYear();
  const today = day(y, date.getMonth() + 1, date.getDate());
  const diff = (from: Date) => Math.round((today.getTime() - from.getTime()) / 86_400_000);
  const sunday = today.getDay() === 0;
  const solemnity = solemnityOf(today);
  const season = seasonOf(today);
  const e = easter(y);
  const fromEaster = diff(e);

  if (season === '대림') {
    const christmas = day(y, 12, 25);
    const week = Math.floor(diff(add(christmas, -(christmas.getDay() || 7) - 21)) / 7) + 1;
    if (solemnity) return { title: solemnity, color: 'white' };
    return { title: `대림 제${week}${sunday ? '주일' : '주간'}`, color: sunday && week === 3 ? 'rose' : 'violet' };
  }
  if (fromEaster === -7) return { title: '주님 수난 성지 주일', color: 'red' };
  if (fromEaster === -3) return { title: '성주간 목요일', color: 'white' };
  if (fromEaster === -2) return { title: '주님 수난 성금요일', color: 'red' };
  if (fromEaster === -1) return { title: '성토요일', color: 'violet' };
  if (fromEaster === 0) return { title: '주님 부활 대축일', color: 'white' };
  if (fromEaster === 49) return { title: '성령 강림 대축일', color: 'red' };
  if (solemnity) return { title: solemnity, color: 'white' };
  if (season === '사순') return { title: '사순 시기', color: fromEaster === -21 ? 'rose' : 'violet' };
  if (fromEaster > 0 && fromEaster < 49) return { title: '부활 시기', color: 'white' };
  // 한국은 주님 공현 대축일을 1월 2~8일 사이 주일에 지낸다
  const jan2 = day(y, 1, 2);
  const epiphany = add(jan2, (7 - jan2.getDay()) % 7);
  const baptism = add(epiphany, epiphany.getDate() >= 7 ? 1 : 7);
  if (today >= day(y, 12, 25) || today <= baptism) return { title: '성탄 시기', color: 'white' };
  return { title: '연중 시기', color: 'green' };
}
