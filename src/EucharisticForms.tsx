import { useState } from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { EUCHARISTIC_PRAYERS } from './content/mass';
import { color } from './theme';

// 사제가 어느 양식을 고르는지는 미사 때 정해지므로 저장하지 않는다
export function EucharisticForms({ scale }: { scale: number }) {
  const [picked, setPicked] = useState<number>();
  const note = picked === undefined ? '사제가 고른 양식을 누르면 설명이 나와요.' : EUCHARISTIC_PRAYERS[picked]!.note;
  return (
    <View style={s.box}>
      <View style={s.row}>
        {EUCHARISTIC_PRAYERS.map((p, i) => (
          <Pressable key={p.label} accessibilityRole="button" accessibilityState={{ selected: picked === i }}
            onPress={() => setPicked(i)} style={[s.chip, picked === i && s.on]}>
            <Text style={[s.label, picked === i && s.labelOn]}>{p.label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={[s.note, { fontSize: 14 * scale, lineHeight: 22 * scale }]}>{note}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  box: { gap: 8 },
  row: { flexDirection: 'row', gap: 6 },
  chip: { flex: 1, minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: color.inkGold, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: color.ink, borderColor: color.ink },
  label: { color: color.inkGold, fontWeight: '700' },
  labelOn: { color: color.card },
  note: { color: color.inkSoft },
});
