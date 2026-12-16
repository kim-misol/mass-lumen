// 성경 본문과 필사는 Supabase에 있다. 기기에는 로그인 상태만 남는다(표 정의는 supabase/schema.sql).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { BOOKS } from './content/bible';
import { supabase } from './supabase';

// written은 직접 쓴 날짜. 가져온 번역본은 비어 있다.
export type Verse = { ko: string; en: string; written: string };
export type Verses = Record<string, Verse>;
export type Meta = { done: boolean; at: number; days: Record<string, number[]> };
export type Index = Record<string, Meta>;
export type Status = 'setup' | 'signed-out' | 'loading' | 'ready' | 'error';

export const chapterKey = (book: string, chapter: number) => `${book}/${chapter}`;
const split = (key: string) => {
  const [book, chapter] = key.split('/') as [string, string];
  return { book, chapter: Number(chapter) };
};

export function today(date = new Date()) {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

function db() {
  if (!supabase) throw new Error('not configured');
  return supabase;
}

function check<T>({ data, error }: { data: T; error: unknown }): T {
  if (error) throw error;
  return data;
}

// 한 번에 1,000줄까지만 오므로 나눠 받는다
async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = [];
  for (;;) {
    const part = check(await page(rows.length, rows.length + 999)) ?? [];
    rows.push(...part);
    if (part.length < 1000) return rows;
  }
}

type Row = { book: string; chapter: number; verse: number; ko: string | null; en: string | null; written: string | null; updated_at: string };

async function loadIndex(): Promise<Index> {
  const [written, marks] = await Promise.all([
    fetchAll<Pick<Row, 'book' | 'chapter' | 'verse' | 'written' | 'updated_at'>>((from, to) => db().from('mass_verses').select('book,chapter,verse,written,updated_at')
      .gt('written', '').order('book').order('chapter').order('verse').range(from, to)),
    fetchAll<{ book: string; chapter: number }>((from, to) => db().from('mass_marks').select('book,chapter')
      .eq('done', true).order('book').order('chapter').range(from, to)),
  ]);
  const index: Index = {};
  const meta = (book: string, chapter: number) => (index[chapterKey(book, chapter)] ??= { done: false, at: 0, days: {} });
  written.forEach((r) => {
    const m = meta(r.book, r.chapter);
    m.at = Math.max(m.at, Date.parse(r.updated_at));
    (m.days[r.written!] ??= []).push(r.verse);
  });
  marks.forEach((r) => { meta(r.book, r.chapter).done = true; });
  return index;
}

export async function loadVerses(key: string): Promise<Verses> {
  const { book, chapter } = split(key);
  const rows = check(await db().from('mass_verses').select('verse,ko,en,written').eq('book', book).eq('chapter', chapter).order('verse')) ?? [];
  return Object.fromEntries(rows.filter((r) => r.ko || r.en)
    .map((r) => [r.verse, { ko: r.ko ?? '', en: r.en ?? '', written: r.written ?? '' }]));
}

type Backup = { app: 'mass-lumen'; version: 1; chapters: Record<string, { done: boolean; verses: Record<string, { t: string; d: string }> }> };

// 모양이 하나라도 다르면 아무것도 쓰지 않는다
function parseBackup(text: string): Backup | undefined {
  try {
    const data = JSON.parse(text) as Backup;
    const ok = data.app === 'mass-lumen' && data.version === 1 && Object.entries(data.chapters).every(([key, c]) => {
      const { book, chapter } = split(key);
      const found = BOOKS.find((b) => b.id === book);
      return !!found && chapter >= 1 && chapter <= found.chapters && typeof c.done === 'boolean' &&
        Object.entries(c.verses).every(([n, v]) => /^[1-9]\d{0,2}$/.test(n) && typeof v.t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.d));
    });
    return ok ? data : undefined;
  } catch {
    return undefined;
  }
}

