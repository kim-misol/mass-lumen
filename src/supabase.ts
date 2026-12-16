// 주소와 anon 키는 .env(Git 제외)에 둔다. anon 키는 공개돼도 되는 키이고, 접근은 RLS가 막는다.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

// 설정이 없으면 undefined. 화면에서 안내한다.
export const supabase = url && key
  ? createClient(url, key, { auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })
  : undefined;
