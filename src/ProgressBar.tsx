import { StyleSheet, Text, View } from 'react-native';
import { MINUTES, type Step } from './content/mass';
import { useTheme } from './theme';

const sum = (steps: Step[]) => steps.reduce((total, x) => total + MINUTES[x.id]!, 0);

// 긴 순서일수록 칸이 길어서 미사가 얼마나 남았는지 한눈에 보인다
export function ProgressBar({ steps, index }: { steps: Step[]; index: number }) {
  const t = useTheme();
  const gone = Math.round(sum(steps.slice(0, index)));
  const left = Math.round(sum(steps)) - gone;
  const sections = [...new Set(steps.map((x) => x.section))];
  return (
    <View style={s.box} accessible accessibilityLabel={`미사 진행: 약 ${gone}분 지남, 약 ${left}분 남음`}>
      <View style={s.bar}>
        {steps.map((step, i) => (
          <View key={step.id} style={[s.seg, {
            flexGrow: MINUTES[step.id], height: i === index ? 10 : 5,
            backgroundColor: i < index ? t.done : i === index ? t.now : t.rest,
          }]} />
        ))}
      </View>
      <View style={s.labels}>
        {sections.map((name) => (
          <Text key={name} numberOfLines={1} maxFontSizeMultiplier={1.2} style={[s.section, {
            flexGrow: sum(steps.filter((x) => x.section === name)), color: t.fg,
          }, steps[index]?.section === name ? s.current : s.other]}>{name.split(' ')[0]}</Text>
        ))}
      </View>
      <View style={s.times}>
        <Text style={[s.time, { color: t.sub }]}>약 {gone}분 지남</Text>
        <Text style={[s.time, { color: t.sub }]}>약 {left}분 남음</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  box: { gap: 5 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 12 },
  seg: { flexBasis: 0, minWidth: 2, borderRadius: 3 },
  labels: { flexDirection: 'row', gap: 4 },
  section: { flexBasis: 0, minWidth: 32, fontSize: 11 },
  current: { fontWeight: '700' },
  other: { opacity: 0.65 },
  times: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { fontSize: 12 },
});
