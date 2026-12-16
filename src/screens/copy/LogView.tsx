import { useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { bookOf } from '../../content/bible';
import { COPY } from '../../content/copy';
import { type CopyStore, type Index, today } from '../../copyStore';
import { useTheme } from '../../theme';
import { usePage } from '../styles';
import { Back, Button } from './parts';

// 1,2,3,8 → "1–3, 8"
function ranges(numbers: number[]) {
  const out: [number, number][] = [];
  [...numbers].sort((a, b) => a - b).forEach((n) => {
    const last = out[out.length - 1];
    if (last && n === last[1] + 1) last[1] = n;
    else out.push([n, n]);
  });
  return out.map(([a, b]) => (a === b ? String(a) : `${a}–${b}`)).join(', ');
}

const WEEKDAYS = '일월화수목금토';

export function LogView({ store, index, onBack, onChapter }:
  { store: CopyStore; index: Index; onBack: () => void; onChapter: (id: string, chapter: number) => void }) {
  const page = usePage();
  const t = useTheme();
  const [shown, setShown] = useState(14);
  const [restore, setRestore] = useState<string>();
  const [message, setMessage] = useState<string>();

  const days: Record<string, { id: string; chapter: number; verses: number[] }[]> = {};
  Object.entries(index).forEach(([key, meta]) => {
    const [id, chapter] = key.split('/') as [string, string];
    Object.entries(meta.days).forEach(([d, verses]) => (days[d] ??= []).push({ id, chapter: Number(chapter), verses }));
  });
  // 1970-01-01은 번역본을 가져온 글이라 날짜 기록에서 뺀다
  const dates = Object.keys(days).filter((d) => d >= '2000').sort().reverse();

  const now = new Date();
  const month = today(now).slice(0, 7);
  const first = new Date(now.getFullYear(), now.getMonth(), 1).getDay();
  const length = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const cells = [...Array(first).fill(0), ...Array.from({ length }, (_, i) => i + 1)] as number[];

  const exportAll = async () => {
    setMessage(COPY.loading);
    try {
      const text = await store.exportAll();
      if (Platform.OS === 'web') {
        const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = `mass-lumen-필사-${today()}.json`;
        link.click();
        URL.revokeObjectURL(url);
      } else {
        await Share.share({ message: text });
      }
      setMessage(undefined);
    } catch {
      setMessage(COPY.exportFailed);
    }
  };
  const importAll = async () => {
    try {
      const count = await store.importAll(restore ?? '');
      if (count === undefined) return setMessage(COPY.restoreBad);
      setMessage(COPY.restored(count));
      setRestore(undefined);
    } catch {
      setMessage(COPY.saveFailed);
    }
  };

  return (
    <ScrollView contentContainerStyle={page.body} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Back label={COPY.title} onPress={onBack} />
      <Text style={page.title}>{COPY.logTitle}</Text>
      <Text style={page.note}>{COPY.days(dates.filter((d) => d.startsWith(month)).length)}</Text>
      <View style={s.calendar}>
        {cells.map((day, i) => {
          const wrote = !!days[`${month}-${String(day).padStart(2, '0')}`];
          return (
            <View key={i} style={s.slot}>
              {day > 0 && (
                <View style={[s.day, { backgroundColor: wrote ? t.button : t.tint }]}>
                  <Text maxFontSizeMultiplier={1.2} style={{ fontSize: 12, color: wrote ? t.buttonText : t.soft, fontWeight: wrote ? '700' : '400' }}>{day}</Text>
                </View>
              )}
            </View>
          );
        })}
      </View>
      {!dates.length && <Text style={page.note}>{COPY.emptyLog}</Text>}
      {dates.slice(0, shown).map((d) => {
        const [y, m, day] = d.split('-').map(Number) as [number, number, number];
        return (
          <View key={d} style={page.gap}>
            <Text style={[s.date, { color: t.soft }]}>{m}월 {day}일 ({WEEKDAYS[new Date(y, m - 1, day).getDay()]}){y !== now.getFullYear() ? ` · ${y}` : ''}</Text>
            {days[d]!.map((e) => (
              <Pressable key={`${e.id}/${e.chapter}`} accessibilityRole="button" onPress={() => onChapter(e.id, e.chapter)}
                style={[s.entry, { borderColor: t.line }]}>
                <Text style={[page.head, s.ref]}>{bookOf(e.id).name} {e.chapter}{bookOf(e.id).unit}</Text>
                <Text style={page.note}>{ranges(e.verses)}절 ›</Text>
              </Pressable>
            ))}
          </View>
        );
      })}
      {dates.length > shown && <Button label="더 보기" onPress={() => setShown(shown + 14)} />}

      <Text style={page.note}>{COPY.privacy}</Text>
      <Button label="내 필사 내보내기 (백업)" main onPress={exportAll} />
      {restore === undefined ? (
        <Button label="내보낸 필사 불러오기" onPress={() => { setRestore(''); setMessage(undefined); }} />
      ) : (
        <View style={page.gap}>
          <Text style={page.note}>{COPY.restoreHint}</Text>
          <TextInput value={restore} onChangeText={setRestore} multiline accessibilityLabel="내보낸 필사" style={[page.input, s.paste]} />
          <Button label="불러오기" main onPress={importAll} />
          <Button label="취소" onPress={() => setRestore(undefined)} />
        </View>
      )}
      {message && <Text style={page.text}>{message}</Text>}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  calendar: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -3 },
  slot: { width: `${100 / 7}%`, padding: 3 },
  day: { height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  date: { fontSize: 12, fontWeight: '700' },
  entry: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, borderWidth: 1 },
  ref: { flex: 1 },
  paste: { maxHeight: 200 },
});
