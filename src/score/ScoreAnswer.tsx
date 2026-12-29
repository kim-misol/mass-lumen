import { type ReactNode, useEffect, useState } from 'react';
import { AppState, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Chip } from '../ui';
import type { Score } from './scores';
import ScoreView from './ScoreView';

// 미사 응답 자리의 글/악보 전환. 순서를 옮기거나 탭을 바꾸면 통째로 사라져 재생도 멈춘다.
export function ScoreAnswer({ score, heading, children }: { score: Score; heading: ReactNode; children: ReactNode }) {
  const t = useTheme();
  const [asScore, setAsScore] = useState(true);
  const [verse, setVerse] = useState(0);
  const [big, setBig] = useState(false);
  const [height, setHeight] = useState(420);
  const [active, setActive] = useState(true);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    return () => sub.remove();
  }, []);

  const view = {
    abc: score.abc, bpm: score.bpm, verse, active,
    colors: { panel: t.panel, ink: t.ink, soft: t.soft, accent: t.accent, line: t.line, button: t.button, buttonText: t.buttonText },
    onVerse: async (v: number) => setVerse(v),
  };

  return (
    <View style={s.box}>
      <View style={s.between}>
        {heading}
        <View style={s.tabs}>
          <Chip label="글" on={!asScore} onPress={() => setAsScore(false)} />
          <Chip label="악보" on={asScore} onPress={() => setAsScore(true)} />
        </View>
      </View>
      {!asScore ? children : (
        <View style={[s.card, { borderColor: t.line }]}>
          {/* 크게 보는 동안에는 아래 악보를 내려 재생이 겹치지 않게 한다 */}
          <View style={{ height }}>
            {!big && (
              <ScoreView {...view} onEnlarge={async () => setBig(true)} onHeight={async (h) => setHeight(h)}
                dom={{ scrollEnabled: false, style: { backgroundColor: 'transparent' } }} />
            )}
          </View>
        </View>
      )}
      <Modal visible={big} animationType="slide" onRequestClose={() => setBig(false)}>
        <SafeAreaProvider>
          {/* 상태 표시줄 글자가 흰색이라 위쪽은 앱 머리 영역 색으로 둔다 */}
          <SafeAreaView edges={['top']} style={[s.fill, { backgroundColor: t.bg }]}>
            <SafeAreaView edges={['bottom']} style={[s.sheet, { backgroundColor: t.panel }]}>
              <View style={[s.between, s.head]}>
                <Text style={[s.title, { color: t.ink }]}>{score.number} {score.title}</Text>
                <Pressable accessibilityRole="button" onPress={() => setBig(false)} style={[s.close, { borderColor: t.line }]}>
                  <Text style={{ color: t.soft }}>닫기</Text>
                </Pressable>
              </View>
              {big && <ScoreView {...view} full dom={{ style: { flex: 1, backgroundColor: 'transparent' } }} />}
            </SafeAreaView>
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  box: { gap: 6 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  tabs: { flexDirection: 'row', gap: 4 },
  card: { borderWidth: 1, borderRadius: 14, padding: 6 },
  sheet: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  head: { paddingHorizontal: 12, paddingVertical: 6 },
  title: { flexShrink: 1, fontSize: 18, fontWeight: '700' },
  close: { minHeight: 44, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
});
