import { ScrollView, Text, View } from 'react-native';
import type { PrefsApi } from '../storage';
import { Chip } from '../ui';
import { page } from './styles';

const SIZES = [['보통', 1], ['크게', 1.2], ['매우 크게', 1.4]] as const;

export function SettingsScreen({ prefs, update }: PrefsApi) {
  return (
    <ScrollView contentContainerStyle={page.body}>
      <Text style={page.title}>설정</Text>
      <Text style={page.head}>글자 크기</Text>
      <View style={page.row}>
        {SIZES.map(([label, scale]) => (
          <Chip key={label} label={label} on={prefs.scale === scale} onPress={() => update({ scale })} />
        ))}
      </View>
      <Text style={[page.text, { fontSize: 16 * prefs.scale }]}>미리보기 글자예요.</Text>
      <Text style={page.note}>전례 문구는 샘플이에요. 자세는 본당마다 조금 다를 수 있어요.</Text>
    </ScrollView>
  );
}
