// 필사 동기화: 사용자의 GitHub 비공개 저장소에 장마다 파일 하나(copy/<책>/<장>.json)를 둔다.
import { BOOKS } from './content/bible';

// m은 마지막으로 고친 시각. 지운 절은 t를 비워 남겨야 다른 기기에서도 지워진다.
export type Entry = { t: string; d: string; m?: number };
export type Chapter = { done: boolean; doneAt: number; verses: Record<string, Entry> };
export type SyncConfig = { repo: string; token: string };
export type SyncProblem = 'auth' | 'repo' | 'public' | 'busy' | 'conflict' | 'data' | 'network';

export class SyncError extends Error {
  constructor(public problem: SyncProblem) { super(problem); }
}

export function validKey(key: string) {
  const [id, chapter] = key.split('/');
  const book = BOOKS.find((b) => b.id === id);
  return !!book && Number.isInteger(Number(chapter)) && Number(chapter) >= 1 && Number(chapter) <= book.chapters;
}

export function validVerses(verses: unknown): verses is Record<string, Entry> {
  return !!verses && typeof verses === 'object' && Object.entries(verses as Record<string, Entry>).every(([n, v]) =>
    /^[1-9]\d{0,2}$/.test(n) && typeof v.t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.d));
}

function newer(a: Entry, b: Entry) {
  const gap = (a.m ?? 0) - (b.m ?? 0);
  if (gap) return gap > 0 ? a : b;
  // 시각이 없는 옛 글끼리는 어느 기기에서 합쳐도 같은 쪽이 남게 한다
  return `${a.d}\n${a.t}` >= `${b.d}\n${b.t}` ? a : b;
}

// 절마다 나중에 고친 쪽이 남는다
export function mergeChapters(a: Chapter, b: Chapter): Chapter {
  const verses: Chapter['verses'] = { ...a.verses };
  Object.entries(b.verses).forEach(([n, v]) => { verses[n] = verses[n] ? newer(verses[n]!, v) : v; });
  const flag = a.doneAt === b.doneAt ? { done: a.done || b.done, doneAt: a.doneAt } : a.doneAt > b.doneAt ? a : b;
  return { done: flag.done, doneAt: flag.doneAt, verses };
}

// 내용 비교와 업로드에 쓰는 고정된 모양
export function serialize({ done, doneAt, verses }: Chapter) {
  const sorted = Object.fromEntries(Object.entries(verses).map(([n, v]) => [n, { t: v.t, d: v.d, m: v.m ?? 0 }]));
  return JSON.stringify({ done, doneAt, verses: sorted });
}

const base64 = (text: string) =>
  btoa(encodeURIComponent(text).replace(/%([0-9A-F]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16))));
const pathOf = (key: string) => `copy/${key.split('/').map(encodeURIComponent).join('/')}.json`;

export function github({ repo, token }: SyncConfig) {
  const root = `https://api.github.com/repos/${repo}`;

  async function call(path: string, init: { method?: string; body?: string; raw?: boolean } = {}) {
    // GET은 브라우저·iOS가 잠깐 저장해 두므로 주소를 매번 다르게 한다
    const url = init.method ? root + path : `${root}${path}${path.includes('?') ? '&' : '?'}t=${Date.now()}`;
    let res: Response;
    try {
      res = await fetch(url, {
        method: init.method,
        body: init.body,
        headers: { Authorization: `Bearer ${token}`, Accept: init.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' },
      });
    } catch {
      throw new SyncError('network');
    }
    if (res.status === 401) throw new SyncError('auth');
    if (res.status === 403 || res.status === 429) {
      const limited = res.status === 429 || res.headers.get('x-ratelimit-remaining') === '0' || /rate limit/i.test(await res.text());
      throw new SyncError(limited ? 'busy' : 'auth');
    }
    return res;
  }

  return {
    // 공개 저장소에는 절대 올리지 않는다
    async check(): Promise<string> {
      const res = await call('');
      if (!res.ok) throw new SyncError('repo');
      const info = await res.json();
      if (info.private !== true) throw new SyncError('public');
      return info.default_branch;
    },
    async list(branch: string): Promise<Record<string, string>> {
      const res = await call(`/git/trees/${encodeURIComponent(branch)}?recursive=1`);
      // 방금 만든 빈 저장소
      if (res.status === 404 || res.status === 409) return {};
      if (!res.ok) throw new SyncError('network');
      const found: Record<string, string> = {};
      for (const item of (await res.json()).tree as { path: string; sha: string }[]) {
        const key = /^copy\/(.+)\.json$/.exec(item.path)?.[1];
        if (key && validKey(key)) found[key] = item.sha;
      }
      return found;
    },
    async read(key: string): Promise<Chapter> {
      const res = await call(`/contents/${pathOf(key)}`, { raw: true });
      if (!res.ok) throw new SyncError('network');
      let data: Chapter;
      try { data = JSON.parse(await res.text()); } catch { throw new SyncError('data'); }
      if (typeof data.done !== 'boolean' || typeof data.doneAt !== 'number' || !validVerses(data.verses)) throw new SyncError('data');
      return data;
    },
    async write(key: string, chapter: Chapter, sha?: string): Promise<string> {
      const res = await call(`/contents/${pathOf(key)}`, {
        method: 'PUT',
        body: JSON.stringify({ message: `필사 ${key}`, content: base64(serialize(chapter)), sha }),
      });
      // 그사이 다른 기기가 올렸다
      if (res.status === 409 || res.status === 422) throw new SyncError('conflict');
      if (res.status === 404) throw new SyncError('auth');
      if (!res.ok) throw new SyncError('network');
      return (await res.json()).content.sha;
    },
  };
}