export function useCopyStore() {
  const [user, setUser] = useState<{ id: string; email: string }>();
  const [index, setIndex] = useState<Index>();
  const [status, setStatus] = useState<Status>(supabase ? 'loading' : 'setup');
  // 새로 받아 오면 올라간다. 읽는 화면이 다시 불러온다.
  const [revision, setRevision] = useState(0);
  const userId = useRef<string>(undefined);

  const refresh = useCallback(async () => {
    const asked = userId.current;
    if (!asked) return;
    try {
      const next = await loadIndex();
      if (userId.current !== asked) return;
      setIndex(next);
      setStatus('ready');
      setRevision((n) => n + 1);
    } catch {
      if (userId.current === asked) setStatus('error');
    }
  }, []);

  useEffect(() => {
    // 예전 GitHub 동기화에서 저장한 토큰은 지운다
    AsyncStorage.multiRemove(['mass-lumen/sync', 'mass-lumen/sync-state']).catch(() => {});
    if (!supabase) return;
    // 처음 한 번(저장된 로그인)도 이 알림으로 온다
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      userId.current = session?.user.id;
      setUser(session ? { id: session.user.id, email: session.user.email ?? '' } : undefined);
      if (!session) { setIndex(undefined); setStatus('signed-out'); }
    });
    const sub = AppState.addEventListener('change', (next) => { if (next === 'active') refresh(); });
    return () => { data.subscription.unsubscribe(); sub.remove(); };
  }, [refresh]);

  useEffect(() => {
    if (!user?.id) return;
    setStatus('loading');
    refresh();
  }, [user?.id, refresh]);

  // 본문은 그대로 두고 화면의 진행 상황만 다시 받는다
  const reloadIndex = async () => setIndex(await loadIndex());

  // 빈 글을 저장하면 한글을 지운다. 영어 원문이 없는 절은 줄째 지운다.
  const saveVerse = async (key: string, n: number, text: string) => {
    const where = split(key);
    const old = (await loadVerses(key))[n];
    const t = text.trim();
    const row = { ...where, verse: n };
    if (t !== (old?.ko ?? '')) {
      const updated_at = new Date().toISOString();
      if (t) check(await db().from('mass_verses').upsert({ ...row, ko: t, written: old?.written || today(), updated_at }));
      else if (old?.en) check(await db().from('mass_verses').update({ ko: '', written: '', updated_at }).match(row));
      else check(await db().from('mass_verses').delete().match(row));
      // 요약 갱신에 실패해도 저장은 된 것이다
      reloadIndex().catch(() => {});
    }
    return loadVerses(key);
  };

  const setDone = async (key: string, done: boolean) => {
    check(await db().from('mass_marks').upsert({ ...split(key), done }));
    await reloadIndex();
  };

  const exportAll = async () => {
    const rows = await fetchAll<Pick<Row, 'book' | 'chapter' | 'verse' | 'ko' | 'written'>>((from, to) => db().from('mass_verses').select('book,chapter,verse,ko,written')
      .neq('ko', '').order('book').order('chapter').order('verse').range(from, to));
    const current = await loadIndex();
    const chapters: Backup['chapters'] = {};
    rows.forEach((r) => {
      const key = chapterKey(r.book, r.chapter);
      const c = (chapters[key] ??= { done: !!current[key]?.done, verses: {} });
      c.verses[r.verse] = { t: r.ko!, d: r.written || '1970-01-01' };
    });
    const backup: Backup = { app: 'mass-lumen', version: 1, chapters };
    return JSON.stringify(backup);
  };

  // 불러온 장 수를 돌려준다. 형식이 틀리면 undefined.
  const importAll = async (text: string) => {
    const data = parseBackup(text.trim());
    if (!data) return undefined;
    const updated_at = new Date().toISOString();
    const rows = Object.entries(data.chapters).flatMap(([key, c]) => Object.entries(c.verses).filter(([, v]) => v.t)
      .map(([n, v]) => ({ ...split(key), verse: Number(n), ko: v.t, written: v.d < '2000' ? '' : v.d, updated_at })));
    for (let i = 0; i < rows.length; i += 500) check(await db().from('mass_verses').upsert(rows.slice(i, i + 500)));
    const marks = Object.entries(data.chapters).filter(([, c]) => c.done).map(([key]) => ({ ...split(key), done: true }));
    if (marks.length) check(await db().from('mass_marks').upsert(marks));
    await refresh();
    return Object.keys(data.chapters).length;
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await db().auth.signInWithPassword({ email, password });
    if (error) throw error;
  };
  const signOut = async () => { await db().auth.signOut(); };

  return { index, status, email: user?.email, revision, refresh, saveVerse, setDone, exportAll, importAll, signIn, signOut };
}

export type CopyStore = ReturnType<typeof useCopyStore>;
