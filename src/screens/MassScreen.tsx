import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BEFORE_MASS } from '../content/guide';
import { READINGS_URL, STEPS } from '../content/mass';
import { EucharisticForms } from '../EucharisticForms';
import { minutesLabel, OrderSheet } from '../OrderSheet';
import { PoseFigure } from '../PoseFigure';
import { ProgressBar } from '../ProgressBar';
import { ScoreAnswer } from '../score/ScoreAnswer';
import { scoreFor } from '../score/scores';
import { liturgicalDayOf, seasonOf, solemnityOf } from '../season';
import type { PrefsApi } from '../storage';
import { type Palette, useTheme } from '../theme';
import { Chip, ThemeSwitch } from '../ui';

export function MassScreen({ prefs, update }: PrefsApi) {
  const t = useTheme();
  const s = useMemo(() => styles(t), [t]);
  const [practice, setPractice] = useState(false);
  const [revealed, setRevealed] = useState<number[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [ordering, setOrdering] = useState(false);

  const today = new Date();
  const season = seasonOf(today);
  const solemnity = solemnityOf(today);
  const full = prefs.sunday || !!solemnity;
  const steps = STEPS.filter((x) => (full || !x.sundayOnly) && !(season && !solemnity && x.id === 'gloria'));
  // 평일에 없는 순서를 보고 있었다면 그 다음 순서를 보여준다
  const from = STEPS.findIndex((x) => x.id === prefs.stepId);
  const currentId = STEPS.slice(Math.max(0, from)).find((x) => steps.includes(x))?.id ?? steps[0]!.id;
  const index = steps.findIndex((x) => x.id === currentId);
  const step = steps[index]!;
  const next = steps[index + 1];
  const big = (n: number) => ({ fontSize: n * prefs.scale, lineHeight: n * prefs.scale * 1.55 });

  const go = (i: number) => {
    setRevealed([]);
    setOrdering(false);
    update({ stepId: steps[(i + steps.length) % steps.length]!.id });
  };
  useEffect(() => setRevealed([]), [practice, currentId]);

  return (
    <View style={s.fill}>
      <View style={s.header}>
        <View style={s.between}>
          <View style={s.day}>
            <Text style={s.title}>{liturgicalDayOf(today).title}</Text>
            <Text style={s.sub}>전례색 · {t.label}</Text>
          </View>
          <ThemeSwitch dark={prefs.dark} onChange={(dark) => update({ dark })} />
        </View>
        {!preparing && <ProgressBar steps={steps} index={index} />}
      </View>

      <View style={s.panel}>
        <View style={s.chips}>
          <Chip label="주일" on={prefs.sunday} onPress={() => update({ sunday: true })} />
          <Chip label="평일" on={!prefs.sunday} onPress={() => update({ sunday: false, stepId: currentId })} />
          <View style={s.fill} />
          <Chip label="미사 전" on={preparing} onPress={() => { setPreparing(!preparing); setOrdering(false); }} />
          <Chip label="연습" on={practice} onPress={() => setPractice(!practice)} />
        </View>

        {preparing ? (
          <ScrollView key="before" style={s.fill} contentContainerStyle={s.body}>
            {BEFORE_MASS.map((tip) => (
              <View key={tip.title} style={s.tip}>
                <Text style={[s.ink, s.bold, big(16)]}>{tip.title}</Text>
                <Text style={[s.soft, big(14)]}>{tip.body}</Text>
              </View>
            ))}
            <Text style={s.soft}>본당마다 조금 다를 수 있어요.</Text>
          </ScrollView>
        ) : (
          // key를 순서마다 바꿔 새 순서는 항상 맨 위에서 시작한다
          <ScrollView key={currentId} style={s.fill} contentContainerStyle={s.body}>
            <View style={s.head}>
              <PoseFigure pose={step.pose} color={t.accent} size={34} />
              <Text style={[s.ink, s.bold, s.name, big(22)]}>{step.name}</Text>
              <Text style={s.pose}>{step.pose}</Text>
            </View>
            {!!step.lead && <Text style={[s.soft, big(15)]}>{step.who} · {step.lead}</Text>}
            {step.lines.map((line, i) => {
              const hidden = practice && !revealed.includes(i);
              const score = hidden ? undefined : scoreFor(step.id, i);
              const heading = <Text style={[s.accent, s.label]}>내가 할 것</Text>;
              const mine = <Text style={[s.ink, big(18)]}>{line.mine}</Text>;
              return (
                <View key={i} style={s.mineBox}>
                  {line.say && <Text style={[s.soft, big(14)]}><Text style={s.bold}>{line.who}</Text> · {line.say}</Text>}
                  {score ? <ScoreAnswer score={score} heading={heading}>{mine}</ScoreAnswer> : (
                    <>
                      {heading}
                      {hidden ? (
                        <Pressable accessibilityRole="button" onPress={() => setRevealed([...revealed, i])} style={s.reveal}>
                          <Text style={s.accent}>내 응답을 떠올린 뒤 눌러 확인</Text>
                        </Pressable>
                      ) : mine}
                    </>
                  )}
                  {line.note && <Text style={[s.soft, big(13)]}>{line.note}</Text>}
                </View>
              );
            })}
            {step.id === 'euch' && <EucharisticForms scale={prefs.scale} />}
            {step.link && (
              <Pressable accessibilityRole="link" onPress={() => Linking.openURL(READINGS_URL)} style={s.link}>
                <Text style={[s.accent, s.bold]}>오늘의 말씀 열기 (공식 매일미사)</Text>
              </Pressable>
            )}
            <Text style={[s.soft, big(14)]}>{step.why}</Text>
            {solemnity
              ? <Text style={s.soft}>오늘은 {solemnity}이에요. 주일처럼 진행해요.</Text>
              : season && <Text style={s.soft}>{season} 시기에는 대영광송이 빠져요.</Text>}
          </ScrollView>
        )}

        {!preparing && (
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: ordering }} onPress={() => setOrdering(!ordering)} style={s.toggle}>
            <Text style={[s.ink, s.bold]}>{ordering ? '순서 닫기 ▾' : '전체 순서 ▴'}</Text>
            {next && (
              <View style={s.next}>
                <Text style={s.soft}>다음</Text>
                <PoseFigure pose={next.pose} color={t.soft} size={22} />
                <Text numberOfLines={1} style={[s.ink, s.shrink]}>{next.name}</Text>
                <Text style={s.soft}>{minutesLabel(next.id)}</Text>
              </View>
            )}
          </Pressable>
        )}
        {ordering && !preparing && <OrderSheet steps={steps} index={index} onPick={go} />}

        {preparing ? (
          <View style={s.footer}>
            <Pressable accessibilityRole="button" onPress={() => setPreparing(false)} style={s.forward}>
              <Text style={s.forwardText}>미사 따라가기</Text>
            </Pressable>
          </View>
        ) : !ordering && (
          <View style={s.footer}>
            <Pressable accessibilityRole="button" disabled={index === 0} onPress={() => go(index - 1)} style={[s.prev, index === 0 && s.disabled]}>
              <Text style={[s.soft, s.prevText]}>이전</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => go(index + 1)} style={s.forward}>
              <Text style={s.forwardText}>{next ? '다음 순서' : '처음으로'}</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = (t: Palette) => StyleSheet.create({
  fill: { flex: 1 },
  header: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 12, gap: 10 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  day: { flexShrink: 1 },
  title: { color: t.fg, fontSize: 18, fontWeight: '700' },
  sub: { color: t.sub, fontSize: 12 },
  panel: { flex: 1, backgroundColor: t.panel, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  chips: { flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingTop: 12 },
  body: { padding: 20, gap: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { flex: 1 },
  pose: { color: t.ink, borderWidth: 1, borderColor: t.line, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4, fontSize: 13 },
  ink: { color: t.ink },
  soft: { color: t.soft },
  accent: { color: t.accent },
  bold: { fontWeight: '700' },
  label: { fontSize: 12, fontWeight: '700' },
  mineBox: { gap: 4 },
  tip: { gap: 4, padding: 14, borderRadius: 14, backgroundColor: t.tint },
  reveal: { minHeight: 56, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: t.accent, alignItems: 'center', justifyContent: 'center' },
  link: { minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: t.accent, alignItems: 'center', justifyContent: 'center' },
  toggle: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 20, backgroundColor: t.tint },
  next: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  shrink: { flexShrink: 1 },
  footer: { flexDirection: 'row', gap: 10, paddingHorizontal: 18, paddingVertical: 10 },
  prev: { flex: 1, minHeight: 56, borderRadius: 28, borderWidth: 1, borderColor: t.line, alignItems: 'center', justifyContent: 'center' },
  prevText: { fontSize: 17 },
  disabled: { opacity: 0.35 },
  forward: { flex: 2, minHeight: 56, borderRadius: 28, backgroundColor: t.button, alignItems: 'center', justifyContent: 'center' },
  forwardText: { color: t.buttonText, fontSize: 18, fontWeight: '700' },
});
