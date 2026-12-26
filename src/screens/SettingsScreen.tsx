import { ScrollView, Text, View } from 'react-native';
import type { CopyStore } from '../copyStore';
import type { PrefsApi } from '../storage';
import { Chip } from '../ui';
import { usePage } from './styles';
import { AccountSection } from './AccountSection';

const SIZES = [['작게', 0.85], ['보통', 1], ['크게', 1.2], ['매우 크게', 1.4]] as const;

export function SettingsScreen({ prefs, update, copy }: PrefsApi & { copy: CopyStore }) {
  const page = usePage();
  return (
    <ScrollView contentContainerStyle={page.body} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Text style={page.title}>설정</Text>
      <Text style={page.head}>바탕색</Text>
      <View style={page.row}>
        <Chip label="전례색" on={!prefs.dark} onPress={() => update({ dark: false })} />
        <Chip label="검정" on={prefs.dark} onPress={() => update({ dark: true })} />
      </View>
      <Text style={page.note}>전례색은 교회 시기에 따라 바뀌어요. 검정은 미사 중에 눈에 덜 띄어요.</Text>
      <Text style={page.head}>글자 크기</Text>
      <View style={page.row}>
        {SIZES.map(([label, scale]) => (
          <Chip key={label} label={label} on={prefs.scale === scale} onPress={() => update({ scale })} />
        ))}
      </View>
      <Text style={[page.text, { fontSize: 16 * prefs.scale }]}>미리보기 글자예요.</Text>
      <AccountSection copy={copy} />
      <Text style={page.note}>전례 문구는 공식 전례문과 대조하지 않았어요. 자세는 본당마다 조금 다를 수 있어요.</Text>
    </ScrollView>
  );
}
