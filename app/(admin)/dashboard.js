import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Easing, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View, Modal, TextInput, Dimensions, Image } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, X, Users, UserPlus, LogOut, Phone, CalendarDays, Star, MapPin, Store } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../lib/supabase';
import { formatPoin } from '../../lib/format';

const { width, height } = Dimensions.get('window');
const logo = require('../../assets/images/logo.png');
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function formatTanggalSingkat(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}

const getInitials = (name) => {
  if (!name) return 'U';
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].charAt(0).toUpperCase();
  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
};

const FloatingOrb = ({ color, size, startX, startY, duration, delay = 0 }) => {
  const animX = useRef(new Animated.Value(0)).current;
  const animY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(animX, { toValue: 120, duration: duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(animY, { toValue: -80, duration: duration * 1.2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(animX, { toValue: 0, duration: duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(animY, { toValue: 0, duration: duration * 1.2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      ])
    ).start();
  }, [animX, animY, duration, delay]);

  return (
    <Animated.View style={{ position: 'absolute', left: startX, top: startY, width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: 0.45, transform: [{ translateX: animX }, { translateY: animY }] }} />
  );
};

const AnimatedCustomerCard = ({ item, index, onPress }) => {
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(slideAnim, { toValue: 1, duration: 350, delay: index * 60, easing: Easing.out(Easing.back(1.5)), useNativeDriver: true }).start();
  }, [slideAnim, index]);

  const opacity = slideAnim;
  const translateY = slideAnim.interpolate({ inputRange: [0, 1], outputRange: [25, 0] });
  const scale = slideAnim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] });

  const getUtamaAddress = (alamatData) => {
    if (!alamatData) return 'Belum ada alamat tersimpan';
    if (typeof alamatData === 'string') return alamatData;
    if (Array.isArray(alamatData) && alamatData.length > 0) {
      const utama = alamatData.find(a => a.is_utama);
      return utama ? utama.detail : alamatData[0].detail;
    }
    return 'Belum ada alamat tersimpan';
  };

  const addressText = getUtamaAddress(item.alamat);
  const fotoProfil = item.avatar_url || item.foto_profil;

  return (
    <Pressable onPress={onPress} activeOpacity={0.82} style={{ marginBottom: 2 }}>
    <Animated.View style={[styles.premiumCustomerCard, { opacity, transform: [{ translateY }, { scale }] }]}>
      <View style={styles.custCardHeader}>
        <View style={styles.custAvatarWrapper}>
          {fotoProfil ? (
            <Image source={{ uri: fotoProfil }} style={styles.custAvatarImage} />
          ) : (
            <LinearGradient colors={['#FF8C70', '#E56041']} style={styles.custAvatar}>
              <Text style={styles.custAvatarText}>{getInitials(item.nama)}</Text>
            </LinearGradient>
          )}
        </View>
        <View style={styles.custInfoBox}>
          <Text style={styles.custName} numberOfLines={1}>{item.nama ?? 'Tanpa nama'}</Text>
          <View style={styles.custPhoneRow}>
            <Phone size={12} color="#A8795F" style={{ marginRight: 4 }} />
            <Text style={styles.custPhone}>{item.no_hp ?? 'Tidak ada nomor'}</Text>
          </View>
          <View style={styles.custAddressRow}>
            <MapPin size={12} color="#A8795F" style={{ marginRight: 4, marginTop: 2 }} />
            <Text style={styles.custAddress} numberOfLines={2}>{addressText}</Text>
          </View>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <LinearGradient colors={['#E56041', '#B23A1F']} style={styles.custPoinBadge}>
            <Star size={12} color="#FFF" style={{ marginRight: 4 }} fill="#FFF" />
            <Text style={styles.custPoinText}>{formatPoin(item.poin)}</Text>
          </LinearGradient>
        </View>
      </View>
      <View style={styles.custCardFooter}>
        <View style={styles.footerItem}>
          <CalendarDays size={14} color="#8A5A45" style={{ marginRight: 6 }} />
          <Text style={styles.footerText}>Join: {formatTanggalSingkat(item.created_at)}</Text>
        </View>
        <View style={styles.footerDivider} />
        <View style={styles.footerItem}>
          <Text style={styles.footerTextBold}>Total: {formatPoin(item.total_poin)} Poin</Text>
        </View>
      </View>
    </Animated.View>
    </Pressable>
  );
};

