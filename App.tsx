import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CatechismScreen } from './src/screens/CatechismScreen';
import { MassScreen } from './src/screens/MassScreen';
import { PrayerScreen } from './src/screens/PrayerScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { usePrefs } from './src/storage';
import { color } from './src/theme';

const TABS = [
  ['미사', MassScreen], ['기도문', PrayerScreen], ['교리', CatechismScreen], ['설정', SettingsScreen],
] as const;

export default function App() {
  const [tab, setTab] = useState(0);
  const { prefs, update, ready } = usePrefs();
  const Screen = TABS[tab]![1];

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.root}>
        <StatusBar style="light" />
        <View style={s.app}>
          <View style={s.fill}>{ready && <Screen prefs={prefs} update={update} />}</View>
          <View style={s.tabs} accessibilityRole="tablist">
            {TABS.map(([label], i) => (
              <Pressable key={label} accessibilityRole="tab" accessibilityState={{ selected: i === tab }} onPress={() => setTab(i)} style={s.tab}>
                <Text style={[s.tabText, i === tab && s.tabOn]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  app: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center' },
  fill: { flex: 1 },
  tabs: { flexDirection: 'row', borderTopWidth: 1, borderColor: color.line },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  tabText: { color: color.muted, fontSize: 14 },
  tabOn: { color: color.gold, fontWeight: '700' },
});
