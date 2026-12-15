import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COPY } from '../../content/copy';
import { useTheme } from '../../theme';

export type CellState = 'done' | 'now' | 'none';

// 책·장 격자 한 칸
export function Cell({ label, state, columns, height, onPress, name }:
  { label: string; state: CellState; columns: number; height: number; onPress: () => void; name: string }) {
  const t = useTheme();
  const box = state === 'done' ? { backgroundColor: t.button, borderColor: t.button }
    : state === 'now' ? { backgroundColor: t.tint, borderColor: t.accent, borderWidth: 2 } : { borderColor: t.line };
  const color = state === 'done' ? t.buttonText : state === 'now' ? t.accent : t.soft;
  return (
    <View style={[s.slot, { width: `${100 / columns}%` }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${name} ${COPY.legend[state]}`} onPress={onPress}
        style={[s.cell, { height }, box]}>
        <Text maxFontSizeMultiplier={1.2} style={{ color, fontSize: 13, fontWeight: state === 'none' ? '400' : '700' }}>{label}</Text>
      </Pressable>
    </View>
  );
}

export function Legend() {
  const t = useTheme();
  const dots = {
    done: { backgroundColor: t.button, borderColor: t.button },
    now: { backgroundColor: t.tint, borderColor: t.accent, borderWidth: 2 },
    none: { borderColor: t.soft },
  };
  return (
    <View style={s.legend}>
      {(['done', 'now', 'none'] as const).map((key) => (
        <View key={key} style={s.item}>
          <View style={[s.dot, dots[key]]} />
          <Text style={{ color: t.soft, fontSize: 12 }}>{COPY.legend[key]}</Text>
        </View>
      ))}
    </View>
  );
}

export function Button({ label, main, flex, onPress, disabled }:
  { label: string; main?: boolean; flex?: number; onPress: () => void; disabled?: boolean }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={[s.button, { borderColor: main ? t.button : t.line, opacity: disabled ? 0.4 : 1 }, main && { backgroundColor: t.button }, !!flex && { flex }]}>
      <Text style={{ color: main ? t.buttonText : t.ink, fontSize: 14, fontWeight: main ? '700' : '400' }}>{label}</Text>
    </Pressable>
  );
}

export function Back({ label, onPress }: { label: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={s.back}>
      <Text style={{ color: t.accent, fontSize: 14 }}>‹ {label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  slot: { padding: 2 },
  cell: { borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  legend: { flexDirection: 'row', gap: 14 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 12, height: 12, borderRadius: 4, borderWidth: 1 },
  button: { minHeight: 48, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  back: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingRight: 12 },
});
