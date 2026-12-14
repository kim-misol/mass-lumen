import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from './theme';

// 본문(panel) 위에서 쓰는 선택 버튼
export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress}
      style={[s.chip, { borderColor: on ? t.button : t.line }, on && { backgroundColor: t.button }]}>
      <Text style={[s.text, { color: on ? t.buttonText : t.soft }, on && s.bold]}>{label}</Text>
    </Pressable>
  );
}

// 머리 영역의 바탕색 전환
export function ThemeSwitch({ dark, onChange }: { dark: boolean; onChange: (dark: boolean) => void }) {
  const t = useTheme();
  return (
    <View style={[s.switch, { borderColor: t.sub }]}>
      {([['전례색', false], ['검정', true]] as const).map(([label, value]) => (
        <Pressable key={label} accessibilityRole="button" accessibilityLabel={`바탕색 ${label}`}
          accessibilityState={{ selected: dark === value }} onPress={() => onChange(value)}
          style={[s.option, dark === value && { backgroundColor: dark ? t.button : t.panel }]}>
          <Text maxFontSizeMultiplier={1.2} style={[s.text, { color: dark === value ? (dark ? t.buttonText : t.ink) : t.sub }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  chip: { minHeight: 44, paddingHorizontal: 13, borderRadius: 999, borderWidth: 1, justifyContent: 'center' },
  text: { fontSize: 13 },
  bold: { fontWeight: '700' },
  switch: { flexDirection: 'row', borderWidth: 1, borderRadius: 999, padding: 2, gap: 2 },
  option: { minHeight: 44, paddingHorizontal: 14, borderRadius: 999, justifyContent: 'center' },
});
