import { Stack, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { supabase } from '../../lib/supabase';

export default function KasirLayout() {
  const router = useRouter();
  const channelRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    const setupRealtimeListener = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !isMounted) return;

      // ✅ BUG FIX: Dengerin perubahan profile kasir secara real-time
      // Jika admin akhiri shift atau banned akun → kasir langsung ditendang ke login
      channelRef.current = supabase
        .channel(`kasir-watch-${user.id}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'profiles',
            filter: `id=eq.${user.id}`,
          },
          async (payload) => {
            if (!isMounted) return;
            const updated = payload.new;

            // Shift diakhiri paksa oleh admin ATAU akun di-banned → tendang keluar
            if (updated.sedang_shift === false || updated.status_aktif === false) {
              await supabase.auth.signOut();
              router.replace('/(auth)/login');
            }
          }
        )
        .subscribe();
    };

    setupRealtimeListener();

    return () => {
      isMounted = false;
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [router]);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#FFF8F1' },
        animation: 'fade',
      }}
    />
  );
}