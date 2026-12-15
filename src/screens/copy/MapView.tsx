import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { BOOKS, type Book, bookOf, TESTAMENTS } from '../../content/bible';
import { COPY } from '../../content/copy';
import { chapterKey, type CopyStore, type Index } from '../../copyStore';
import { useTheme } from '../../theme';
import { Chip } from '../../ui';
import { usePage } from '../styles';
import { statusText } from '../SyncSection';
import { Button, Cell, type CellState, Legend } from './parts';

const stateOf = (book: Book, index: Index): CellState => {
  const metas = Array.from({ length: book.chapters }, (_, i) => index[chapterKey(book.id, i + 1)]);
  if (metas.every((m) => m?.done)) return 'done';
  return metas.some(Boolean) ? 'now' : 'none';
};

export function MapView({ store, index, testament, onTestament, onBook, onChapter, onLog }: {
  store: CopyStore; index: Index; testament: number; onTestament: (i: number) => void; onBook: (id: string) => void;
  onChapter: (id: string, chapter: number) => void; onLog: () => void;
}) {
  const page = usePage();
  const t = useTheme();
  // 방금 동기화로 받은 글도 바로 반영되게 매번 계산한다
  const states = new Map(BOOKS.map((b) => [b.id, stateOf(b, index)]));
  const last = Object.entries(index).sort((a, b) => b[1].at - a[1].at)[0]?.[0].split('/');
  const lastBook = last && bookOf(last[0]!);

  return (
    <View style={s.fill}>
      <ScrollView contentContainerStyle={page.body}>
        <View style={s.head}>
          <Text style={page.title}>{COPY.title}</Text>
          <Chip label={COPY.logTitle} onPress={onLog} />
        </View>
        <Text style={page.note}>{COPY.booksDone([...states.values()].filter((v) => v === 'done').length, BOOKS.length)}</Text>
        {store.config && <Text style={page.note}>{statusText(store)}</Text>}
        <View style={page.row}>
          {TESTAMENTS.map((item, i) => (
            <Chip key={item.label} label={`${item.label} ${item.groups.reduce((n, g) => n + g.books.length, 0)}권`}
              on={testament === i} onPress={() => onTestament(i)} />
          ))}
        </View>
        <Legend />
        {TESTAMENTS[testament]!.groups.map((g) => (
          <View key={g.label}>
            <Text style={[s.label, { color: t.soft }]}>{g.label}</Text>
            <View style={s.grid}>
              {g.books.map((b) => (
                <Cell key={b.id} label={b.id} name={b.name} columns={7} height={44} state={states.get(b.id)!} onPress={() => onBook(b.id)} />
              ))}
            </View>
          </View>
        ))}
        {!lastBook && <Text style={page.note}>{COPY.start}</Text>}
      </ScrollView>
      {lastBook && (
        <View style={s.foot}>
          <Button main label={`이어 쓰기 · ${lastBook.name} ${last![1]}${lastBook.unit}`} onPress={() => onChapter(lastBook.id, Number(last![1]))} />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -2 },
  foot: { paddingHorizontal: 18, paddingVertical: 10 },
});
