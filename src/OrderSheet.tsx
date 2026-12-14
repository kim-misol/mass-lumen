import { type ComponentRef, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MINUTES, type Step } from './content/mass';
import { PoseFigure } from './PoseFigure';
import { useTheme } from './theme';

export const minutesLabel = (id: string) => (MINUTES[id]! < 1 ? '1분 안' : `약 ${Math.round(MINUTES[id]!)}분`);

// 전체 순서. 열리면 지금 순서가 보이는 곳으로 스크롤한다.
export function OrderSheet({ steps, index, onPick }: { steps: Step[]; index: number; onPick: (i: number) => void }) {
  const t = useTheme();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  return (
    <ScrollView ref={scroll} style={[s.sheet, { backgroundColor: t.tint }]} contentContainerStyle={s.list}>
      {steps.map((step, i) => (
        <View key={step.id}
          onLayout={i === index ? (e) => scroll.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 96), animated: false }) : undefined}>
          {step.section !== steps[i - 1]?.section && <Text style={[s.section, { color: t.accent }]}>{step.section}</Text>}
          <Pressable accessibilityRole="button" accessibilityState={{ selected: i === index }} onPress={() => onPick(i)}
            style={[s.row, i === index && { backgroundColor: t.panel }]}>
            <PoseFigure pose={step.pose} color={i === index ? t.accent : t.soft} size={24} />
            <Text style={[s.name, { color: t.ink }, i === index && s.on]}>{step.name}</Text>
            <Text style={[s.meta, { color: t.soft }]}>{minutesLabel(step.id)}</Text>
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  sheet: { flex: 2 },
  list: { paddingHorizontal: 14, paddingBottom: 10 },
  section: { fontSize: 12, fontWeight: '700', marginTop: 10, marginBottom: 2, marginLeft: 8 },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, borderRadius: 12 },
  name: { flex: 1, fontSize: 16 },
  on: { fontWeight: '700' },
  meta: { fontSize: 12 },
});
