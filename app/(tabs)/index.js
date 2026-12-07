import { LinearGradient } from "expo-linear-gradient";
import { X, Crown, Bell, Trophy, Medal, Star, Store } from "lucide-react-native";
import { useCallback, useEffect, useState, useRef, useContext } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Modal,
  RefreshControl,
  Platform,
  Dimensions,
  Animated,
  Easing,
  PanResponder
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Audio } from 'expo-av'; 
import * as Haptics from 'expo-haptics'; 
import { useRouter } from 'expo-router'; // ✅ TAMBAHAN: untuk navigasi ke spin-wheel

import { formatPoin, toPoin } from "../../lib/format";
import { TIERS } from "../../lib/tiers";
import AppHeader from "../../components/AppHeader";
import { NotifContext } from "../../components/NotifContext"; 
import { supabase } from "../../lib/supabase"; // Ditambah untuk narik status toko

const logo = require("../../assets/images/logo.png");
const SCREEN_WIDTH = Dimensions.get('window').width;
const SCREEN_HEIGHT = Dimensions.get('window').height;

const BUBBLE_LABELS = ['★', '+10', '♥', '+5', '🔥', '+20', '✦', '+1', '💥', '×2', '⚡', '+50'];
const BUBBLE_COLORS = [
  { bg: 'rgba(255, 60, 60, 0.15)', border: 'rgba(255, 80, 80, 0.5)', text: 'rgba(255, 120, 120, 0.9)' },
  { bg: 'rgba(255, 140, 0, 0.15)', border: 'rgba(255, 160, 40, 0.5)', text: 'rgba(255, 180, 60, 0.9)' },
  { bg: 'rgba(255, 215, 0, 0.15)', border: 'rgba(255, 215, 0, 0.5)', text: 'rgba(255, 230, 80, 0.9)' },
  { bg: 'rgba(200, 0, 0, 0.12)', border: 'rgba(220, 30, 30, 0.4)', text: 'rgba(255, 80, 80, 0.8)' },
  { bg: 'rgba(255, 255, 255, 0.05)', border: 'rgba(255, 255, 255, 0.2)', text: 'rgba(255, 255, 255, 0.6)' },
];

