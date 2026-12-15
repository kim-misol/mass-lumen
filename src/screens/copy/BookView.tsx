import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Book } from '../../content/bible';
import { COPY } from '../../content/copy';
import { chapterKey, type Index } from '../../copyStore';
import { useTheme } from '../../theme';
import { usePage } from '../styles';
import { Back, Cell, Legend } from './parts';

export function BookView({ book, index, onBack, onChapter }:
  { book: Book; index: Index; onBack: () => void; onChapter: (chapter: number) => void }) {
  const page = usePage();
  const t = useTheme();
  const chapters = Array.from({ length: book.chapters }, (_, i) => {
    const meta = index[chapterKey(book.id, i + 1)];
    return { n: i + 1, state: meta?.done ? 'done' as const : meta ? 'now' as const : 'none' as const };
  });
  const done = chapters.filter((c) => c.state === 'done').length;

  return (
    <ScrollView contentContainerStyle={page.body}>
      <Back label={COPY.title} onPress={onBack} />
      <Text style={page.title}>{book.name}</Text>
      <Text style={page.note}>{COPY.chaptersDone(done, book.chapters, book.unit)}</Text>
      <View style={[s.bar, { backgroundColor: t.tint }]}>
        <View style={{ height: 8, width: `${(done / book.chapters) * 100}%`, backgroundColor: t.accent }} />
      </View>
      <View style={s.grid}>
        {chapters.map((c) => (
          <Cell key={c.n} label={String(c.n)} name={`${c.n}${book.unit}`} columns={6} height={48} state={c.state} onPress={() => onChapter(c.n)} />
        ))}
      </View>
      <Legend />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  bar: { height: 8, borderRadius: 999, overflow: 'hidden' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -2 },
});
