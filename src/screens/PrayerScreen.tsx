import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { PRAYERS, PRAYER_PLACEHOLDER } from '../content/prayers';
import type { PrefsApi } from '../storage';
import { usePage } from './styles';

export function PrayerScreen({ prefs }: PrefsApi) {
  const [open, setOpen] = useState<string>();
  const page = usePage();
  const size = { fontSize: 16 * prefs.scale, lineHeight: 26 * prefs.scale };
  return (
    <ScrollView contentContainerStyle={page.body}>
      <Text style={page.title}>기도문</Text>
      {PRAYERS.map((p) => (
        <Pressable key={p.id} accessibilityRole="button" accessibilityState={{ expanded: open === p.id }}
          onPress={() => setOpen(open === p.id ? undefined : p.id)} style={page.box}>
          <Text style={[page.head, size]}>{p.name}</Text>
          {open === p.id && (
            <View style={page.gap}>
              <Text style={[page.text, size]}>{p.when}</Text>
              <Text style={[page.note, size]}>{PRAYER_PLACEHOLDER}</Text>
            </View>
          )}
        </Pressable>
      ))}
    </ScrollView>
  );
}
