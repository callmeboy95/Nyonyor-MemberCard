import { useRouter } from 'expo-router';
import { useState } from 'react';

import AnimatedSplashScreen from '../components/AnimatedSplashScreen';
import { supabase } from '../lib/supabase';

// Layar pertama yang dibuka saat cold start (path "/"). Deep link (mis. reset password)
// diarahkan Expo Router langsung ke rute tujuannya dan tidak pernah melewati layar ini,
// jadi redirect di bawah tidak akan pernah membajak navigasi deep link.
export default function IndexScreen() {
  const router = useRouter();
  const [appReady, setAppReady] = useState(false);

  async function handleAnimationComplete() {
    setAppReady(true);

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      router.replace('/(auth)/login');
      return;
    }

    // Role hanya disimpan di tabel `profiles`, bukan di user_metadata.
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .single();

    if (profile?.role === 'admin') {
      router.replace('/(admin)/dashboard');
    } else if (profile?.role === 'kasir') {
      router.replace('/(kasir)/scan');
    } else {
      router.replace('/(tabs)');
    }
  }

  if (appReady) {
    return null;
  }

  return <AnimatedSplashScreen onAnimationComplete={handleAnimationComplete} />;
}