function AnimatedPressable({ style, onPress, disabled, children, ...rest }) {
  const anim = useRef(new Animated.Value(0)).current;
  const handlePressIn = () => Animated.spring(anim, { toValue: 1, useNativeDriver: true, speed: 60, bounciness: 4 }).start();
  const handlePressOut = () => Animated.spring(anim, { toValue: 0, useNativeDriver: true, speed: 60, bounciness: 4 }).start();
  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] });

  return (
    <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut} disabled={disabled} {...rest}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

export default function AdminDashboardScreen() {
  const router = useRouter();
  
  const [loggingOut, setLoggingOut] = useState(false);
  const [customerCount, setCustomerCount] = useState(0);
  const [customers, setCustomers] = useState([]);
  const [ramadhanActive, setRamadhanActive] = useState(false);
  
  // --- STATUS TOKO ---
  const [tokoBuka, setTokoBuka] = useState(false);
  const [pesanToko, setPesanToko] = useState('');
  
  const [loadingCount, setLoadingCount] = useState(true);
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [loadingPengaturan, setLoadingPengaturan] = useState(true);
  const [togglingRamadhan, setTogglingRamadhan] = useState(false);
  const [savingToko, setSavingToko] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const isFirstLoad = useRef(true);

  const headerAnim = useRef(new Animated.Value(0)).current;
  const summaryAnim = useRef(new Animated.Value(0)).current;
  const addCardAnim = useRef(new Animated.Value(0)).current;
  const ramadhanCardAnim = useRef(new Animated.Value(0)).current;
  const tokoCardAnim = useRef(new Animated.Value(0)).current; // Animasi untuk card toko
  const logoutAnim = useRef(new Animated.Value(0)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;
  const logoScaleAnim = useRef(new Animated.Value(0)).current;
  const logoFloatAnim = useRef(new Animated.Value(0)).current;
  const modalUIAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anims = [headerAnim, summaryAnim, tokoCardAnim, addCardAnim, ramadhanCardAnim, logoutAnim];
    Animated.stagger(100, anims.map((anim) =>
      Animated.timing(anim, { toValue: 1, duration: 400, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    )).start();

    Animated.loop(
      Animated.timing(shimmerAnim, { toValue: 1, duration: 4500, easing: Easing.linear, useNativeDriver: true })
    ).start();

    Animated.spring(logoScaleAnim, { toValue: 1, friction: 5, tension: 50, useNativeDriver: true }).start(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(logoFloatAnim, { toValue: -8, duration: 1500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(logoFloatAnim, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.ease), useNativeDriver: true })
        ])
      ).start();
    });
  }, [headerAnim, summaryAnim, tokoCardAnim, addCardAnim, ramadhanCardAnim, logoutAnim, shimmerAnim, logoScaleAnim, logoFloatAnim]);

  useEffect(() => {
    if (modalVisible) {
      modalUIAnim.setValue(0);
      Animated.spring(modalUIAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }).start();
    }
  }, [modalVisible, modalUIAnim]);

  function entranceStyle(anim) {
    return { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] };
  }

  const [displayCount, setDisplayCount] = useState(0);
  const countFrameRef = useRef(null);
  const prevCountRef = useRef(0);

  useEffect(() => {
    const start = prevCountRef.current;
    const end = customerCount;
    const duration = 800;
    const startTime = Date.now();

    function tick() {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayCount(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        countFrameRef.current = requestAnimationFrame(tick);
      } else {
        prevCountRef.current = end;
      }
    }
    countFrameRef.current = requestAnimationFrame(tick);
    return () => countFrameRef.current && cancelAnimationFrame(countFrameRef.current);
  }, [customerCount]);

  const statusAnim = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    Animated.timing(statusAnim, { toValue: ramadhanActive ? 1 : 0, duration: 300, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
  }, [ramadhanActive, statusAnim]);

  const statusBoxBackground = statusAnim.interpolate({ inputRange: [0, 1], outputRange: ['rgba(255,255,255,0.5)', '#EAF6EC'] });
  const statusBoxBorder = statusAnim.interpolate({ inputRange: [0, 1], outputRange: ['#F2D7C2', '#BBE0C2'] });
  const statusTextColor = statusAnim.interpolate({ inputRange: [0, 1], outputRange: ['#A8795F', '#2E7D43'] });

  useEffect(() => {
    let active = true;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { if (active) router.replace('/(auth)/login'); return; }
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single();
      if (!active) return;
      if (profile?.role !== 'admin') router.replace(profile?.role === 'kasir' ? '/(kasir)/scan' : '/(tabs)');
    })();
    return () => { active = false; };
  }, [router]);

  const loadAllData = useCallback(async () => {
    if (isFirstLoad.current) {
      setLoadingCount(true);
      setLoadingCustomers(true);
      setLoadingPengaturan(true);
    }
    const resCount = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'customer');
    if (!resCount.error) setCustomerCount(resCount.count ?? 0);

    const resCust = await supabase
      .from('profiles')
      .select('id, nama, poin, total_poin, created_at, no_hp, avatar_url, alamat(detail, is_utama)')
      .eq('role', 'customer')
      .order('created_at', { ascending: false });
      
    if (!resCust.error) setCustomers(resCust.data ?? []);

    const resSet = await supabase.from('pengaturan').select('periode_ramadhan_aktif, is_toko_buka, pesan_toko').eq('id', 1).single();
    if (!resSet.error && resSet.data) {
      setRamadhanActive(Boolean(resSet.data.periode_ramadhan_aktif));
      setTokoBuka(Boolean(resSet.data.is_toko_buka));
      setPesanToko(resSet.data.pesan_toko || '');
    }

    if (isFirstLoad.current) {
      setLoadingCount(false);
      setLoadingCustomers(false);
      setLoadingPengaturan(false);
      isFirstLoad.current = false;
    }
  }, []);

  useFocusEffect(useCallback(() => { loadAllData(); }, [loadAllData]));

  async function handleToggleRamadhan(next) {
    const previous = ramadhanActive;
    setRamadhanActive(next);
    setTogglingRamadhan(true);
    const { error } = await supabase.from('pengaturan').update({ periode_ramadhan_aktif: next }).eq('id', 1);
    setTogglingRamadhan(false);
    if (error) { setRamadhanActive(previous); Alert.alert('Gagal memperbarui', error.message); }
  }

  // --- FUNGSI SAVE STATUS TOKO ---
  async function handleSaveStatusToko() {
    setSavingToko(true);
    const { error } = await supabase.from('pengaturan').update({ is_toko_buka: tokoBuka, pesan_toko: pesanToko }).eq('id', 1);
    setSavingToko(false);
    
    if (error) {
      Alert.alert('Gagal', 'Tidak dapat memperbarui status toko.');
    } else {
      Alert.alert('Sukses', 'Banner status toko berhasil diupdate ke semua pelanggan!');
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    const { error } = await supabase.auth.signOut();
    setLoggingOut(false);
    if (error) { Alert.alert('Gagal logout', error.message); return; }
    router.replace('/(auth)/login');
  }

  const filteredCustomers = customers.filter(c => {
    const nameMatch = c.nama?.toLowerCase().includes(searchQuery.toLowerCase());
    const phoneMatch = c.no_hp?.includes(searchQuery);
    return nameMatch || phoneMatch;
  });

  const shimmerTranslate = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-width, width * 1.5]
  });

  return (
    <View style={{ flex: 1, backgroundColor: '#FFF5F0' }}>
      <View style={StyleSheet.absoluteFill}>
        <FloatingOrb color="#FFD5C2" size={width * 0.9} startX={-width * 0.2} startY={-height * 0.1} duration={12000} />
        <FloatingOrb color="#FFC4A8" size={width * 1.1} startX={width * 0.3} startY={height * 0.4} duration={15000} delay={2000} />
        <FloatingOrb color="#FFAA9B" size={width * 0.8} startX={-width * 0.1} startY={height * 0.7} duration={10000} delay={4000} />
      </View>

      <SafeAreaView style={{ flex: 1 }}>

        <Modal animationType="slide" transparent={true} visible={modalVisible} statusBarTranslucent={true} onRequestClose={() => setModalVisible(false)}>
          {modalVisible && (
            <LinearGradient colors={['#FFF5F0', '#FDE7DC']} style={{ flex: 1 }}>
              <SafeAreaView style={{ flex: 1 }}>
                <Animated.View style={[styles.modalHeader, { opacity: modalUIAnim, transform: [{ translateY: modalUIAnim.interpolate({ inputRange: [0,1], outputRange: [15,0] }) }] }]}>
                  <Pressable onPress={() => setModalVisible(false)} style={({pressed}) => [styles.closeBtn, pressed && {opacity: 0.5}]}>
                    <X size={28} color="#E25E43" strokeWidth={3} />
                  </Pressable>
                  <Text style={styles.modalTitle}>Daftar Pelanggan</Text>
                  <View style={styles.spacer} />
                </Animated.View>

                <Animated.View style={[styles.searchContainer, { opacity: modalUIAnim, transform: [{ translateY: modalUIAnim.interpolate({ inputRange: [0,1], outputRange: [15,0] }) }] }]}>
                  <Search size={20} color="#E25E43" style={styles.searchIcon} />
                  <TextInput style={styles.searchInput} placeholder="Cari nama atau No. WA..." placeholderTextColor="#B89A87" value={searchQuery} onChangeText={setSearchQuery} />
                  {searchQuery.length > 0 && (
                    <Pressable onPress={() => setSearchQuery('')} style={styles.clearBtn}>
                      <X size={18} color="#FFF" />
                    </Pressable>
                  )}
                </Animated.View>

                <ScrollView contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>
                  {loadingCustomers ? (
                    <ActivityIndicator size="large" color="#E25E43" style={styles.loadingMargin} />
                  ) : filteredCustomers.length === 0 ? (
                    <Text style={styles.emptyCustomerText}>Data pelanggan tidak ditemukan.</Text>
                  ) : (
                    filteredCustomers.map((c, index) => (
                      <AnimatedCustomerCard
                        key={c.id}
                        item={c}
                        index={index}
                        onPress={() => router.push({ pathname: '/(admin)/spin-history-pelanggan', params: { userId: c.id, nama: c.nama ?? 'Pelanggan' } })}
                      />
                    ))
                  )}
                </ScrollView>
              </SafeAreaView>
            </LinearGradient>
          )}
        </Modal>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          
          <Animated.View style={[styles.header, entranceStyle(headerAnim)]}>
            <Animated.Image source={logo} style={[styles.headerLogo, { transform: [{ scale: logoScaleAnim }, { translateY: logoFloatAnim }] }]} resizeMode="contain" />
            <View style={styles.badge}>
              <Text style={styles.badgeText}>ADMIN</Text>
            </View>
            <Text style={styles.title}>Dashboard Admin</Text>
            <Text style={styles.subtitle}>Kelola akun & periode promo</Text>
          </Animated.View>

          <AnimatedPressable onPress={() => setModalVisible(true)}>
            <Animated.View style={[entranceStyle(summaryAnim), styles.premiumCardWrapper]}>
              <LinearGradient colors={['#FF8C70', '#E56041']} style={styles.summaryCard}>
                <Animated.View style={[styles.shimmerEffect, { transform: [{ translateX: shimmerTranslate }, { rotate: '45deg' }] }]}>
                  <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
                </Animated.View>

                <View style={styles.summaryContentRow}>
                  <View style={styles.summaryTextGroup}>
                    <Text style={styles.summaryLabel}>Total Customer</Text>
                    {loadingCount ? (
                      <ActivityIndicator color="#FFF" style={{ alignSelf: 'flex-start', marginTop: 8 }} />
                    ) : (
                      <Text style={styles.summaryValue}>{displayCount}</Text>
                    )}
                  </View>
                  <View style={styles.summaryIconWrap}>
                    <Users size={32} color="#FFF" />
                  </View>
                </View>
                
                <View style={styles.summaryHintWrap}>
                  <Text style={styles.summaryHint}>Klik untuk lihat & cari data pelanggan</Text>
                </View>
              </LinearGradient>
            </Animated.View>
          </AnimatedPressable>

          {/* --- CARD PENGATURAN STATUS TOKO --- */}
          <Animated.View style={[styles.card, entranceStyle(tokoCardAnim)]}>
            <View style={styles.toggleRow}>
              <View style={styles.cardHeader}>
                <Store size={22} color="#8A5A45" style={{ marginRight: 6 }} />
                <Text style={styles.cardTitle}>Status Resto Saat Ini</Text>
              </View>
              {loadingPengaturan ? (
                <ActivityIndicator color="#E56041" />
              ) : (
                <Switch 
                  value={tokoBuka} 
                  onValueChange={setTokoBuka} 
                  trackColor={{ false: '#FFCDD2', true: '#C8E6C9' }} 
                  thumbColor={tokoBuka ? '#2E7D43' : '#E56041'} 
                />
              )}
            </View>
            <Text style={styles.cardDesc}>Tampilan status ini akan muncul di beranda semua customer.</Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Pesan Pengumuman</Text>
              <TextInput 
                style={styles.textInput}
                placeholder={tokoBuka ? "Cth: Buka jam 10:00 - 21:00 WIB" : "Cth: Maaf, hari ini kita libur dulu ya!"}
                placeholderTextColor="#B89A87"
                value={pesanToko}
                onChangeText={setPesanToko}
              />
            </View>

            <AnimatedPressable style={styles.secondaryButton} onPress={handleSaveStatusToko} disabled={savingToko || loadingPengaturan}>
              {savingToko ? <ActivityIndicator color="#E56041" /> : <Text style={styles.secondaryButtonText}>Update Status</Text>}
            </AnimatedPressable>
          </Animated.View>

          <Animated.View style={[styles.card, entranceStyle(addCardAnim)]}>
            <View style={styles.cardHeader}>
              <UserPlus size={22} color="#8A5A45" style={{ marginRight: 6 }} />
              <Text style={styles.cardTitle}>Tambah Akun Kasir</Text>
            </View>
            <Text style={styles.cardDesc}>Buat akun baru khusus untuk staf kasir yang bertugas.</Text>
            <AnimatedPressable style={styles.primaryButton} onPress={() => router.push('/(admin)/tambah-user')}>
              <Text style={styles.primaryButtonText}>+ Tambah Kasir Baru</Text>
            </AnimatedPressable>
          </Animated.View>

          <Animated.View style={[styles.card, entranceStyle(ramadhanCardAnim)]}>
            <View style={styles.toggleRow}>
              <View style={styles.cardHeader}>
                <Text style={styles.emojiIcon}>{ramadhanActive ? '🕌 ✉️' : '🌙'}</Text>
                <Text style={styles.cardTitle}>Periode Ramadhan</Text>
              </View>
              {loadingPengaturan ? (
                <ActivityIndicator color="#E56041" />
              ) : (
                <Switch value={ramadhanActive} onValueChange={handleToggleRamadhan} disabled={togglingRamadhan} trackColor={{ false: '#EADCD0', true: '#FF8C70' }} thumbColor="#FFF" ios_backgroundColor="#EADCD0" />
              )}
            </View>
            <Text style={styles.cardDesc}>Klaim hadiah gold / THR</Text>

            {!loadingPengaturan && (
              <Animated.View style={[styles.statusBox, { backgroundColor: statusBoxBackground, borderColor: statusBoxBorder }]}>
                <Animated.Text style={[styles.statusText, { color: statusTextColor }]}>
                  {ramadhanActive ? '✨ Promo AKTIF - customer bisa klaim hadiah' : '🔒 Promo TIDAK aktif - klaim terkunci'}
                </Animated.Text>
              </Animated.View>
            )}
          </Animated.View>

          <AnimatedPressable style={[styles.logoutButton, entranceStyle(logoutAnim)]} onPress={handleLogout} disabled={loggingOut}>
            {loggingOut ? <ActivityIndicator color="#E56041" /> : <><LogOut size={20} color="#E56041" style={{ marginRight: 8 }} /><Text style={styles.logoutText}>Logout</Text></>}
          </AnimatedPressable>
        </ScrollView>

      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 24, paddingBottom: 120 },
  header: { alignItems: 'center', marginBottom: 24 },
  headerLogo: { width: 140, height: 140, marginBottom: -10 },
  badge: { backgroundColor: '#E56041', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 999, marginBottom: 10, shadowColor: '#E56041', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  badgeText: { color: '#FFF', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  title: { fontSize: 26, fontWeight: '900', color: '#3D1A0E', letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: '#8A5A45', marginTop: 4, fontWeight: '500' },
  premiumCardWrapper: { borderRadius: 24, marginBottom: 18, shadowColor: '#E56041', shadowOpacity: 0.3, shadowRadius: 15, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  summaryCard: { borderRadius: 24, padding: 20, overflow: 'hidden' },
  summaryContentRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryTextGroup: { flex: 1 },
  summaryLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 13, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  summaryValue: { color: '#FFF', fontSize: 42, fontWeight: '900', marginTop: 2, letterSpacing: -1 },
  summaryIconWrap: { backgroundColor: 'rgba(255,255,255,0.25)', padding: 14, borderRadius: 22 },
  summaryHintWrap: { marginTop: 16, backgroundColor: 'rgba(0,0,0,0.12)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, alignSelf: 'flex-start' },
  summaryHint: { color: '#FFF', fontSize: 12, fontWeight: '600' },
  shimmerEffect: { position: 'absolute', top: -100, bottom: -100, width: 120, zIndex: 1 },
  loadingMargin: { marginTop: 20 },
  card: { backgroundColor: 'rgba(255, 255, 255, 0.85)', borderRadius: 24, padding: 22, marginBottom: 18, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.9)', shadowColor: '#5A2A1A', shadowOpacity: 0.06, shadowRadius: 15, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 2 },
  emojiIcon: { fontSize: 20, marginRight: 8 },
  cardTitle: { fontSize: 18, fontWeight: '800', color: '#5A2A1A' },
  cardDesc: { fontSize: 14, color: '#8A5A45', marginBottom: 18, lineHeight: 22 },
  
  // --- STYLE UNTUK FORM STATUS TOKO ---
  inputContainer: { marginBottom: 16 },
  inputLabel: { fontSize: 12, fontWeight: '800', color: '#8A5A45', marginBottom: 6, textTransform: 'uppercase' },
  textInput: { backgroundColor: 'rgba(255,255,255,0.9)', borderWidth: 1, borderColor: '#F2D7C2', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: '#3D1A0E', fontWeight: '500' },
  secondaryButton: { backgroundColor: '#FFF5F0', borderRadius: 18, paddingVertical: 14, alignItems: 'center', borderWidth: 1.5, borderColor: '#F2D7C2' },
  secondaryButtonText: { color: '#E56041', fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },

  primaryButton: { backgroundColor: '#3D1A0E', borderRadius: 18, paddingVertical: 16, alignItems: 'center', shadowColor: '#3D1A0E', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  primaryButtonText: { color: '#FFF', fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  statusBox: { borderRadius: 16, padding: 14, borderWidth: 1, marginTop: 4 },
  statusText: { fontSize: 13, fontWeight: '700', lineHeight: 20 },
  logoutButton: { backgroundColor: 'rgba(255, 255, 255, 0.7)', borderWidth: 1.5, borderColor: '#F2D7C2', borderRadius: 18, paddingVertical: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 10 },
  logoutText: { color: '#E56041', fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 10 : 20, paddingBottom: 16 },
  closeBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-start' },
  spacer: { width: 44 },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#3D1A0E' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', marginHorizontal: 24, marginTop: 4, marginBottom: 16, borderRadius: 20, borderWidth: 1.5, borderColor: '#F2D7C2', paddingHorizontal: 18, height: 56, shadowColor: '#5A2A1A', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  searchIcon: { marginRight: 12 },
  searchInput: { flex: 1, fontSize: 16, color: '#3D1A0E', fontWeight: '600' },
  clearBtn: { padding: 6, backgroundColor: '#E56041', borderRadius: 12 },
  modalScroll: { paddingHorizontal: 24, paddingBottom: 50 },
  emptyCustomerText: { fontSize: 15, color: '#8A5A45', textAlign: 'center', marginTop: 50, fontWeight: '600' },
  premiumCustomerCard: { backgroundColor: 'rgba(255, 255, 255, 0.95)', borderRadius: 24, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: '#FFF', shadowColor: '#E25E43', shadowOpacity: 0.08, shadowRadius: 15, shadowOffset: { width: 0, height: 6 }, elevation: 4 },
  custCardHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 },
  custAvatarWrapper: { shadowColor: '#E56041', shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 4, marginTop: 4 },
  custAvatarImage: { width: 50, height: 50, borderRadius: 25 },
  custAvatar: { width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center' },
  custAvatarText: { color: '#FFF', fontSize: 20, fontWeight: '900' },
  custInfoBox: { flex: 1, marginLeft: 14, marginRight: 10 },
  custName: { fontSize: 17, fontWeight: '800', color: '#3D1A0E', marginBottom: 4 },
  custPhoneRow: { flexDirection: 'row', alignItems: 'center' },
  custPhone: { fontSize: 13, color: '#8A5A45', fontWeight: '600' },
  custAddressRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 6 },
  custAddress: { fontSize: 12, color: '#8A5A45', fontWeight: '500', flex: 1, lineHeight: 16 },
  custPoinBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, shadowColor: '#E56041', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  custPoinText: { color: '#FFF', fontSize: 13, fontWeight: '800' },
  custCardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFF5F0', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, borderWidth: 1, borderColor: '#F2D7C2' },
  footerItem: { flexDirection: 'row', alignItems: 'center' },
  footerDivider: { width: 1, height: 16, backgroundColor: '#EADCD0' },
  footerText: { fontSize: 12, color: '#8A5A45', fontWeight: '600' },
  footerTextBold: { fontSize: 13, color: '#E25E43', fontWeight: '800' },
});