const FloatingBubble = () => {
  const translateY = useRef(new Animated.Value(SCREEN_HEIGHT + 80)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.3)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const label = BUBBLE_LABELS[Math.floor(Math.random() * BUBBLE_LABELS.length)];
  const color = BUBBLE_COLORS[Math.floor(Math.random() * BUBBLE_COLORS.length)];
  const size = Math.random() * 36 + 22;
  const startX = Math.random() * SCREEN_WIDTH;
  const duration = Math.random() * 12000 + 8000;
  const delay = Math.random() * 16000;
  const drift = (Math.random() - 0.5) * 260;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(translateY, { toValue: -100, duration, easing: Easing.linear, useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(translateX, { toValue: drift * 0.4, duration: duration * 0.25, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(translateX, { toValue: drift, duration: duration * 0.5, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(translateX, { toValue: drift * 0.6, duration: duration * 0.25, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(scale, { toValue: 1, duration: duration * 0.12, easing: Easing.out(Easing.back(2)), useNativeDriver: true }),
            Animated.timing(scale, { toValue: 0.9, duration: duration * 0.76, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(scale, { toValue: 0.2, duration: duration * 0.12, useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(opacity, { toValue: Math.random() * 0.45 + 0.4, duration: duration * 0.12, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: Math.random() * 0.4 + 0.35, duration: duration * 0.76, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0, duration: duration * 0.12, useNativeDriver: true }),
          ]),
        ]),
        Animated.parallel([
          Animated.timing(translateY, { toValue: SCREEN_HEIGHT + 80, duration: 0, useNativeDriver: true }),
          Animated.timing(translateX, { toValue: 0, duration: 0, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 0.3, duration: 0, useNativeDriver: true }),
        ]),
      ])
    ).start();
  }, [delay, duration, drift, opacity, scale, translateX, translateY]);

  return (
    <Animated.View style={{ position: 'absolute', left: startX - size / 2, opacity, transform: [{ translateY }, { translateX }, { scale }], width: size, height: size, borderRadius: size / 2, backgroundColor: color.bg, borderWidth: 1.5, borderColor: color.border, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ fontSize: size * 0.36, fontWeight: '900', color: color.text, lineHeight: size * 0.42 }}>{label}</Text>
    </Animated.View>
  );
};

const TinyParticle = () => {
  const translateY = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const size = Math.random() * 5 + 2;
  const startX = Math.random() * SCREEN_WIDTH;
  const startY = Math.random() * SCREEN_HEIGHT;
  const targetX = (Math.random() - 0.5) * 180;
  const targetY = -(Math.random() * 250 + 80);
  const duration = Math.random() * 6000 + 4000;
  const delay = Math.random() * 12000;
  const PARTICLE_COLORS = ['rgba(255,80,80,0.7)', 'rgba(255,160,40,0.7)', 'rgba(255,215,0,0.7)', 'rgba(255,255,255,0.5)'];
  const particleColor = PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)];

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(translateY, { toValue: targetY, duration, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(translateX, { toValue: targetX, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(opacity, { toValue: Math.random() * 0.5 + 0.4, duration: duration * 0.2, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: Math.random() * 0.4 + 0.3, duration: duration * 0.6, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0, duration: duration * 0.2, useNativeDriver: true }),
          ]),
        ]),
        Animated.parallel([
          Animated.timing(translateY, { toValue: 0, duration: 0, useNativeDriver: true }),
          Animated.timing(translateX, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      ])
    ).start();
  }, [delay, duration, opacity, targetX, targetY, translateX, translateY]);

  return (
    <Animated.View style={{ position: 'absolute', left: startX, top: startY, opacity, transform: [{ translateY }, { translateX }], width: size, height: size, borderRadius: size / 2, backgroundColor: particleColor }} />
  );
};

const SparkleFlash = () => {
  const scale = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const posX = Math.random() * SCREEN_WIDTH;
  const posY = Math.random() * SCREEN_HEIGHT;
  const size = Math.random() * 18 + 8;
  const delay = Math.random() * 10000;
  const duration = Math.random() * 800 + 400;
  const interval = Math.random() * 4000 + 2000;
  const SPARKLE_COLORS = ['rgba(255,215,0,0.9)', 'rgba(255,255,180,0.8)', 'rgba(255,100,100,0.8)', 'rgba(255,180,60,0.8)'];
  const sparkleColor = SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)];
  const spin = rotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.sequence([
            Animated.timing(scale, { toValue: 1, duration: duration * 0.4, easing: Easing.out(Easing.back(2)), useNativeDriver: true }),
            Animated.timing(scale, { toValue: 0, duration: duration * 0.6, easing: Easing.in(Easing.quad), useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(opacity, { toValue: 1, duration: duration * 0.3, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0, duration: duration * 0.7, useNativeDriver: true }),
          ]),
          Animated.timing(rotate, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }),
        ]),
        Animated.delay(interval),
        Animated.timing(rotate, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    ).start();
  }, [delay, duration, interval, opacity, rotate, scale]);

  return (
    <Animated.Text style={{ position: 'absolute', left: posX, top: posY, opacity, fontSize: size, transform: [{ scale }, { rotate: spin }], color: sparkleColor }}>✦</Animated.Text>
  );
};

const LoyaltyBubbleBackground = () => {
  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      <LinearGradient colors={['#1A0000', '#3D0000', '#1A0000']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
      {Array.from({ length: 25 }).map((_, i) => <SparkleFlash key={`spark-${i}`} />)}
      {Array.from({ length: 40 }).map((_, i) => <TinyParticle key={`particle-${i}`} />)}
      {Array.from({ length: 60 }).map((_, i) => <FloatingBubble key={`bubble-${i}`} />)}
    </View>
  );
};

