import { useEffect, useState } from 'react';
import { BackHandler, ScrollView, Text } from 'react-native';
import { bookOf } from '../content/bible';
import { COPY } from '../content/copy';
import { Chip } from '../ui';
import type { CopyStore } from '../copyStore';
import type { PrefsApi } from '../storage';
import { BookView } from './copy/BookView';
import { LogView } from './copy/LogView';
import { MapView } from './copy/MapView';
import { ReadView } from './copy/ReadView';
import { usePage } from './styles';

type Route = { name: 'map' } | { name: 'log' } | { name: 'book'; book: string } | { name: 'read'; book: string; chapter: number };

export function CopyScreen({ prefs, update, copy: store }: PrefsApi & { copy: CopyStore }) {
  const page = usePage();
  const [route, setRoute] = useState<Route>({ name: 'map' });
  const [testament, setTestament] = useState(0);
  const map = () => setRoute({ name: 'map' });
  const read = (book: string, chapter: number) => setRoute({ name: 'read', book, chapter });

  // 탭을 열 때 다른 기기에서 바뀐 것을 받는다
  const { refresh } = store;
  useEffect(() => { refresh(); }, [refresh]);

  // Android 뒤로 버튼
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (route.name === 'map') return false;
      setRoute(route.name === 'read' ? { name: 'book', book: route.book } : { name: 'map' });
      return true;
    });
    return () => sub.remove();
  }, [route]);

  if (!store.index) {
    const message = { setup: COPY.setup, 'signed-out': COPY.signedOut, loading: COPY.loading, ready: COPY.loading, error: COPY.loadFailed }[store.status];
    return (
      <ScrollView contentContainerStyle={page.body}>
        <Text style={page.title}>{COPY.title}</Text>
        <Text style={page.text}>{message}</Text>
        {store.status === 'error' && <Chip label="다시 시도" on onPress={refresh} />}
      </ScrollView>
    );
  }
  if (route.name === 'log') return <LogView store={store} index={store.index} onBack={map} onChapter={read} />;
  if (route.name === 'book') {
    return <BookView book={bookOf(route.book)} index={store.index} onBack={map} onChapter={(n) => read(route.book, n)} />;
  }
  if (route.name === 'read') {
    return (
      <ReadView key={`${route.book}/${route.chapter}`} book={bookOf(route.book)} chapter={route.chapter} store={store}
        prefs={prefs} update={update} onBack={() => setRoute({ name: 'book', book: route.book })} onChapter={(n) => read(route.book, n)} />
    );
  }
  return (
    <MapView index={store.index} testament={testament} onTestament={setTestament}
      onBook={(book) => setRoute({ name: 'book', book })} onChapter={read} onLog={() => setRoute({ name: 'log' })} />
  );
}
