import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { UNITS, UNIT_NOTE } from '../content/catechism';
import type { PrefsApi } from '../storage';
import { Chip } from '../ui';
import { usePage } from './styles';

export function CatechismScreen({ prefs, update }: PrefsApi) {
  const [openId, setOpenId] = useState<string>();
  const page = usePage();
  const [picked, setPicked] = useState<number>();
  const unit = UNITS.find((u) => u.id === openId);
  const size = { fontSize: 16 * prefs.scale, lineHeight: 26 * prefs.scale };

  const open = (id?: string) => { setOpenId(id); setPicked(undefined); };
  const pick = (i: number) => {
    setPicked(i);
    if (unit && i === unit.answer && !prefs.passed.includes(unit.id)) update({ passed: [...prefs.passed, unit.id] });
  };

  if (!unit) {
    return (
      <ScrollView contentContainerStyle={page.body}>
        <Text style={page.title}>세례 교리 · {prefs.passed.length} / {UNITS.length}</Text>
        <Text style={page.note}>{UNIT_NOTE}</Text>
        {UNITS.map((u) => (
          <Pressable key={u.id} accessibilityRole="button" onPress={() => open(u.id)} style={page.box}>
            <Text style={[page.head, size]}>{u.title}{prefs.passed.includes(u.id) ? '  ✓ 완료' : ''}</Text>
          </Pressable>
        ))}
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={page.body}>
      <View style={page.start}><Chip label="← 단원 목록" onPress={() => open()} /></View>
      <Text style={page.title}>{unit.title}</Text>
      {unit.body.map((t) => <Text key={t} style={[page.text, size]}>{t}</Text>)}
      <Text style={[page.head, size]}>{unit.question}</Text>
      {unit.choices.map((c, i) => (
        <Pressable key={c} accessibilityRole="button" onPress={() => pick(i)} style={[page.box, picked === i && page.picked]}>
          <Text style={[page.text, size]}>{c}</Text>
        </Pressable>
      ))}
      {picked !== undefined && (
        <Text accessibilityLiveRegion="polite" style={[page.head, size]}>
          {picked === unit.answer ? '맞았어요!' : '다시 생각해 보세요.'}
        </Text>
      )}
      <Text style={page.note}>{UNIT_NOTE}</Text>
    </ScrollView>
  );
}