function hitungStatusTier(totalPoin) {
  const next = TIERS.find((tier) => totalPoin < tier.target);
  if (!next) return { tierSekarang: 'Gold', tierBerikutnya: 'Max Tier', targetPoin: totalPoin, progress: 100 };
  const prevIndex = TIERS.indexOf(next) - 1;
  const tierSekarang = prevIndex >= 0 ? TIERS[prevIndex].label : 'Member Baru';
  const progress = Math.min((totalPoin / next.target) * 100, 100);
  return { tierSekarang, tierBerikutnya: next.label, targetPoin: next.target, progress };
}

const ALL_TIERS = TIERS.map((tier) => ({ name: tier.label, target: tier.target }));

const getTierVisuals = (name) => {
  const n = name.toLowerCase();
  if (n.includes('silver')) return { bg: ['#F8FAFC', '#E2E8F0'], badgeBg: ['#FFFFFF', '#CBD5E1'], stroke: '#CBD5E1', text: '#475569', bar: '#94A3B8', Icon: Medal };
  if (n.includes('gold')) return { bg: ['#FFFDF0', '#FEF08A'], badgeBg: ['#FFFFFF', '#FDE047'], stroke: '#FDE047', text: '#B45309', bar: '#F59E0B', Icon: Star };
  if (n.includes('platinum')) return { bg: ['#F5F3FF', '#E0E7FF'], badgeBg: ['#FFFFFF', '#C7D2FE'], stroke: '#C7D2FE', text: '#4338CA', bar: '#6366F1', Icon: Crown };
  return { bg: ['#FFF5F0', '#FDE7DC'], badgeBg: ['#FFFFFF', '#F2D7C2'], stroke: '#F2D7C2', text: '#E56041', bar: '#E56041', Icon: Trophy };
};

function SwipeableNotification({ item, onDelete }) {
  const hasImage = !!item.foto;
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        return Math.abs(gestureState.dx) > Math.abs(gestureState.dy) && Math.abs(gestureState.dx) > 10;
      },
      onPanResponderMove: (_, gestureState) => {
        translateX.setValue(gestureState.dx);
        const prog = Math.min(Math.abs(gestureState.dx) / (SCREEN_WIDTH * 0.5), 1);
        opacity.setValue(1 - prog * 0.4);
      },
      onPanResponderRelease: (_, gestureState) => {
        const threshold = SCREEN_WIDTH * 0.35; 
        if (Math.abs(gestureState.dx) > threshold) {
          const direction = gestureState.dx > 0 ? SCREEN_WIDTH : -SCREEN_WIDTH;
          Animated.parallel([
            Animated.timing(translateX, { toValue: direction, duration: 250, easing: Easing.out(Easing.quad), useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }),
          ]).start(() => onDelete(item.id));
        } else {
          Animated.parallel([
            Animated.spring(translateX, { toValue: 0, useNativeDriver: true, bounciness: 8 }),
            Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }),
          ]).start();
        }
      },
    })
  ).current;

  const bgColorLeft = translateX.interpolate({ 
    inputRange: [-SCREEN_WIDTH, 0, SCREEN_WIDTH], 
    outputRange: ['#C0392B', 'transparent', '#C0392B'] 
  });

  return (
    <View style={styles.notifContainer}>
      <Animated.View style={[StyleSheet.absoluteFillObject, { backgroundColor: bgColorLeft, borderRadius: 16 }]} />
      <Animated.View style={{ transform: [{ translateX }], opacity }} {...panResponder.panHandlers}>
        <View style={[styles.notifCardSwipe, { overflow: 'hidden' }]}>
          {hasImage ? (
            <View style={{ width: '100%' }}>
              <Image source={{ uri: item.foto }} style={styles.notifBannerImage} />
              <View style={styles.notifTextWrapBanner}>
                <Text style={styles.notifTitleSwipe}>{item.title}</Text>
                {item.desc ? <Text style={styles.notifDescSwipe} numberOfLines={3}>{item.desc}</Text> : null}
                <Text style={styles.notifTimeSwipe}>{item.time}</Text>
              </View>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
              <View style={styles.notifIconWrapSwipe}><Bell size={20} color="#B23A1F" /></View>
              <View style={styles.notifTextWrapSwipe}>
                <Text style={styles.notifTitleSwipe}>{item.title}</Text>
                {item.desc ? <Text style={styles.notifDescSwipe} numberOfLines={2}>{item.desc}</Text> : null}
                <Text style={styles.notifTimeSwipe}>{item.time}</Text>
              </View>
            </View>
          )}
        </View>
      </Animated.View>
    </View>
  );
}

