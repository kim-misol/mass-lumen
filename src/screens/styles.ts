import { StyleSheet } from 'react-native';
import { color } from '../theme';

export const page = StyleSheet.create({
  body: { padding: 18, gap: 12 },
  title: { color: color.text, fontSize: 21, fontWeight: '700' },
  head: { color: color.text, fontSize: 16, fontWeight: '700' },
  text: { color: color.text, fontSize: 16 },
  note: { color: color.muted, fontSize: 13 },
  box: { minHeight: 52, justifyContent: 'center', gap: 8, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: color.line },
  picked: { borderColor: color.gold, borderWidth: 2 },
  gap: { gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  start: { alignSelf: 'flex-start' },
});
