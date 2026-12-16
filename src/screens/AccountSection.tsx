import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { ACCOUNT } from '../content/copy';
import type { CopyStore } from '../copyStore';
import { useTheme } from '../theme';
import { Chip } from '../ui';
import { usePage } from './styles';

export function AccountSection({ copy }: { copy: CopyStore }) {
  const page = usePage();
  const t = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const signIn = async () => {
    if (!email.trim() || !password) return setError(ACCOUNT.incomplete);
    setBusy(true);
    setError(undefined);
    try {
      await copy.signIn(email.trim(), password);
      setPassword('');
    } catch {
      setError(ACCOUNT.failed);
    } finally {
      setBusy(false);
    }
  };

  const input = [page.input, { minHeight: 44 }];
  return (
    <View style={page.gap}>
      <Text style={page.head}>{ACCOUNT.title}</Text>
      {copy.status === 'setup' ? (
        <Text style={page.note}>{ACCOUNT.setup}</Text>
      ) : copy.email ? (
        <>
          <Text style={page.text}>{copy.email}</Text>
          <View style={page.row}>
            <Chip label="로그아웃" onPress={() => { copy.signOut().catch(() => setError(ACCOUNT.failed)); }} />
          </View>
        </>
      ) : (
        <>
          <Text style={page.note}>{ACCOUNT.guide}</Text>
          <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address"
            autoComplete="email" accessibilityLabel={ACCOUNT.email} placeholder={ACCOUNT.email} placeholderTextColor={t.soft} style={input} />
          <TextInput value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password"
            accessibilityLabel={ACCOUNT.password} placeholder={ACCOUNT.password} placeholderTextColor={t.soft} style={input} onSubmitEditing={signIn} />
          <View style={page.row}>
            <Chip label={busy ? '확인 중…' : '로그인'} on onPress={() => { if (!busy) signIn(); }} />
          </View>
        </>
      )}
      {error && <Text style={[page.text, { color: t.accent }]}>{error}</Text>}
    </View>
  );
}
