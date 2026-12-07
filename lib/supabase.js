import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    // PKCE mengirim token lewat query string (?code=...), bukan fragment (#access_token=...).
    // Fragment sering hilang saat redirect lewat email client / browser di HP, sehingga
    // link reset password implicit flow gagal ("Link tidak lengkap"). PKCE jauh lebih andal
    // untuk deep link mobile.
    flowType: 'pkce',
  },
});
