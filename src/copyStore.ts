// 필사 저장. 양이 많아 장마다 따로 저장하고, 화면용 요약(index)만 한곳에 둔다.
// 앱 전체에서 한 번만 만든다(App.tsx). 저장과 동기화가 같은 줄을 서야 서로 덮어쓰지 않는다.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { type Chapter, type Entry, github, mergeChapters, serialize, type SyncConfig, SyncError, type SyncProblem, validKey, validVerses } from './copySync';

export type Verses = Record<string, Entry>;
export type Meta = { done: boolean; at: number; days: Record<string, number[]> };
export type Index = Record<string, Meta>;
export type SyncStatus = { state: 'off' | 'syncing' | 'ok' } | { state: 'error'; problem: SyncProblem };

const INDEX = 'mass-lumen/copy-index';
const PREFIX = 'mass-lumen/copy/';
const CONFIG = 'mass-lumen/sync';
const STATE = 'mass-lumen/sync-state';
export const chapterKey = (book: string, chapter: number) => `${book}/${chapter}`;

export function today(date = new Date()) {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

// 지운 절은 화면과 백업에서 뺀다
const live = (verses: Verses): Verses => Object.fromEntries(Object.entries(verses).filter(([, v]) => v.t));

async function loadChapter(key: string, meta?: Meta): Promise<Chapter> {
  const raw = await AsyncStorage.getItem(PREFIX + key);
  const data = raw ? JSON.parse(raw) : {};
  // 동기화 전에 저장한 글은 절 목록만 있다
  return data.verses ? data : { done: !!meta?.done, doneAt: 0, verses: data };
}

export const loadVerses = async (key: string) => live((await loadChapter(key)).verses);

function daysOf(verses: Verses) {
  const days: Meta['days'] = {};
  Object.entries(verses).forEach(([n, v]) => (days[v.d] ??= []).push(Number(n)));
  return days;
}

async function put(draft: Index, key: string, chapter: Chapter) {
  await AsyncStorage.setItem(PREFIX + key, JSON.stringify(chapter));
  const verses = live(chapter.verses);
  if (!Object.keys(verses).length) return void delete draft[key];
  const at = Math.max(draft[key]?.at ?? 0, ...Object.values(verses).map((v) => v.m ?? 0));
  draft[key] = { done: chapter.done, at, days: daysOf(verses) };
}

type Backup = { app: 'mass-lumen'; version: 1; chapters: Record<string, { done: boolean; verses: Verses }> };

// 모양이 하나라도 다르면 아무것도 쓰지 않는다
function parseBackup(text: string): Backup | undefined {
  try {
    const data = JSON.parse(text) as Backup;
    const ok = data.app === 'mass-lumen' && data.version === 1 && Object.entries(data.chapters).every(([key, c]) =>
      validKey(key) && typeof c.done === 'boolean' && validVerses(c.verses));
    return ok ? data : undefined;
  } catch {
    return undefined;
  }
}

// dirty: 아직 올리지 못한 장과 마지막으로 고친 시각 / shas: 마지막으로 맞춘 파일
type SyncState = { repo: string; shas: Record<string, string>; dirty: Record<string, number> };
const freshState = (repo: string): SyncState => ({ repo, shas: {}, dirty: {} });

export function useCopyStore() {
  const [index, setIndex] = useState<Index>();
  const [failed, setFailed] = useState(false);
  const [config, setConfig] = useState<SyncConfig>();
  const [status, setStatus] = useState<SyncStatus>({ state: 'off' });
  // 동기화로 글이 바뀌면 올라간다. 읽는 화면이 다시 불러온다.
  const [revision, setRevision] = useState(0);
  const ref = useRef<Index>(undefined);
  const configRef = useRef<SyncConfig>(undefined);
  const state = useRef<SyncState>(freshState(''));
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const running = useRef(false);
  const again = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // 저장은 한 번에 하나씩. 요약을 읽지 못했으면 덮어쓰지 않는다.
  const write = useCallback(<T,>(job: (index: Index) => Promise<T>): Promise<T> => {
    const next = queue.current.then(async () => {
      if (!ref.current) throw new Error('not loaded');
      const draft = { ...ref.current };
      const result = await job(draft);
      await AsyncStorage.setItem(INDEX, JSON.stringify(draft));
      await AsyncStorage.setItem(STATE, JSON.stringify(state.current));
      ref.current = draft;
      setIndex(draft);
      return result;
    });
    queue.current = next.catch(() => {});
    return next;
  }, []);

  const syncOnce = useCallback(async (target: SyncConfig) => {
    const api = github(target);
    const remote = await api.list(await api.check());
    const local = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(PREFIX)).map((k) => k.slice(PREFIX.length));
    for (const key of new Set([...Object.keys(remote), ...local.filter(validKey)])) {
      if (configRef.current !== target) return;
      const sha = remote[key];
      const stamp = state.current.dirty[key];
      const changed = sha !== state.current.shas[key];
      if (sha && !changed && !stamp) continue;
      const theirs = sha && changed ? await api.read(key) : undefined;
      const mine = await write(async (draft) => {
        const before = await loadChapter(key, draft[key]);
        if (!theirs) return before;
        const merged = mergeChapters(before, theirs);
        if (serialize(merged) !== serialize(before)) {
          await put(draft, key, merged);
          setRevision((n) => n + 1);
        }
        return merged;
      });
      const saved = theirs && serialize(theirs) === serialize(mine) ? sha! : await api.write(key, mine, sha);
      await write(async () => {
        if (configRef.current !== target) return;
        state.current.shas[key] = saved;
        // 올리는 동안 또 고쳤으면 다음에 다시 올린다
        if (state.current.dirty[key] === stamp) delete state.current.dirty[key];
      });
    }
  }, [write]);

  const sync = useCallback(async () => {
    if (!ref.current || !configRef.current) return;
    if (running.current) return void (again.current = true);
    running.current = true;
    let retries = 2;
    do {
      again.current = false;
      const target: SyncConfig | undefined = configRef.current;
      if (!target) break;
      setStatus({ state: 'syncing' });
      try {
        await syncOnce(target);
        if (configRef.current === target) setStatus({ state: 'ok' });
      } catch (e) {
        const problem = e instanceof SyncError ? e.problem : 'data';
        if (problem === 'conflict' && retries-- > 0) again.current = true;
        else if (configRef.current === target) setStatus({ state: 'error', problem });
      }
    } while (again.current);
    running.current = false;
  }, [syncOnce]);

  const syncSoon = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(sync, 3000);
  };

  useEffect(() => {
    Promise.all([INDEX, CONFIG, STATE].map((key) => AsyncStorage.getItem(key)))
      .then(([rawIndex, rawConfig, rawState]) => {
        ref.current = rawIndex ? JSON.parse(rawIndex) : {};
        configRef.current = rawConfig ? JSON.parse(rawConfig) : undefined;
        state.current = rawState ? JSON.parse(rawState) : freshState(configRef.current?.repo ?? '');
        setIndex(ref.current);
        setConfig(configRef.current);
        sync();
      })
      .catch(() => setFailed(true));
    // 앱이나 웹 탭으로 돌아올 때 맞춘다
    const sub = AppState.addEventListener('change', (next) => { if (next === 'active') sync(); });
    return () => sub.remove();
  }, [sync]);

  const connect = async (next: SyncConfig) => {
    await github(next).check();
    await write(async () => {
      if (state.current.repo !== next.repo) state.current = freshState(next.repo);
      await AsyncStorage.setItem(CONFIG, JSON.stringify(next));
      configRef.current = next;
    });
    setConfig(next);
    sync();
  };

  const disconnect = async () => {
    clearTimeout(timer.current);
    configRef.current = undefined;
    await write(async () => {
      state.current = freshState('');
      await AsyncStorage.removeItem(CONFIG);
    });
    setConfig(undefined);
    setStatus({ state: 'off' });
  };

  // 빈 글을 저장하면 그 절을 지운다
  const saveVerse = async (key: string, n: number, text: string) => {
    const verses = await write(async (draft) => {
      const chapter = await loadChapter(key, draft[key]);
      const old = chapter.verses[n];
      const t = text.trim();
      if (t === (old?.t ?? '')) return live(chapter.verses);
      chapter.verses[n] = { t, d: old?.t ? old.d : today(), m: Date.now() };
      if (!Object.keys(live(chapter.verses)).length) Object.assign(chapter, { done: false, doneAt: Date.now() });
      await put(draft, key, chapter);
      state.current.dirty[key] = Date.now();
      return live(chapter.verses);
    });
    syncSoon();
    return verses;
  };

  const setDone = async (key: string, done: boolean) => {
    await write(async (draft) => {
      await put(draft, key, { ...(await loadChapter(key, draft[key])), done, doneAt: Date.now() });
      state.current.dirty[key] = Date.now();
    });
    syncSoon();
  };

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
    const count = await write(async (draft) => {
      for (const [key, c] of Object.entries(data.chapters)) {
        const chapter = await loadChapter(key, draft[key]);
        const now = Date.now();
        for (const [n, v] of Object.entries(c.verses)) {
          if (v.t && v.t !== chapter.verses[n]?.t) chapter.verses[n] = { t: v.t, d: v.d, m: now };
        }
        if (c.done && !chapter.done) Object.assign(chapter, { done: true, doneAt: now });
        await put(draft, key, chapter);
        state.current.dirty[key] = now;
      }
      return Object.keys(data.chapters).length;
    });
    syncSoon();
    return count;
  };

  return { index, failed, revision, config, status, saveVerse, setDone, exportAll, importAll, connect, disconnect, sync };
}

export type CopyStore = ReturnType<typeof useCopyStore>;
