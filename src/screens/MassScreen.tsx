import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BEFORE_MASS } from '../content/guide';
import { READINGS_URL, STEPS } from '../content/mass';
import { EucharisticForms } from '../EucharisticForms';
import { PoseFigure } from '../PoseFigure';
import { seasonOf, solemnityOf } from '../season';
import type { PrefsApi } from '../storage';
import { color } from '../theme';
import { Chip } from '../ui';

export function MassScreen({ prefs, update }: PrefsApi) {
  const [practice, setPractice] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const season = seasonOf(new Date());
  const solemnity = solemnityOf(new Date());
  const full = prefs.sunday || !!solemnity;
  const steps = STEPS.filter((x) => (full || !x.sundayOnly) && !(season && !solemnity && x.id === 'gloria'));
  // 평일에 없는 순서를 보고 있었다면 그 다음 순서를 보여준다
  const from = STEPS.findIndex((x) => x.id === prefs.stepId);
  const currentId = STEPS.slice(Math.max(0, from)).find((x) => steps.includes(x))?.id ?? steps[0]!.id;
  const index = steps.findIndex((x) => x.id === currentId);
  const big = (n: number) => ({ fontSize: n * prefs.scale, lineHeight: n * prefs.scale * 1.55 });

  const go = (i: number) => {
    setRevealed(false);
    update({ stepId: steps[(i + steps.length) % steps.length]!.id });
  };
  useEffect(() => setRevealed(false), [practice]);

  return (
    <View style={s.fill}>
      <View style={s.header}>
        <View style={s.row}>
          <Text style={s.title}>미사 루멘</Text>
          <View style={s.seg}>
            <Chip label="미사 전" on={preparing} onPress={() => setPreparing(!preparing)} />
            <Chip label={practice ? '연습 모드 켜짐' : '연습 모드'} on={practice} onPress={() => setPractice(!practice)} />
          </View>
        </View>
        <View style={s.row}>
          <View style={s.seg}>
            <Chip label="주일" on={prefs.sunday} onPress={() => update({ sunday: true })} />
            <Chip label="평일" on={!prefs.sunday} onPress={() => update({ sunday: false, stepId: currentId })} />
          </View>
          <Text style={s.count}>{index + 1} / {steps.length}</Text>
        </View>
        {solemnity
          ? <Text style={s.count}>오늘은 {solemnity}이에요. 주일처럼 진행해요.</Text>
          : season && <Text style={s.count}>{season} 시기예요. 대영광송은 빠져요.</Text>}
      </View>

      {preparing ? (
        <ScrollView key="before" contentContainerStyle={s.list}>
          {BEFORE_MASS.map((tip) => (
            <View key={tip.title} style={s.tip}>
              <Text style={[s.tipTitle, big(16)]}>{tip.title}</Text>
              <Text style={[s.itemPose, big(14)]}>{tip.body}</Text>
            </View>
          ))}
          <Text style={s.itemPose}>본당마다 조금 다를 수 있어요.</Text>
        </ScrollView>
      ) : (
      <ScrollView key="steps" ref={scroll} contentContainerStyle={s.list}>
        {steps.map((step, i) => (
          // 현재 순서는 key를 바꿔 다시 마운트해야 웹에서도 onLayout이 불린다
          <View key={i === index ? `${step.id}:on` : step.id} style={s.group}
            onLayout={i === index ? (e) => scroll.current?.scrollTo({ y: Math.max(0, e.nativeEvent.layout.y - 44), animated: false }) : undefined}>
            {step.section !== steps[i - 1]?.section && <Text style={s.section}>{step.section}</Text>}
            {i !== index ? (
              <Pressable accessibilityRole="button" onPress={() => go(i)} style={s.item}>
                <Text style={[s.itemText, big(16)]}>{step.name}</Text>
                <Text style={s.itemPose}>{step.pose}</Text>
              </Pressable>
            ) : (
              <View style={s.card}>
                <View style={s.row}>
                  <Text style={[s.name, big(21)]}>{step.name}</Text>
                  <Text style={s.pose}>{step.pose}</Text>
                </View>
                <View style={s.poseRow}>
                  <PoseFigure pose={step.pose} />
                  <Text style={[s.soft, s.lead, big(15)]}>{step.who}: {step.lead}</Text>
                </View>
                {practice && !revealed ? (
                  <Pressable accessibilityRole="button" onPress={() => setRevealed(true)} style={s.reveal}>
                    <Text style={s.revealText}>내 응답을 떠올린 뒤 눌러 확인</Text>
                  </Pressable>
                ) : (
                  <View style={s.mineBox}>
                    <Text style={s.label}>내가 할 것</Text>
                    <Text style={[s.mine, big(23)]}>{step.mine}</Text>
                  </View>
                )}
                <Text style={[s.soft, big(14)]}>{step.why}</Text>
                {step.id === 'euch' && <EucharisticForms scale={prefs.scale} />}
                {step.link && (
                  <Pressable accessibilityRole="link" onPress={() => Linking.openURL(READINGS_URL)} style={s.link}>
                    <Text style={s.linkText}>오늘의 말씀 열기 (공식 매일미사)</Text>
                  </Pressable>
                )}
              </View>
            )}
          </View>
        ))}
      </ScrollView>
      )}

      {preparing ? (
        <View style={s.footer}>
          <Pressable accessibilityRole="button" onPress={() => setPreparing(false)} style={s.next}>
            <Text style={s.nextText}>미사 따라가기</Text>
          </Pressable>
        </View>
      ) : (
      <View style={s.footer}>
        <Pressable accessibilityRole="button" disabled={index === 0} onPress={() => go(index - 1)} style={[s.prev, index === 0 && s.disabled]}>
          <Text style={s.prevText}>이전</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => go(index + 1)} style={s.next}>
          <Text style={s.nextText}>{index === steps.length - 1 ? '처음으로' : '다음 순서'}</Text>
        </Pressable>
      </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  header: { padding: 16, gap: 10, borderBottomWidth: 1, borderColor: color.line },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  seg: { flexDirection: 'row', gap: 6 },
  title: { color: color.text, fontSize: 19, fontWeight: '700' },
  count: { color: color.muted },
  list: { padding: 16, gap: 8 },
  group: { gap: 8 },
  tip: { gap: 4, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: color.line },
  tipTitle: { color: color.text, fontWeight: '700' },
  section: { color: color.gold, fontSize: 13, fontWeight: '700', marginTop: 8 },
  item: { minHeight: 52, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1, borderColor: color.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  itemText: { color: color.muted, flexShrink: 1 },
  itemPose: { color: color.muted, fontSize: 13 },
  card: { backgroundColor: color.card, borderRadius: 18, padding: 18, gap: 12 },
  name: { color: color.ink, fontWeight: '700', flexShrink: 1 },
  pose: { backgroundColor: color.ink, color: color.card, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, overflow: 'hidden', fontWeight: '700' },
  soft: { color: color.inkSoft },
  poseRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  lead: { flex: 1 },
  mineBox: { backgroundColor: color.response, borderRadius: 12, padding: 12 },
  label: { color: color.inkGold, fontSize: 12 },
  mine: { color: color.ink, fontWeight: '700' },
  reveal: { minHeight: 64, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed', borderColor: color.inkGold, alignItems: 'center', justifyContent: 'center' },
  revealText: { color: color.inkGold, fontSize: 16 },
  link: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: color.inkGold, alignItems: 'center', justifyContent: 'center' },
  linkText: { color: color.inkGold, fontWeight: '700' },
  footer: { flexDirection: 'row', gap: 10, padding: 16 },
  prev: { flex: 1, minHeight: 58, borderRadius: 14, borderWidth: 1, borderColor: color.gold, alignItems: 'center', justifyContent: 'center' },
  prevText: { color: color.gold, fontSize: 18 },
  disabled: { opacity: 0.35 },
  next: { flex: 2, minHeight: 58, borderRadius: 14, backgroundColor: color.gold, alignItems: 'center', justifyContent: 'center' },
  nextText: { color: color.bg, fontSize: 18, fontWeight: '700' },
});
