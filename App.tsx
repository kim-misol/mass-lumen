import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CatechismScreen } from './src/screens/CatechismScreen';
import { CopyScreen } from './src/screens/CopyScreen';
import { MassScreen } from './src/screens/MassScreen';
import { PrayerScreen } from './src/screens/PrayerScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { useCopyStore } from './src/copyStore';
import { liturgicalDayOf } from './src/season';
import { usePrefs } from './src/storage';
import { paletteOf, ThemeContext } from './src/theme';

const TABS = [
  ['미사', MassScreen], ['기도문', PrayerScreen], ['필사', CopyScreen], ['교리', CatechismScreen], ['설정', SettingsScreen],
] as const;

export default function App() {
  const [tab, setTab] = useState(0);
  const { prefs, update, ready } = usePrefs();
  const copy = useCopyStore();
  const Screen = TABS[tab]![1];
  const { color } = liturgicalDayOf(new Date());
  const t = useMemo(() => paletteOf(color, prefs.dark), [color, prefs.dark]);

  return (
    <SafeAreaProvider>
      <ThemeContext.Provider value={t}>
        <SafeAreaView edges={['top', 'left', 'right']} style={[s.root, { backgroundColor: t.bg }]}>
          <StatusBar style="light" />
          <View style={s.app}>
            {/* 미사 탭은 머리 영역과 본문을 스스로 그린다 */}
            <View style={[s.fill, tab !== 0 && [s.panel, { backgroundColor: t.panel }]]}>
              {ready && <Screen prefs={prefs} update={update} copy={copy} />}
            </View>
            <SafeAreaView edges={['bottom']} style={{ backgroundColor: t.panel }}>
              <View style={[s.tabs, { borderColor: t.line }]} accessibilityRole="tablist">
                {TABS.map(([label], i) => (
                  <Pressable key={label} accessibilityRole="tab" accessibilityState={{ selected: i === tab }} onPress={() => setTab(i)} style={s.tab}>
                    <Text style={[s.tabText, { color: i === tab ? t.accent : t.soft }, i === tab && s.tabOn]}>{label}</Text>
                  </Pressable>
                ))}
              </View>
            </SafeAreaView>
          </View>
        </SafeAreaView>
      </ThemeContext.Provider>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  app: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' },
  fill: { flex: 1 },
  panel: { marginTop: 8, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  tabs: { flexDirection: 'row', borderTopWidth: 1 },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  tabText: { fontSize: 14 },
  tabOn: { fontWeight: '700' },
});
