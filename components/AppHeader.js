import { Pressable, StyleSheet, Text, View, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { Menu, Bell, User } from 'lucide-react-native';
import { useContext, useState, useEffect } from 'react';
import { NotifContext } from './NotifContext';
import { supabase } from '../lib/supabase';

export default function AppHeader({ title = 'Seblak NyoNyor Since 2020', isProfilePage = false }) {
  const router = useRouter();
  
  const { notifications, profile } = useContext(NotifContext) || { notifications: [] };
  const unreadCount = notifications?.length ?? 0;
  
  const [avatarUri, setAvatarUri] = useState(profile?.avatar_url || null);

  useEffect(() => {
    if (profile?.avatar_url) {
      setAvatarUri(profile.avatar_url);
    } else {
      const fetchAvatar = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data } = await supabase.from('profiles').select('avatar_url').eq('id', user.id).single();
          if (data?.avatar_url) setAvatarUri(data.avatar_url);
        }
      };
      fetchAvatar();
    }
  }, [profile?.avatar_url]);

  return (
    <View style={styles.header}>
      {/* Kiri: Hamburger Menu - Dipatok ukurannya biar gak ditabrak judul */}
      <View style={styles.leftContainer}>
        <Pressable
          style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
          onPress={() => router.push('/modal')} 
          hitSlop={8}
        >
          <Menu size={24} color="#FFFFFF" strokeWidth={2.2} />
        </Pressable>
      </View>

      {/* Tengah: Judul - Dikasih flex: 1 biar ngisi sisa ruang di tengah aja */}
      <View style={styles.titleContainer}>
        <Text 
          style={styles.title} 
          numberOfLines={1} 
          adjustsFontSizeToFit={true}
        >
          {title}
        </Text>
      </View>

      {/* Kanan: Lonceng / Profil - Dipatok ukurannya */}
      <View style={styles.rightContainer}>
        {isProfilePage ? (
          <Pressable
            style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
            onPress={() => router.push('/(tabs)')} 
            hitSlop={8}
          >
            <View style={styles.bellWrap}>
              <Bell size={22} color="#FFFFFF" strokeWidth={2.2} />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              )}
            </View>
          </Pressable>
        ) : (
          <Pressable
            style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
            onPress={() => router.push('/(tabs)/profil')}
            hitSlop={8}
          >
            <View style={styles.avatarCircle}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={styles.avatarImage} resizeMode="cover" />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <User size={20} color="#7A1F0E" />
                </View>
              )}
            </View>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, backgroundColor: 'transparent' },
  // FIX TATA LETAK: Kiri 45px, Kanan 45px, Tengah ambil sisanya (flex: 1)
  leftContainer: { width: 45, alignItems: 'flex-start' },
  rightContainer: { width: 45, alignItems: 'flex-end' },
  titleContainer: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  iconBtnPressed: { backgroundColor: 'rgba(255,255,255,0.1)' },
  
  // Font dikecilin dikit jadi 16, text-align center
  title: { fontSize: 16, fontWeight: '900', color: '#FFFFFF', letterSpacing: 0.3, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.4)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },
  
  avatarCircle: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)', overflow: 'hidden', position: 'relative', alignItems: 'center', justifyContent: 'center' },
  avatarImage: { width: '100%', height: '100%' },
  avatarPlaceholder: { width: '100%', height: '100%', backgroundColor: '#F9EFE6', alignItems: 'center', justifyContent: 'center' },
  bellWrap: { position: 'relative', width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -4, right: -4, backgroundColor: '#FF3B30', borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3, borderWidth: 1.5, borderColor: '#1A0000', zIndex: 10 },
  badgeText: { fontSize: 9, fontWeight: '900', color: '#FFF' },
});