import { useState, useContext, useEffect } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router"; 
import { LogOut, User, MapPin, ChevronRight, CalendarDays, Camera, Star, Lock } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from 'expo-image-picker';

import { supabase } from "../../lib/supabase";
import { formatPoin, toPoin } from "../../lib/format";
import { TIERS } from "../../lib/tiers";
import AppHeader from "../../components/AppHeader";
import LoyaltyBubbleBackground from "../../components/LoyaltyBubbleBackground";
import { NotifContext } from "../../components/NotifContext"; 

function hitungStatusTier(totalPoin) {
  const poinVal = parseInt(totalPoin, 10) || 0;
  let tierSekarang = 'Member Baru';
  for (let i = 0; i < TIERS.length; i++) {
    if (poinVal >= TIERS[i].target) tierSekarang = TIERS[i].label;
  }
  return { tierSekarang };
}

function getTierStyle(tier) {
  const t = tier.toLowerCase();
  if (t.includes('silver')) {
    return { colors: ['#F8FAFC', '#94A3B8'], borderColor: '#FFFFFF', text: '#334155', emoji: '🥈' };
  }
  if (t.includes('gold')) {
    return { colors: ['#FFD700', '#B8860B'], borderColor: '#FFF3A1', text: '#3D1A0E', emoji: '🥇' };
  }
  if (t.includes('platinum')) {
    return { colors: ['#475569', '#0F172A'], borderColor: '#94A3B8', text: '#F8FAFC', emoji: '💎' };
  }
  return { colors: ['#FFFFFF', '#E2E8F0'], borderColor: '#FFFFFF', text: '#475569', emoji: '🎖' };
}

