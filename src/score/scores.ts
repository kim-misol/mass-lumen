import data from '../content/scores.json';

// 곡은 content/scores.json에 데이터만 넣으면 된다. step·line은 미사 화면에서 붙을 자리(content/mass.ts의 순서 id와 응답 번호).
// abc는 한 줄씩 담은 배열이고, 줄바꿈이 곧 악보의 줄바꿈이다.
export type Score = (typeof data)[number];

export const scoreFor = (step: string, line: number) => data.find((s) => s.step === step && s.line === line);
