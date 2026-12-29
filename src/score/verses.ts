const isLyric = (line: string) => line.startsWith('w:');

// 음악 한 줄 아래에 붙은 w: 줄 수의 최댓값
export function verseCount(lines: string[]) {
  let run = 0, max = 0;
  for (const line of lines) {
    run = isLyric(line) ? run + 1 : 0;
    max = Math.max(max, run);
  }
  return max;
}

// verse 0은 전체. 고른 절의 '*' 자리에는 같은 위치의 1절 가사(사제 선창)를 넣는다.
export function pickVerse(lines: string[], verse: number) {
  if (!verse) return lines.join('\n');
  const tokens = (line: string) => line.slice(2).match(/[^\s-]+-?|-/g) ?? [];
  const out: string[] = [];
  let group: string[] = [];
  const flush = () => {
    if (!group.length) return;
    const first = tokens(group[0]!);
    const chosen = tokens(group[verse - 1] ?? group[0]!);
    out.push('w: ' + chosen.map((t, i) => (t === '*' ? first[i] ?? '*' : t)).join(' '));
    group = [];
  };
  for (const line of lines) {
    if (isLyric(line)) group.push(line);
    else { flush(); out.push(line); }
  }
  flush();
  return out.join('\n');
}
