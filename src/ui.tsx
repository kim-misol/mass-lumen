import { Pressable, StyleSheet, Text } from 'react-native';
import { color } from './theme';

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress} style={[s.chip, on && s.on]}>
      <Text style={[s.text, on && s.textOn]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: color.gold, justifyContent: 'center' },
  on: { backgroundColor: color.gold },
  text: { color: color.gold, fontSize: 14 },
  textOn: { color: color.bg, fontWeight: '700' },
});
