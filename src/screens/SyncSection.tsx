import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { SYNC } from '../content/copy';
import type { CopyStore } from '../copyStore';
import { SyncError } from '../copySync';
import { useTheme } from '../theme';
import { Chip } from '../ui';
import { usePage } from './styles';

export function SyncSection({ copy }: { copy: CopyStore }) {
  const page = usePage();
  const t = useTheme();
  const [repo, setRepo] = useState('');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const connect = async () => {
    const name = repo.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git|\/)$/, '');
    if (!/^[\w.-]+\/[\w.-]+$/.test(name) || !token.trim()) return setError(SYNC.incomplete);
    setBusy(true);
    setError(undefined);
    try {
      await copy.connect({ repo: name, token: token.trim() });
      setToken('');
    } catch (e) {
      setError(e instanceof SyncError ? SYNC.problem[e.problem] : SYNC.problem.data);
    } finally {
      setBusy(false);
    }
  };

  const input = [page.input, { minHeight: 44 }];
  return (
    <View style={page.gap}>
      <Text style={page.head}>{SYNC.title}</Text>
      {copy.config ? (
        <>
          <Text style={page.text}>{copy.config.repo}</Text>
          <Text style={page.note}>{statusText(copy)}</Text>
          <View style={page.row}>
            <Chip label="지금 맞추기" on onPress={copy.sync} />
            <Chip label="연결 끊기" onPress={() => { copy.disconnect().catch(() => setError(SYNC.problem.data)); }} />
          </View>
        </>
      ) : (
        <>
          <Text style={page.note}>{SYNC.guide}</Text>
          <TextInput value={repo} onChangeText={setRepo} autoCapitalize="none" autoCorrect={false} accessibilityLabel={SYNC.repo}
            placeholder={SYNC.repo} placeholderTextColor={t.soft} style={input} />
          <TextInput value={token} onChangeText={setToken} autoCapitalize="none" autoCorrect={false} secureTextEntry accessibilityLabel={SYNC.token}
            placeholder={SYNC.token} placeholderTextColor={t.soft} style={input} />
          <View style={page.row}>
            <Chip label={busy ? '확인 중…' : '연결'} on onPress={() => { if (!busy) connect(); }} />
          </View>
        </>
      )}
      {error && <Text style={[page.text, { color: t.accent }]}>{error}</Text>}
      <Text style={page.note}>{SYNC.privacy}</Text>
    </View>
  );
}

export function statusText({ status }: CopyStore) {
  return status.state === 'error' ? SYNC.problem[status.problem] : SYNC.status[status.state];
}