export default function HomeScreen() {
  const { notifications, deleteNotif, profile } = useContext(NotifContext) || { notifications: [], profile: null };
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [sound, setSound] = useState();

  // ✅ TAMBAHAN: Floating spin button
  const router = useRouter();
  const floatPos = useRef(new Animated.ValueXY({ x: SCREEN_WIDTH - 88, y: SCREEN_HEIGHT * 0.42 })).current;
  const isDragging = useRef(false);
  const floatPan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => {
      isDragging.current = false;
      floatPos.setOffset({ x: floatPos.x._value, y: floatPos.y._value });
      floatPos.setValue({ x: 0, y: 0 });
    },
    onPanResponderMove: (_, g) => {
      if (Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5) isDragging.current = true;
      Animated.event([null, { dx: floatPos.x, dy: floatPos.y }], { useNativeDriver: false })(_, g);
    },
    onPanResponderRelease: () => {
      floatPos.flattenOffset();
      const clampedX = Math.max(0, Math.min(floatPos.x._value, SCREEN_WIDTH - 72));
      const clampedY = Math.max(60, Math.min(floatPos.y._value, SCREEN_HEIGHT - 160));
      floatPos.setValue({ x: clampedX, y: clampedY });
      if (!isDragging.current) router.push('/(tabs)/spin-wheel');
    },
  })).current;
  
  // --- STATE BANNER TOKO ---
  const [tokoStatus, setTokoStatus] = useState({ is_toko_buka: false, pesan_toko: '' });

  const prevPoinRef = useRef(profile?.poin ?? null);
  const prevTierTerklaimRef = useRef(profile?.tier_terklaim ?? []);

  // Tarik data toko saat komponen pertama dimuat
  useEffect(() => {
    const fetchTokoStatus = async () => {
      const { data } = await supabase.from('pengaturan').select('is_toko_buka, pesan_toko').eq('id', 1).single();
      if (data) setTokoStatus(data);
    };
    fetchTokoStatus();
  }, []);

  async function playSoundEvent(jenis) {
    let soundFile;
    if (jenis === 'poin_masuk') soundFile = require('../../assets/sounds/poin_masuk.mp3');
    else if (jenis === 'klaim_rewards') soundFile = require('../../assets/sounds/klaim_rewards.mp3');
    else if (jenis === 'levelup') soundFile = require('../../assets/sounds/levelUp_Tier.mp3');
    else return;
    try {
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const { sound: newSound } = await Audio.Sound.createAsync(soundFile);
      setSound(newSound);
      await newSound.playAsync();
    } catch (error) { console.log("Gagal muter suara:", error); }
  }

  useEffect(() => { return sound ? () => { sound.unloadAsync(); } : undefined; }, [sound]);

  useEffect(() => {
    if (!profile) return;
    const poinSekarang = Number(profile.poin || 0);
    const poinLama = prevPoinRef.current !== null ? Number(prevPoinRef.current) : null;
    const tierSekarangLengkap = profile.tier_terklaim || [];
    const tierLamaLengkap = prevTierTerklaimRef.current || [];
    if (poinLama !== null && prevPoinRef.current !== null) {
      if (poinSekarang > poinLama) {
        playSoundEvent('poin_masuk'); 
        Alert.alert("Hore! Poin Masuk 🎉", `Kamu dapat tambahan +${formatPoin(poinSekarang - poinLama)} poin.`);
      } else if (poinSekarang < poinLama) {
        playSoundEvent('klaim_rewards'); 
        Alert.alert("Klaim Sukses! 🎁", `Kamu baru saja menukarkan ${formatPoin(poinLama - poinSekarang)} poin.`);
      }
      if (tierSekarangLengkap.length > tierLamaLengkap.length) {
        playSoundEvent('klaim_rewards'); 
        setTimeout(() => playSoundEvent('levelup'), 500); 
        Alert.alert("Mantap! Klaim Tier Berhasil 🏆", `Selamat menikmati hadiah spesial tier loyalitasmu!`);
      }
    }
    prevPoinRef.current = poinSekarang;
    prevTierTerklaimRef.current = tierSekarangLengkap;
  }, [profile]); 

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    // Refresh status toko juga pas ditarik
    const { data } = await supabase.from('pengaturan').select('is_toko_buka, pesan_toko').eq('id', 1).single();
    if (data) setTokoStatus(data);
    setTimeout(() => setRefreshing(false), 800);
  }, []);

  if (!profile) {
    return (
      <SafeAreaView style={styles.loadingSafe}>
        <ActivityIndicator size="large" color="#FF8080" />
        <Text style={styles.loadingText}>Memuat data...</Text>
      </SafeAreaView>
    );
  }

  const namaDepan = profile?.nama ? profile.nama.split(' ')[0] : "Sahabat";
  const poin = toPoin(profile?.poin);
  const totalPoin = toPoin(profile?.total_poin);
  const statusTier = hitungStatusTier(totalPoin);

  return (
    <View style={styles.root}>
      <LoyaltyBubbleBackground />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <AppHeader title="Seblak NyoNyor Since 2020" />

        <Modal animationType="fade" transparent={true} visible={modalVisible} statusBarTranslucent={true} onRequestClose={() => setModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Perjalanan Tier Anda</Text>
                <Pressable onPress={() => setModalVisible(false)} style={styles.closeButton}><X size={24} color="#8A5A45" /></Pressable>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
                <View style={styles.modalTierList}>
                  {ALL_TIERS.map((tier, index) => {
                    const progressAngka = Math.min((totalPoin / tier.target) * 100, 100);
                    const isSelesai = totalPoin >= tier.target;
                    const visuals = getTierVisuals(tier.name);
                    const TierIcon = visuals.Icon;
                    return (
                      <LinearGradient key={index} colors={visuals.bg} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.modalTierCard, { borderColor: visuals.stroke, shadowColor: visuals.text }]}>
                        <View style={styles.modalTierHeaderRow}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                            <View style={styles.tierIconContainer}>
                              <LinearGradient colors={visuals.badgeBg} style={styles.tierIconGradient} start={{x: 0.2, y: 0}} end={{x: 0.8, y: 1}}>
                                <View style={styles.glossyHighlight} />
                                <TierIcon size={24} color={visuals.text} strokeWidth={2.5} style={{ zIndex: 2, marginTop: 2 }} />
                              </LinearGradient>
                            </View>
                            <Text style={[styles.modalTierName, { color: visuals.text }]}>{tier.name}</Text>
                          </View>
                          {isSelesai ? (
                            <View style={[styles.modalTierBadge, { backgroundColor: '#4CAF50', borderColor: '#388E3C' }]}><Text style={[styles.modalTierBadgeText, { color: '#FFF' }]}>TERBUKA</Text></View>
                          ) : (
                            <View style={[styles.modalTierBadge, { backgroundColor: 'rgba(255,255,255,0.7)', borderColor: visuals.stroke }]}><Text style={[styles.modalTierBadgeText, { color: visuals.text }]}>Target: {tier.target}</Text></View>
                          )}
                        </View>
                        <Text style={[styles.modalTierProgressText, { color: visuals.text }]}>Progres: {formatPoin(totalPoin)} / {tier.target} poin</Text>
                        <View style={[styles.modalProgressTrack, { backgroundColor: 'rgba(255,255,255,0.6)' }]}>
                          <View style={[styles.modalProgressFill, { width: `${progressAngka}%`, backgroundColor: isSelesai ? '#4CAF50' : visuals.bar }]} />
                        </View>
                        <Text style={[styles.modalTierHint, { color: visuals.text }]}>{isSelesai ? '🎉 Selamat! Kamu sudah mencapai tier ini.' : `🔥 Kumpulkan ${formatPoin(tier.target - totalPoin)} poin lagi`}</Text>
                      </LinearGradient>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#8B0000"]} tintColor={"#8B0000"} />}>
          
          <View style={styles.greetingSection}>
            <Text style={styles.greetingName}>Halo, {namaDepan}</Text>
            <Text style={styles.greetingSub}>Siap jajan pedas hari ini?</Text>
          </View>

          {/* --- BANNER STATUS TOKO --- */}
          <View style={[styles.tokoBanner, tokoStatus.is_toko_buka ? styles.tokoBannerBuka : styles.tokoBannerTutup]}>
            <View style={styles.tokoBannerIconWrap}>
              <Store size={20} color="#FFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.tokoBannerTitle}>{tokoStatus.is_toko_buka ? "Resto Sedang Buka" : "Resto Sedang Tutup"}</Text>
              <Text style={styles.tokoBannerDesc}>{tokoStatus.pesan_toko || (tokoStatus.is_toko_buka ? "Selamat datang, silahkan jajan!" : "Maaf, hari ini kita libur dulu ya.")}</Text>
            </View>
          </View>

          <Pressable onPress={() => setModalVisible(true)} style={({pressed}) => [styles.redCardPressable, pressed && {opacity: 0.9, transform: [{scale: 0.98}]}]}>
            <LinearGradient colors={['#990000', '#4A0000']} style={styles.redCard} start={{x: 0, y: 0}} end={{x: 1, y: 1}}>
              <View style={styles.glassyOverlay} />
              <View style={styles.redCardContentWrap}>
                <View style={styles.redCardTop}>
                  <View style={styles.tierBadge}><Crown size={14} color="#FFF" /><Text style={styles.tierBadgeText}>{statusTier.tierSekarang} Member</Text></View>
                  <View style={styles.logoCircle}><Image source={logo} style={styles.logoImage} /></View>
                </View>
                <View style={styles.redCardMiddle}>
                  <View style={styles.poinBox}>
                    <Text style={styles.poinLabel}>Poin Saya</Text>
                    <View style={styles.poinRow}><Text style={styles.poinValue}>{formatPoin(poin)}</Text><Text style={styles.poinUnit}>poin</Text></View>
                  </View>
                  <View style={styles.totalBox}>
                    <Text style={styles.totalLabel}>Total Poin</Text>
                    <Text style={styles.totalValue}>{formatPoin(totalPoin)}</Text>
                  </View>
                </View>
                <View style={styles.redCardBottom}>
                  <View style={styles.progressTextRow}>
                    <Text style={styles.progressLeft}>Menuju {statusTier.tierBerikutnya}</Text>
                    <Text style={styles.progressRight}>{statusTier.tierBerikutnya === 'Max Tier' ? '0' : formatPoin(statusTier.targetPoin - totalPoin)} poin lagi</Text>
                  </View>
                  <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${statusTier.progress}%` }]} /></View>
                </View>
              </View>
            </LinearGradient>
          </Pressable>

          <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Notifikasi Terbaru</Text></View>

          {notifications.length === 0 ? (
            <View style={styles.emptyNotifBox}>
              <Bell size={32} color="#EBE5DF" />
              <Text style={styles.emptyNotifText}>Belum ada notifikasi baru.</Text>
            </View>
          ) : (
            notifications.map(n => <SwipeableNotification key={n.id} item={n} onDelete={deleteNotif} />)
          )}
        </ScrollView>
      </SafeAreaView>

      {/* ✅ TAMBAHAN: Floating Spin Button (draggable) */}
      <Animated.View
        style={[styles.floatBtn, { transform: floatPos.getTranslateTransform() }]}
        {...floatPan.panHandlers}
      >
        <LinearGradient colors={['#FF7700', '#CC2200', '#7A0000']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.floatBtnGrad}>
          {/* Glossy overlay seperti card member */}
          <View style={styles.floatGloss} />
          <View style={styles.floatLine1} />
          <View style={styles.floatLine2} />
          <Text style={styles.floatBtnEmoji}>🎡</Text>
          <Text style={styles.floatBtnLabel}>SPIN</Text>
        </LinearGradient>
      </Animated.View>

    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#1A0000" },
  loadingSafe: { flex: 1, backgroundColor: "#1A0000", alignItems: "center", justifyContent: "center", gap: 12 },
  loadingText: { color: "#FF8080", fontSize: 14, fontWeight: "700" },
  scroll: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 150 },

  greetingSection: { marginBottom: 16, paddingHorizontal: 4 },
  greetingName: { fontSize: 26, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5, textShadowColor: 'rgba(255,80,80,0.5)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 8 },
  greetingSub: { fontSize: 14, color: 'rgba(255,200,180,0.8)', marginTop: 4, fontWeight: '500' },
  
  // --- STYLE BANNER TOKO ---
  tokoBanner: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 16, marginBottom: 20, borderWidth: 1 },
  tokoBannerBuka: { backgroundColor: 'rgba(46, 125, 67, 0.2)', borderColor: '#2E7D43' },
  tokoBannerTutup: { backgroundColor: 'rgba(229, 96, 65, 0.2)', borderColor: '#E56041' },
  tokoBannerIconWrap: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  tokoBannerTitle: { color: '#FFF', fontSize: 15, fontWeight: '800', marginBottom: 2 },
  tokoBannerDesc: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '500', lineHeight: 18 },

  redCardPressable: { marginBottom: 28 },
  redCard: { borderRadius: 20, padding: 16, shadowColor: "#7A0000", shadowOpacity: 0.3, shadowRadius: 15, shadowOffset: { width: 0, height: 8 }, elevation: 8, overflow: 'hidden', position: 'relative' },
  glassyOverlay: { position: "absolute", top: -50, right: -30, width: 200, height: 250, backgroundColor: "rgba(255, 255, 255, 0.08)", transform: [{ rotate: "35deg" }], zIndex: 1, },
  redCardContentWrap: { zIndex: 2 },
  redCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  tierBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, gap: 6 },
  tierBadgeText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  logoCircle: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', padding: 0, shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 8, elevation: 6, overflow: 'hidden', borderWidth: 2, borderColor: 'rgba(255,215,0,0.4)' },
  logoImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  redCardMiddle: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 20 },
  poinLabel: { color: '#FFF', fontSize: 12, fontWeight: '800', marginBottom: 4 },
  poinRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  poinValue: { color: '#FFD700', fontSize: 32, fontWeight: '900', letterSpacing: -1 }, 
  poinUnit: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  totalBox: { alignItems: 'flex-end' },
  totalLabel: { color: '#FFFFFF', fontSize: 11, fontWeight: '700', marginBottom: 4 },
  totalValue: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  redCardBottom: { width: '100%' },
  progressTextRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressLeft: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  progressRight: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  progressBarBg: { height: 6, backgroundColor: 'rgba(255, 255, 255, 0.2)', borderRadius: 999, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#FFD700', borderRadius: 999 },
  sectionHeader: { marginBottom: 16, paddingHorizontal: 4 },
  sectionTitle: { fontSize: 17, fontWeight: '900', color: '#FFFFFF', textShadowColor: 'rgba(255,80,80,0.4)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 },
  notifContainer: { marginBottom: 12, position: 'relative', borderRadius: 16, overflow: 'hidden', },
  notifDeleteBg: { position: 'absolute', top: 0, bottom: 0, right: 0, width: 100, backgroundColor: '#C0392B', justifyContent: 'center', alignItems: 'flex-end', paddingRight: 28, borderRadius: 16, },
  notifCardSwipe: { backgroundColor: 'rgba(60, 0, 0, 0.75)', borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,80,80,0.25)' },
  notifBannerImage: { width: '100%', height: 160, resizeMode: 'cover' },
  notifTextWrapBanner: { padding: 16 },
  notifIconWrapSwipe: { width: 42, height: 42, borderRadius: 12, backgroundColor: 'rgba(255,80,80,0.15)', alignItems: 'center', justifyContent: 'center', marginRight: 14 },
  notifTextWrapSwipe: { flex: 1 },
  notifTitleSwipe: { fontSize: 15, fontWeight: '900', color: '#FFFFFF', marginBottom: 4 },
  notifDescSwipe: { fontSize: 13, color: 'rgba(255,200,180,0.85)', marginBottom: 8, lineHeight: 20 },
  notifTimeSwipe: { fontSize: 11, color: 'rgba(255,180,150,0.7)', fontWeight: '700' },
  emptyNotifBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, backgroundColor: 'rgba(60,0,0,0.5)', borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,80,80,0.2)', borderStyle: 'dashed' },
  emptyNotifText: { marginTop: 12, fontSize: 13, color: 'rgba(255,180,160,0.7)', fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(61, 26, 14, 0.6)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFF8F1', borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 24, paddingTop: 24, paddingBottom: 40, maxHeight: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#3D1A0E' },
  closeButton: { padding: 6, backgroundColor: '#FFF1E6', borderRadius: 20 },
  modalTierList: { gap: 16 },
  modalTierCard: { borderRadius: 24, padding: 20, borderWidth: 1.5, shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
  modalTierHeaderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tierIconContainer: { shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 6, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  tierIconGradient: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FFFFFF', overflow: 'hidden' },
  glossyHighlight: { position: 'absolute', top: 2, alignSelf: 'center', width: '65%', height: '35%', backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 15, zIndex: 1 },
  modalTierName: { fontSize: 19, fontWeight: '900', letterSpacing: -0.5 },
  modalTierBadge: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1.5 },
  modalTierBadgeText: { fontSize: 11, fontWeight: "900", letterSpacing: 0.5 },
  modalTierProgressText: { fontSize: 13, fontWeight: "800", marginTop: 22, marginBottom: 8, opacity: 0.9 },
  modalProgressTrack: { height: 14, borderRadius: 999, overflow: "hidden", borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
  modalProgressFill: { height: "100%", borderRadius: 999 },
  modalTierHint: { fontSize: 12, marginTop: 12, fontWeight: "800", opacity: 0.8 },

  // ✅ TAMBAHAN: Floating Spin Button
  floatBtn: { position: 'absolute', width: 76, height: 76, borderRadius: 38, overflow: 'hidden', elevation: 14, shadowColor: '#FF6600', shadowOpacity: 0.8, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, zIndex: 999, borderWidth: 2.5, borderColor: '#FFD700' },
  floatBtnGrad: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  floatGloss: { position: 'absolute', top: 0, left: 0, right: 0, height: 38, backgroundColor: 'rgba(255,255,255,0.18)', borderTopLeftRadius: 38, borderTopRightRadius: 38 },
  floatLine1: { position: 'absolute', width: 70, height: 1.5, backgroundColor: 'rgba(255,255,255,0.15)', transform: [{ rotate: '45deg' }], top: 14, left: -10 },
  floatLine2: { position: 'absolute', width: 70, height: 1.5, backgroundColor: 'rgba(255,255,255,0.08)', transform: [{ rotate: '45deg' }], top: 24, left: -5 },
  floatBtnEmoji: { fontSize: 26, lineHeight: 30 },
  floatBtnLabel: { fontSize: 10, fontWeight: '900', color: '#FFD700', letterSpacing: 1 },
});