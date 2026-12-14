import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { PRAYER_INPUT_HINT, PRAYER_PLACEHOLDER, PRAYER_PRIVACY, PRAYERS } from '../content/prayers';
import type { PrefsApi } from '../storage';
import { useTheme } from '../theme';
import { Chip } from '../ui';
import { usePage } from './styles';

export function PrayerScreen({ prefs, update }: PrefsApi) {
  const [open, setOpen] = useState<string>();
  const [draft, setDraft] = useState<string>();
  const page = usePage();
  const t = useTheme();
  const size = { fontSize: 16 * prefs.scale, lineHeight: 26 * prefs.scale };

  const toggle = (id: string) => { setOpen(open === id ? undefined : id); setDraft(undefined); };
  // 비워서 저장하면 기본 본문으로 돌아간다
  const save = (id: string) => {
    const { [id]: _old, ...rest } = prefs.myPrayers;
    const text = draft?.trim();
    update({ myPrayers: text ? { ...rest, [id]: text } : rest });
    setDraft(undefined);
  };

  return (
    <ScrollView contentContainerStyle={page.body} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Text style={page.title}>기도문</Text>
      {PRAYERS.map((p) => {
        const text = prefs.myPrayers[p.id] ?? p.text;
        return (
          <View key={p.id} style={page.box}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === p.id }}
              onPress={() => toggle(p.id)} style={page.tap}>
              <Text style={[page.head, size]}>{p.name}</Text>
            </Pressable>
            {open === p.id && (
              <View style={page.gap}>
                <Text style={[page.note, size]}>{p.when}</Text>
                {draft === undefined ? (
                  <>
                    <Text style={[text ? page.text : page.note, size]}>{text ?? PRAYER_PLACEHOLDER}</Text>
                    <View style={page.row}>
                      <Chip label={text ? '고치기' : '직접 넣기'} onPress={() => setDraft(text ?? '')} />
                    </View>
                  </>
                ) : (
                  <>
                    <TextInput value={draft} onChangeText={setDraft} multiline autoFocus accessibilityLabel={`${p.name} 본문`}
                      placeholder={PRAYER_INPUT_HINT} placeholderTextColor={t.soft} style={[page.input, size]} />
                    <Text style={page.note}>{PRAYER_PRIVACY}</Text>
                    <View style={page.row}>
                      <Chip label="저장" on onPress={() => save(p.id)} />
                      <Chip label="취소" onPress={() => setDraft(undefined)} />
                    </View>
                  </>
                )}
              </View>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}
