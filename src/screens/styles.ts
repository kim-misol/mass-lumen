import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { type Palette, useTheme } from '../theme';

const styles = (t: Palette) => StyleSheet.create({
  body: { padding: 18, gap: 12 },
  title: { color: t.ink, fontSize: 21, fontWeight: '700' },
  head: { color: t.ink, fontSize: 16, fontWeight: '700' },
  text: { color: t.ink, fontSize: 16 },
  note: { color: t.soft, fontSize: 13 },
  box: { minHeight: 52, justifyContent: 'center', gap: 8, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: t.line },
  picked: { borderColor: t.accent, borderWidth: 2 },
  gap: { gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  start: { alignSelf: 'flex-start' },
  tap: { minHeight: 44, justifyContent: 'center' },
  input: { minHeight: 140, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: t.accent, color: t.ink, textAlignVertical: 'top' },
});

export function usePage() {
  const t = useTheme();
  return useMemo(() => styles(t), [t]);
}
