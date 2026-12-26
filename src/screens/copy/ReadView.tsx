import { Fragment, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Book } from '../../content/bible';
import { COPY } from '../../content/copy';
import { chapterKey, type CopyStore, loadVerses, type Verses } from '../../copyStore';
import type { PrefsApi } from '../../storage';
import { useTheme } from '../../theme';
import { Chip } from '../../ui';
import { usePage } from '../styles';
import { Back, Button } from './parts';

const NEXT_SCALE: Record<number, number> = { 0.85: 1, 1: 1.2, 1.2: 1.4, 1.4: 0.85 };

// 부모가 key를 장마다 바꿔 주므로 상태는 장 하나의 것이다
export function ReadView({ book, chapter, store, prefs, update, onBack, onChapter }: PrefsApi & {
  book: Book; chapter: number; store: CopyStore; onBack: () => void; onChapter: (chapter: number) => void;
}) {
  const page = usePage();
  const t = useTheme();
  const key = chapterKey(book.id, chapter);
  const [verses, setVerses] = useState<Verses>();
  // at은 쓰는 칸의 자리, draft는 저장 전의 새 글(안 고쳤으면 없음)
  const [writing, setWriting] = useState<{ at: number; number: string; draft?: string }>();
  const [error, setError] = useState<string>();
  // 영어 원문으로 보고 있는 절
  const [english, setEnglish] = useState<ReadonlySet<number>>(new Set());
  const busy = useRef(false);
  const scroll = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    loadVerses(key).then((next) => { setVerses(next); setError(undefined); }).catch(() => setError(COPY.loadFailed));
  }, [key, store.revision]);

  const numbers = Object.keys(verses ?? {}).map(Number).sort((a, b) => a - b);
  const max = numbers[numbers.length - 1] ?? 0;
  const done = !!store.index?.[key]?.done;
  const size = { fontSize: 17 * prefs.scale, lineHeight: 29 * prefs.scale };

  const open = (n: number) => {
    // 쓰던 글은 버리지 않는다
    if (writing?.draft?.trim() && n !== writing.at) return setError(COPY.unsaved);
    setError(undefined);
    setWriting({ at: n, number: String(n) });
  };
  const start = (n: number) => setWriting({ at: n, number: String(n) });
  const append = () => { start(max + 1); setTimeout(() => scroll.current?.scrollToEnd(), 100); };
  const renumber = (value: string) => writing && setWriting({ ...writing, number: value.replace(/\D/g, '').slice(0, 3) });
  const saved = verses?.[writing?.number ?? '']?.ko || undefined;
  const value = writing?.draft ?? saved ?? '';
  const toggle = (n: number) => {
    const next = new Set(english);
    if (!next.delete(n)) next.add(n);
    setEnglish(next);
  };
  const save = async () => {
    const n = Number(writing?.number);
    if (!writing || !n || busy.current) return;
    busy.current = true;
    try {
      const existed = !!verses?.[n];
      const next = await store.saveVerse(key, n, value);
      setVerses(next);
      setError(undefined);
      // 이어 쓰는 중이면 다음 절로, 고친 것이면 닫는다
      if (!existed && value.trim()) start(n + 1);
      else setWriting(undefined);
    } catch {
      setError(COPY.saveFailed);
    } finally {
      busy.current = false;
    }
  };

  const composer = writing && (
    <View style={[s.composer, { borderColor: t.accent }]}>
      <View style={s.numberRow}>
        <TextInput value={writing.number} onChangeText={renumber} inputMode="numeric" keyboardType="number-pad" accessibilityLabel={COPY.verseNumber}
          style={[s.number, { color: t.ink, borderColor: t.line }]} />
        <Text style={{ color: t.soft }}>절</Text>
      </View>
      {writing.draft !== undefined && saved !== undefined && Number(writing.number) !== writing.at && <Text style={page.note}>{COPY.overwrite}</Text>}
      <TextInput value={value} onChangeText={(draft) => setWriting({ ...writing, draft })} multiline autoFocus
        accessibilityLabel={`${writing.number}절 본문`} placeholder={COPY.versePlaceholder} placeholderTextColor={t.soft} style={[page.input, size]} />
      {error && <Text style={[page.text, { color: t.accent }]}>{error}</Text>}
      <View style={s.actions}>
        <Button label="닫기" flex={1} onPress={() => setWriting(undefined)} />
        <Button label="저장" main flex={2} onPress={save} />
      </View>
    </View>
  );

  const target = writing?.at;
  // 쓰는 칸은 해당 절 자리에 둔다
  const rows = [...new Set([...numbers, ...(target ? [target] : [])])].sort((a, b) => a - b);

  return (
    <View style={s.fill}>
      <View style={[s.head, { borderColor: t.line }]}>
        <Back label={book.name} onPress={onBack} />
        <Chip label="가 ＋" onPress={() => update({ scale: NEXT_SCALE[prefs.scale] ?? 1 })} />
      </View>
      <ScrollView ref={scroll} contentContainerStyle={page.body} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <Text style={page.title}>{chapter}{book.unit}</Text>
        {error && !writing && <Text style={[page.text, { color: t.accent }]}>{error}</Text>}
        {!verses && !error && <Text style={page.note}>{COPY.loading}</Text>}
        {numbers.length > 0 && <Text style={page.note}>{COPY.editHint}</Text>}
        {verses && !rows.length && !writing && <Text style={page.note}>{COPY.emptyChapter}</Text>}
        {rows.map((n, i) => {
          const from = (rows[i - 1] ?? 0) + 1;
          return (
            <Fragment key={n}>
              {from < n && (
                <Pressable accessibilityRole="button" onPress={() => open(from)} style={[s.gap, { borderColor: t.accent, backgroundColor: t.tint }]}>
                  <Text style={{ color: t.accent, fontSize: 13 }}>{COPY.gap(from === n - 1 ? String(from) : `${from}–${n - 1}`)}</Text>
                </Pressable>
              )}
              {n === target ? composer : (
                <Pressable accessibilityRole="button" accessibilityHint={COPY.editHint} onPress={() => toggle(n)} onLongPress={() => open(n)} style={s.verse}>
                  <Text style={[s.mark, { color: t.accent, lineHeight: size.lineHeight }]}>{n}</Text>
                  {english.has(n)
                    ? <Text style={[s.body, size, { color: t.accent }]}>{verses![n]?.en || COPY.noEnglish}</Text>
                    : <Text style={[s.body, size, { color: verses![n]?.ko ? t.ink : t.soft }]}>{verses![n]?.ko || COPY.noKorean}</Text>}
                </Pressable>
              )}
            </Fragment>
          );
        })}
        {numbers.length > 0 && (
          <>
            <View style={page.row}>
              <Chip label={done ? `✓ 이 ${book.unit} 다 썼어요` : `이 ${book.unit} 다 썼어요`} on={done}
                onPress={() => store.setDone(key, !done).catch(() => setError(COPY.saveFailed))} />
            </View>
          </>
        )}
      </ScrollView>
      {!writing && (
        <View style={s.foot}>
          <Button label={`‹ 이전`} flex={1} disabled={chapter <= 1} onPress={() => onChapter(chapter - 1)} />
          <Button label={`${max + 1}절 추가`} main flex={2} disabled={!verses} onPress={append} />
          <Button label={`다음 ›`} flex={1} disabled={chapter >= book.chapters} onPress={() => onChapter(chapter + 1)} />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 6, borderBottomWidth: 1 },
  verse: { flexDirection: 'row', gap: 10, minHeight: 44 },
  mark: { width: 24, textAlign: 'right', fontSize: 12, fontWeight: '700' },
  body: { flex: 1 },
  gap: { minHeight: 44, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  composer: { gap: 8, padding: 12, borderRadius: 14, borderWidth: 1 },
  numberRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  number: { minHeight: 44, width: 72, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, fontSize: 16, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 8 },
  foot: { flexDirection: 'row', gap: 8, paddingHorizontal: 18, paddingVertical: 10 },
});
