// 필사 저장. 양이 많아 장마다 따로 저장하고, 화면용 요약(index)만 한곳에 둔다.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BOOKS } from './content/bible';

export type Verses = Record<string, { t: string; d: string }>;
export type Meta = { done: boolean; at: number; days: Record<string, number[]> };
export type Index = Record<string, Meta>;

const INDEX = 'mass-lumen/copy-index';
const PREFIX = 'mass-lumen/copy/';
export const chapterKey = (book: string, chapter: number) => `${book}/${chapter}`;

export function today(date = new Date()) {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

export async function loadVerses(key: string): Promise<Verses> {
  const raw = await AsyncStorage.getItem(PREFIX + key);
  return raw ? JSON.parse(raw) : {};
}

function daysOf(verses: Verses) {
  const days: Meta['days'] = {};
  Object.entries(verses).forEach(([n, v]) => (days[v.d] ??= []).push(Number(n)));
  return days;
}

function validKey(key: string) {
  const [id, chapter] = key.split('/');
  const book = BOOKS.find((b) => b.id === id);
  return !!book && Number.isInteger(Number(chapter)) && Number(chapter) >= 1 && Number(chapter) <= book.chapters;
}

type Backup = { app: 'mass-lumen'; version: 1; chapters: Record<string, { done: boolean; verses: Verses }> };

// 모양이 하나라도 다르면 아무것도 쓰지 않는다
function parseBackup(text: string): Backup | undefined {
  try {
    const data = JSON.parse(text) as Backup;
    const ok = data.app === 'mass-lumen' && data.version === 1 && Object.entries(data.chapters).every(([key, c]) =>
      validKey(key) && typeof c.done === 'boolean' && Object.entries(c.verses).every(([n, v]) =>
        /^[1-9]\d{0,2}$/.test(n) && typeof v.t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.d)));
    return ok ? data : undefined;
  } catch {
    return undefined;
  }
}

export function useCopyStore() {
  const [index, setIndex] = useState<Index>();
  const [failed, setFailed] = useState(false);
  const ref = useRef<Index>(undefined);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    AsyncStorage.getItem(INDEX)
      .then((raw) => { ref.current = raw ? JSON.parse(raw) : {}; setIndex(ref.current); })
      .catch(() => setFailed(true));
  }, []);

  // 저장은 한 번에 하나씩. 요약을 읽지 못했으면 덮어쓰지 않는다.
  const write = useCallback(<T,>(job: (index: Index) => Promise<T>): Promise<T> => {
    const next = queue.current.then(async () => {
      if (!ref.current) throw new Error('not loaded');
      const draft = { ...ref.current };
      const result = await job(draft);
      await AsyncStorage.setItem(INDEX, JSON.stringify(draft));
      ref.current = draft;
      setIndex(draft);
      return result;
    });
    queue.current = next.catch(() => {});
    return next;
  }, []);

  const put = async (draft: Index, key: string, verses: Verses, done: boolean) => {
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(verses));
    if (done || Object.keys(verses).length) draft[key] = { done, at: Date.now(), days: daysOf(verses) };
    else delete draft[key];
  };

  // 빈 글을 저장하면 그 절을 지운다
  const saveVerse = (key: string, n: number, text: string) => write(async (draft) => {
    const verses = await loadVerses(key);
    const old = verses[n];
    if (text.trim()) verses[n] = { t: text.trim(), d: old?.d ?? today() };
    else delete verses[n];
    await put(draft, key, verses, !!draft[key]?.done && Object.keys(verses).length > 0);
    return verses;
  });

  const setDone = (key: string, done: boolean) => write(async (draft) => put(draft, key, await loadVerses(key), done));

  const exportAll = async () => {
    await queue.current;
    const chapters: Backup['chapters'] = {};
    for (const [key, meta] of Object.entries(ref.current ?? {})) {
      chapters[key] = { done: meta.done, verses: await loadVerses(key) };
    }
    const backup: Backup = { app: 'mass-lumen', version: 1, chapters };
    return JSON.stringify(backup);
  };

  // 불러온 장 수를 돌려준다. 형식이 틀리면 undefined.
  const importAll = async (text: string) => {
    const data = parseBackup(text.trim());
    if (!data) return undefined;
    return write(async (draft) => {
      for (const [key, c] of Object.entries(data.chapters)) {
        await put(draft, key, { ...(await loadVerses(key)), ...c.verses }, c.done || !!draft[key]?.done);
      }
      return Object.keys(data.chapters).length;
    });
  };

  return { index, failed, saveVerse, setDone, exportAll, importAll };
}

export type CopyStore = ReturnType<typeof useCopyStore>;
