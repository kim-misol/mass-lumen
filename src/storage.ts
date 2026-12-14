import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

export type Prefs = { stepId: string; sunday: boolean; scale: number; passed: string[]; dark: boolean; myPrayers: Record<string, string> };

const KEY = 'mass-lumen/prefs';
const initial: Prefs = { stepId: 'enter', sunday: true, scale: 1, passed: [], dark: false, myPrayers: {} };

export function usePrefs() {
  const [prefs, setPrefs] = useState<Prefs>(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setPrefs({ ...initial, ...JSON.parse(raw) }))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const update = useCallback((patch: Partial<Prefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  return { prefs, update, ready };
}

export type PrefsApi = Pick<ReturnType<typeof usePrefs>, 'prefs' | 'update'>;