export default function ProfilScreen() {
  const router = useRouter();
  const { profile, setProfile } = useContext(NotifContext) || { profile: null };
  const [signingOut, setSigningOut] = useState(false);
  const [avatarUri, setAvatarUri] = useState(null);

  useEffect(() => {
    if (profile?.avatar_url) setAvatarUri(profile.avatar_url);
  }, [profile?.avatar_url]);

  const handlePickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Ditolak', 'Butuh izin galeri.');
      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.3, base64: true,
      });
      if (!result.canceled && result.assets[0].base64) {
        const base64Img = `data:image/jpeg;base64,${result.assets[0].base64}`;
        setAvatarUri(base64Img); 
        
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase.from('profiles').update({ avatar_url: base64Img }).eq('id', user.id);
          if (setProfile) setProfile({ ...profile, avatar_url: base64Img });
        }
      }
    } catch (_error) {
      console.log("Image picker error");
    }
  };

  async function handleLogout() {
    setSigningOut(true);
    try { await supabase.auth.signOut(); router.replace("/(auth)/login"); } finally { setSigningOut(false); }
  }

  if (!profile) return <View style={styles.center}><ActivityIndicator size="large" color="#FF8080" /></View>;

  const nama = profile?.nama ?? "Sahabat";
  const noHp = profile?.no_hp ?? "-";
  const totalPoin = toPoin(profile?.total_poin);
  const { tierSekarang } = hitungStatusTier(totalPoin);
  const joinDate = profile?.created_at ? new Date(profile.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : "-";
  const tierStyle = getTierStyle(tierSekarang);

  return (
    <View style={styles.rootWrap}>
    <LoyaltyBubbleBackground bubbleCount={30} particleCount={20} sparkleCount={12} />
    <SafeAreaView style={styles.root} edges={['top']}>
      {/* FIX BRANDING HEADER */}
      <AppHeader title="Seblak NyoNyor Since 2020" isProfilePage={true} />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.pageTitle}>Profil</Text>

        <View style={styles.profileCardWrapper}>
          <View style={styles.profileCard}>
            <Pressable onPress={handlePickImage} style={({pressed}) => [styles.avatarWrap, pressed && { opacity: 0.8 }]}>
              {avatarUri ? <Image source={{ uri: avatarUri }} style={styles.avatarImage} /> : <View style={styles.avatarPlaceholder}><User size={40} color="#7A1F0E" /></View>}
              <View style={styles.editAvatarBadge}><Camera size={14} color="#FFF" /></View>
            </Pressable>
            
            <Text style={styles.name}>{nama}</Text>
            <Text style={styles.phone}>{noHp}</Text>
            
            <LinearGradient colors={tierStyle.colors} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={[styles.dynamicBadge, { borderColor: tierStyle.borderColor }]}>
              <View style={styles.glossyTop} />
              <Text style={styles.dynamicBadgeEmoji}>{tierStyle.emoji}</Text>
              <Text style={[styles.dynamicBadgeText, { color: tierStyle.text }]}>
                {tierSekarang.toLowerCase() === 'member baru' ? 'Member Baru' : `${tierSekarang} Member`}
              </Text>
            </LinearGradient>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <View style={styles.statIcon}><Star size={20} color="#FFD700" /></View>
            <Text style={styles.statLabel}>Total Poin</Text>
            <Text style={styles.statValue}>{formatPoin(totalPoin)} pts</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <View style={styles.statIcon}><CalendarDays size={20} color="#FF8080" /></View>
            <Text style={styles.statLabel}>Member Since</Text>
            <Text style={styles.statValue}>{joinDate}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>AKUN SAYA</Text>
        <View style={styles.menuContainer}>
          <Pressable style={({pressed}) => [styles.menuItem, pressed && styles.menuItemPressed]} onPress={() => router.push('/(tabs)/edit-profil')}>
            <View style={styles.menuIconLight}><User size={20} color="#FF8080" /></View>
            <Text style={styles.menuText}>Edit Profil</Text>
            <ChevronRight size={20} color="rgba(255,200,180,0.5)" />
          </Pressable>
          <View style={styles.menuDivider} />
          <Pressable style={({pressed}) => [styles.menuItem, pressed && styles.menuItemPressed]} onPress={() => router.push('/(auth)/lupa-password')}>
            <View style={styles.menuIconLight}><Lock size={20} color="#FF8080" /></View>
            <Text style={styles.menuText}>Ubah Password</Text>
            <ChevronRight size={20} color="rgba(255,200,180,0.5)" />
          </Pressable>
          <View style={styles.menuDivider} />
          <Pressable style={({pressed}) => [styles.menuItem, pressed && styles.menuItemPressed]} onPress={() => router.push('/(tabs)/alamat')}>
            <View style={styles.menuIconLight}><MapPin size={20} color="#FF8080" /></View>
            <Text style={styles.menuText}>Alamat Tersimpan</Text>
            <ChevronRight size={20} color="rgba(255,200,180,0.5)" />
          </Pressable>
        </View>

        <Pressable style={({pressed}) => [styles.logoutButton, pressed && {opacity: 0.85}]} onPress={handleLogout} disabled={signingOut}>
          {signingOut ? <ActivityIndicator color="#FFF" /> : <><LogOut size={20} color="#FFF" strokeWidth={2.5} /><Text style={styles.logoutText}>Keluar</Text></>}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  rootWrap: { flex: 1, backgroundColor: "#1A0000" },
  root: { flex: 1, backgroundColor: "transparent" },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#1A0000" },
  // FIX: Padding bawah ditambahin jadi 150 biar tombol keluar gak kelelep tab bar
  scroll: { paddingBottom: 150, paddingHorizontal: 24, paddingTop: 10 },
  
  pageTitle: { fontSize: 22, fontWeight: '900', color: '#FFFFFF', marginBottom: 16, textShadowColor: 'rgba(255,80,80,0.4)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6 },
  profileCardWrapper: { borderRadius: 24, marginBottom: 20, borderWidth: 1, borderColor: 'rgba(255,80,80,0.2)', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 15, elevation: 6, backgroundColor: 'rgba(60,0,0,0.7)' },
  profileCard: { alignItems: 'center', padding: 30, borderRadius: 24 },
  avatarWrap: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center', shadowColor: '#7A1F0E', shadowOpacity: 0.2, shadowRadius: 15, elevation: 5, marginBottom: 16 },
  avatarPlaceholder: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#F9EFE6', justifyContent: 'center', alignItems: 'center' },
  avatarImage: { width: 90, height: 90, borderRadius: 45 },
  editAvatarBadge: { position: 'absolute', bottom: 0, right: -4, backgroundColor: '#E56041', width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FFF' },
  name: { fontSize: 24, fontWeight: '900', color: '#FFFFFF', marginBottom: 4, textShadowColor: 'rgba(0,0,0,0.4)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },
  phone: { fontSize: 14, color: 'rgba(255,200,180,0.8)', marginBottom: 16 },
  dynamicBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999, gap: 6, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, elevation: 5, overflow: 'hidden', position: 'relative', borderWidth: 1.5 },
  glossyTop: { position: 'absolute', top: 0, left: 0, right: 0, height: '50%', backgroundColor: 'rgba(255, 255, 255, 0.4)', borderBottomLeftRadius: 100, borderBottomRightRadius: 100, zIndex: 0 },
  dynamicBadgeEmoji: { fontSize: 16, zIndex: 1 },
  dynamicBadgeText: { fontSize: 13, fontWeight: '900', zIndex: 1 },
  statsRow: { flexDirection: 'row', backgroundColor: 'rgba(60,0,0,0.7)', borderRadius: 20, paddingVertical: 20, borderWidth: 1, borderColor: 'rgba(255,80,80,0.2)', marginBottom: 28 },
  statBox: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, backgroundColor: 'rgba(255,80,80,0.2)' },
  statIcon: { marginBottom: 8, backgroundColor: 'rgba(255,80,80,0.12)', padding: 8, borderRadius: 12 },
  statLabel: { fontSize: 12, color: 'rgba(255,200,180,0.7)', marginBottom: 4 },
  statValue: { fontSize: 18, fontWeight: '800', color: '#FFFFFF' },
  sectionTitle: { fontSize: 13, fontWeight: '900', color: 'rgba(255,200,180,0.8)', marginBottom: 12, letterSpacing: 0.5 },
  menuContainer: { backgroundColor: 'rgba(60,0,0,0.7)', borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,80,80,0.2)', overflow: 'hidden', marginBottom: 30 },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, paddingVertical: 20 },
  menuItemPressed: { backgroundColor: 'rgba(255,80,80,0.1)' },
  menuIconLight: { backgroundColor: 'rgba(255,80,80,0.12)', padding: 10, borderRadius: 12, marginRight: 16 },
  menuText: { flex: 1, fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  menuDivider: { height: 1, backgroundColor: 'rgba(255,80,80,0.15)', marginLeft: 60 },
  logoutButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#B23A1F', borderRadius: 16, paddingVertical: 18, gap: 10, shadowColor: '#B23A1F', shadowOpacity: 0.4, shadowRadius: 12, elevation: 6 },
  logoutText: { color: '#FFF', fontSize: 16, fontWeight: '900', letterSpacing: 0.5 },
});