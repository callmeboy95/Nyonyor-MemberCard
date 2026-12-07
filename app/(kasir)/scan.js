import { useEffect, useRef, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Dimensions,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import {
  Gift,
  LogOut,
  QrCode,
  RefreshCw,
  X,
  CheckCircle,
  Delete,
  Phone,
  Calculator,
  Flashlight,
  ChevronLeft
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { supabase } from '../../lib/supabase';
import { formatPoin, toPoin } from '../../lib/format';
import { REWARDS } from '../../lib/rewards';
import { TIERS } from '../../lib/tiers';

const { width, height } = Dimensions.get('window');
const logo = require('../../assets/images/logo.png');

function formatRupiah(digits) {
  if (!digits) return '';
  return 'Rp ' + digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

const formatKalkulator = (numStr) => {
  if (!numStr) return '';
  const parts = numStr.toString().split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return parts.join(','); 
};

const formatCalcDisplay = (exp) => {
  if (!exp) return '';
  const parts = exp.split(/([÷x\-+%])/).filter((p) => p !== '');
  return parts
    .map((p) => (['÷', 'x', '-', '+', '%'].includes(p) ? p : formatKalkulator(p)))
    .join('');
};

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
    <Animated.View
      style={{
        position: 'absolute', left: startX, top: startY, width: size, height: size,
        borderRadius: size / 2, backgroundColor: color, opacity: 0.45,
        transform: [{ translateX: animX }, { translateY: animY }],
      }}
    />
  );
};

function AnimatedPressable({ style, onPress, disabled, children, ...rest }) {
  const anim = useRef(new Animated.Value(0)).current;
  const handlePressIn = () => {
    if (!disabled) Animated.spring(anim, { toValue: 1, useNativeDriver: true, speed: 80, bounciness: 4 }).start();
  };
  const handlePressOut = () => {
    Animated.spring(anim, { toValue: 0, useNativeDriver: true, speed: 80, bounciness: 4 }).start();
  };
  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] });
  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.8] });

  return (
    <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut} disabled={disabled} {...rest}>
      <Animated.View style={[style, { transform: [{ scale }], opacity }]}>{children}</Animated.View>
    </Pressable>
  );
}

export default function KasirScanScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [kasirId, setKasirId] = useState(null);
  
  const [sedangShift, setSedangShift] = useState(false);
  const [startingShift, setStartingShift] = useState(false);
  
  const JAM_BUKA = 10; 
  const JAM_TUTUP = 21; 
  
  const [scanning, setScanning] = useState(false);
  const [torch, setTorch] = useState(false);
  
  const [loadingCustomer, setLoadingCustomer] = useState(false);
  const [customer, setCustomer] = useState(null);
  const [nominal, setNominal] = useState('');
  const [submittingTx, setSubmittingTx] = useState(false);
  const [autoClaim, setAutoClaim] = useState(null);
  const [processingClaim, setProcessingClaim] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const [showCalc, setShowCalc] = useState(false);
  const [calcExp, setCalcExp] = useState('');
  const [calcResult, setCalcResult] = useState('');

  const scanLock = useRef(false);

  const uiAnim = useRef(new Animated.Value(0)).current;
  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const logoScaleAnim = useRef(new Animated.Value(0)).current;
  const logoFloatAnim = useRef(new Animated.Value(0)).current;
  const calcAnim = useRef(new Animated.Value(0)).current;

  // --- SENSOR SATPAM KASIR ---
  const checkOpHoursAndStatus = useCallback(async (userId) => {
    const hour = new Date().getHours();
    
    if (hour < JAM_BUKA || hour >= JAM_TUTUP) {
      if (userId) await supabase.from('profiles').update({ sedang_shift: false }).eq('id', userId);
      setSedangShift(false);
      Alert.alert('Toko Tutup 🌙', `Sistem Kasir hanya beroperasi jam ${JAM_BUKA}:00 - ${JAM_TUTUP}:00.`);
      await supabase.auth.signOut();
      router.replace('/(auth)/login');
      return false;
    }

    if (userId) {
      const { data } = await supabase.from('profiles').select('status_aktif, sedang_shift').eq('id', userId).single();
      if (data) {
        // Jika status_aktif False -> BANNED -> Tendang keluar
        if (data.status_aktif === false) {
          await supabase.from('profiles').update({ sedang_shift: false }).eq('id', userId);
          setSedangShift(false);
          Alert.alert('Sesi Dihentikan 🚫', 'Akses Anda diblokir (Banned) oleh Admin.');
          await supabase.auth.signOut();
          router.replace('/(auth)/login');
          return false;
        }
        // Jika sedang_shift False -> ADMIN NENDANG SHIFT -> Layar Dikunci
        if (data.sedang_shift === false) {
          setSedangShift(false);
        }
      }
    }
    return true;
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) { if (active) router.replace('/(auth)/login'); return; }
        
        const { data: profile } = await supabase.from('profiles').select('role, status_aktif, sedang_shift').eq('id', user.id).single();
        if (!active) return;

        const isTimeValid = await checkOpHoursAndStatus(user.id);
        if (!isTimeValid) return;

        if (profile?.role !== 'kasir' && profile?.role !== 'admin') {
          router.replace('/(tabs)');
          return;
        }
        
        setKasirId(user.id);
        setSedangShift(profile?.sedang_shift || false);
      })();
      return () => { active = false; };
    }, [router, checkOpHoursAndStatus])
  );

  useEffect(() => {
    const timer = setInterval(() => {
      if (kasirId) checkOpHoursAndStatus(kasirId);
    }, 60000); 
    return () => clearInterval(timer);
  }, [kasirId, checkOpHoursAndStatus]);

  useEffect(() => {
    Animated.spring(logoScaleAnim, { toValue: 1, friction: 5, tension: 50, useNativeDriver: true }).start(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(logoFloatAnim, { toValue: -8, duration: 1500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(logoFloatAnim, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.ease), useNativeDriver: true })
        ])
      ).start();
    });
  }, [logoScaleAnim, logoFloatAnim]);

  useEffect(() => {
    if (!scanning && customer) {
      uiAnim.setValue(0);
      Animated.spring(uiAnim, { toValue: 1, friction: 7, tension: 40, useNativeDriver: true }).start();
    }
  }, [scanning, customer, uiAnim]);

  useEffect(() => {
    if (scanning) {
      scanLineAnim.setValue(0);
      Animated.loop(
        Animated.timing(scanLineAnim, { toValue: 1, duration: 2500, easing: Easing.linear, useNativeDriver: true })
      ).start();
    }
  }, [scanning, scanLineAnim]);

  useEffect(() => {
    if (showCalc) {
      calcAnim.setValue(0);
      Animated.spring(calcAnim, { toValue: 1, friction: 8, tension: 50, useNativeDriver: true }).start();
    }
  }, [showCalc, calcAnim]);

  useEffect(() => {
    try {
      if (!calcExp) { setCalcResult(''); return; }
      let evalExp = calcExp.replace(/x/g, '*').replace(/÷/g, '/').replace(/%/g, '/100');
      if (/[*\/+\-]$/.test(evalExp) || evalExp === '.') return; 
      let res = eval(evalExp);
      if (res !== undefined && !isNaN(res) && res.toString() !== calcExp) {
        setCalcResult(formatKalkulator(res.toString()));
      } else {
        setCalcResult('');
      }
    } catch (_e) { }
  }, [calcExp]);

  const handleMulaiShift = async () => {
    setStartingShift(true);
    const { error } = await supabase.from('profiles').update({ sedang_shift: true }).eq('id', kasirId);
    if (!error) {
      setSedangShift(true);
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Alert.alert('Gagal Mulai Shift', error.message);
    }
    setStartingShift(false);
  };

  async function playBeepSound() {
    try {
      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      await Audio.Sound.createAsync(
        { uri: 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3' },
        { shouldPlay: true }
      );
    } catch (_e) {}
  }

  async function openScanner() {
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) { Alert.alert('Izin kamera ditolak', 'Aktifkan izin kamera di pengaturan.'); return; }
    }
    setTorch(false);
    scanLock.current = false;
    setScanning(true);
  }

  function handleBarcodeScanned(result) {
    if (scanLock.current) return;
    scanLock.current = true;
    setScanning(false);
    setTorch(false);
    
    playBeepSound(); 

    const rawCode = result?.data ?? '';

    if (rawCode.startsWith('KLAIM|')) {
      const parts = rawCode.split('|');
      const tipe = parts[1];
      const claimKey = parts[2];
      const realQr = parts[3];

      const katalog = tipe === 'tier' ? TIERS.find((t) => t.key === claimKey) : REWARDS.find((r) => r.key === claimKey);

      if (!katalog) {
        Alert.alert('QR tidak valid', 'Data klaim pada QR ini tidak dikenali.');
        setAutoClaim(null);
        scanLock.current = false;
        return;
      }

      const nama = tipe === 'tier' ? katalog.label : katalog.nama;
      setAutoClaim({
        kind: tipe === 'tier' ? 'tier' : 'poin',
        key: claimKey,
        nama,
        poin: katalog.poin ?? 0,
        title: tipe === 'tier' ? `Klaim Tier: ${nama}` : `Klaim Hadiah: ${nama}`,
      });

      lookupCustomer(realQr);
    } else {
      setAutoClaim(null);
      lookupCustomer(rawCode);
    }
  }

  async function lookupCustomer(code) {
    if (!code) { scanLock.current = false; return; }
    setLoadingCustomer(true);
    try {
      const { data, error } = await supabase.from('profiles').select('id, nama, no_hp, poin, total_poin, tier_terklaim, role, qr_code').eq('qr_code', code).eq('role', 'customer').maybeSingle();

      if (error) { Alert.alert('Gagal mencari member', error.message); return; }
      if (!data) { Alert.alert('Member tidak ditemukan', 'QR tidak terdaftar.'); setAutoClaim(null); return; }
      
      setCustomer(data);
      setNominal('');
    } finally {
      setLoadingCustomer(false);
      scanLock.current = false;
    }
  }

  async function refreshCustomer() {
    if (!customer) return null;
    const { data, error } = await supabase.from('profiles').select('id, nama, no_hp, poin, total_poin, tier_terklaim, role, qr_code').eq('id', customer.id).single();
    if (!error && data) { setCustomer(data); return data; }
    return null;
  }

  function resetScan() {
    setCustomer(null);
    setNominal('');
    setAutoClaim(null);
  }

  const handleCalcPress = (val) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (val === 'AC') {
      setCalcExp('');
      setCalcResult('');
    } else if (val === 'DEL') {
      setCalcExp(prev => prev.slice(0, -1));
    } else if (val === '=') {
      try {
        let evalExp = calcExp.replace(/x/g, '*').replace(/÷/g, '/').replace(/%/g, '/100');
        let res = eval(evalExp);
        if (res !== undefined && !isNaN(res)) {
          setCalcExp(res.toString());
          setCalcResult('');
        }
      } catch (_e) {}
    } else {
      const internalVal = val === ',' ? '.' : val;
      const isOp = ['÷', 'x', '-', '+', '%', '.'].includes(internalVal);
      const lastChar = calcExp.slice(-1);
      if (isOp && ['÷', 'x', '-', '+', '%', '.'].includes(lastChar)) {
        setCalcExp(prev => prev.slice(0, -1) + internalVal);
      } else {
        setCalcExp(prev => prev + internalVal);
      }
    }
  };

  const handleNumpadPress = (val) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (val === 'DEL') {
      setNominal((prev) => prev.slice(0, -1));
    } else if (val === '000') {
      if (nominal.length > 0 && nominal.length < 8) setNominal((prev) => prev + '000');
    } else {
      if (nominal.length < 10) setNominal((prev) => prev + val);
    }
  };

  async function handleCatatTransaksi() {
    const nominalValue = parseInt(nominal || '0', 10);
    if (!nominalValue || nominalValue <= 0) { Alert.alert('Nominal Kosong', 'Masukkan nominal belanja.'); return; }
    if (!kasirId) { Alert.alert('Sesi error', 'Silakan login ulang.'); return; }

    setSubmittingTx(true);
    try {
      const totalSebelum = toPoin(customer.total_poin ?? 0);
      const { error } = await supabase.rpc('catat_transaksi', { p_customer_id: customer.id, p_kasir_id: kasirId, p_nominal: nominalValue });

      if (error) { Alert.alert('Gagal mencatat transaksi', error.message); return; }

      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      const updated = await refreshCustomer();
      const poinDidapat = updated ? toPoin(updated.total_poin) - totalSebelum : 0;
      setNominal('');
      Alert.alert('Transaksi Berhasil!', `Customer mendapatkan ${formatPoin(poinDidapat)} poin tambahan.`);
    } finally {
      setSubmittingTx(false);
    }
  }

  function confirmClaim() {
    if (!autoClaim) return;
    Alert.alert(autoClaim.title, `Yakin memproses klaim ini untuk ${customer?.nama ?? 'member'}?`, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Ya, Klaim', onPress: () => processClaim(autoClaim) },
    ]);
  }

  async function processClaim(claim) {
    if (!claim || !customer) return;
    setProcessingClaim(true);
    try {
      if (claim.kind === 'poin') {
        const { error } = await supabase.rpc('klaim_poin_kecil', { p_customer_id: customer.id, p_reward_key: claim.key });
        if (error) { Alert.alert('Gagal klaim hadiah', error.message); return; }
        
        await supabase.from('transaksi').insert([{
          customer_id: customer.id,
          kasir_id: kasirId,
          nominal: 0,
          poin_didapat: -Math.abs(claim.poin),
          keterangan: claim.title 
        }]);

        await refreshCustomer();
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Klaim Sukses!', `${claim.nama} berhasil diklaim.`);
      } else {
        const { error } = await supabase.rpc('klaim_tier', {
          p_customer_id: customer.id,
          p_tier: claim.key
        });
        if (error) { Alert.alert('Gagal klaim tier', error.message); return; }
        
        await supabase.from('transaksi').insert([{
          customer_id: customer.id,
          kasir_id: kasirId,
          nominal: 0,
          poin_didapat: 0,
          keterangan: claim.title
        }]);

        await refreshCustomer();
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Klaim Sukses!', `Tier ${claim.nama} berhasil diklaim.`);
      }
      setAutoClaim(null);
    } finally {
      setProcessingClaim(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    await supabase.from('profiles').update({ sedang_shift: false }).eq('id', kasirId);
    const { error } = await supabase.auth.signOut();
    setLoggingOut(false);
    if (error) { Alert.alert('Gagal logout', error.message); return; }
    router.replace('/(auth)/login');
  }

  if (scanning) {
    const scanLineTranslateY = scanLineAnim.interpolate({ inputRange: [0, 1], outputRange: [-40, 260] });
    
    return (
      <View style={styles.cameraScreen}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={handleBarcodeScanned}
        />
        
        <View style={StyleSheet.absoluteFill}>
          <View style={styles.overlayTop} />
          <View style={styles.overlayMiddleRow}>
            <View style={styles.overlaySide} />
            <View style={styles.scannerCutout}>
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />
              
              <Animated.View style={[styles.scanLaser, { transform: [{ translateY: scanLineTranslateY }] }]}>
                <LinearGradient colors={['rgba(0,255,0,0)', 'rgba(0,255,0,0.5)', '#00FF00']} style={{flex: 1}} />
              </Animated.View>
            </View>
            <View style={styles.overlaySide} />
          </View>
          
          <View style={styles.overlayBottom}>
            <Text style={styles.scanHintText}>Arahkan QR Code ke dalam bingkai</Text>
            <View style={styles.scanControls}>
              <Pressable style={({pressed}) => [styles.actionCircleBtn, torch && styles.actionCircleActive, pressed && {opacity: 0.8}]} onPress={() => setTorch(!torch)}>
                <Flashlight size={24} color={torch ? "#3D1A0E" : "#FFF"} />
              </Pressable>
              <Pressable style={({pressed}) => [styles.actionCircleBtn, { backgroundColor: '#E56041', borderColor: '#E56041' }, pressed && {opacity: 0.8}]} onPress={() => { scanLock.current = false; setScanning(false); }}>
                <X size={28} color="#FFF" strokeWidth={2.5} />
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    );
  }

  if (showCalc) {
    return (
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFF5F0', zIndex: 10, opacity: calcAnim, transform: [{ translateY: calcAnim.interpolate({ inputRange:[0,1], outputRange:[height,0] }) }] }]}>
        <SafeAreaView style={{ flex: 1, justifyContent: 'flex-end' }}>
          <View style={styles.calcHeader}>
            <Pressable onPress={() => setShowCalc(false)} style={styles.calcBackBtn}>
              <ChevronLeft size={28} color="#3D1A0E" />
              <Text style={styles.calcBackText}>Kembali</Text>
            </Pressable>
          </View>

          <View style={styles.calcDisplay}>
            <Text style={styles.calcExpText} numberOfLines={1} adjustsFontSizeToFit>{formatCalcDisplay(calcExp) || '0'}</Text>
            <Text style={styles.calcResultText} numberOfLines={1} adjustsFontSizeToFit>{calcResult}</Text>
          </View>

          <View style={styles.calcKeypad}>
            {['AC', 'DEL', '%', '÷', '7', '8', '9', 'x', '4', '5', '6', '-', '1', '2', '3', '+', '000', '0', ',', '='].map((key, i) => {
              const isOp = ['÷', 'x', '-', '+', '='].includes(key);
              const isClear = ['AC', 'DEL'].includes(key);
              return (
                <Pressable key={i} style={({pressed}) => [styles.calcBtn, isOp && styles.calcBtnOp, isClear && styles.calcBtnClear, pressed && { opacity: 0.7 }]} onPress={() => handleCalcPress(key)}>
                  {key === 'DEL' ? <Delete size={24} color={isClear ? "#FFF" : "#3D1A0E"} /> : <Text style={[styles.calcBtnText, (isOp || isClear) && { color: '#FFF' }]}>{key}</Text>}
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      </Animated.View>
    );
  }

  if (!sedangShift) {
    return (
      <View style={[styles.flex, { backgroundColor: '#FFF8F1', justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
        <View style={[styles.badge, { backgroundColor: '#5A2A1A' }]}><Text style={styles.badgeText}>SISTEM TERKUNCI</Text></View>
        <Text style={[styles.title, { textAlign: 'center', marginBottom: 10 }]}>Halo, Kasir!</Text>
        <Text style={[styles.subtitle, { marginBottom: 40 }]}>Anda berada di dalam jam operasional. Silakan klik tombol di bawah untuk memulai shift kerja Anda.</Text>
        
        <AnimatedPressable style={[styles.primaryButton, { width: '100%', height: 70 }]} onPress={handleMulaiShift} disabled={startingShift}>
          {startingShift ? <ActivityIndicator color="#FFF" /> : (
            <>
              <Text style={{ fontSize: 24 }}>▶️</Text>
              <Text style={[styles.primaryButtonText, { fontSize: 18 }]}>MULAI SHIFT</Text>
            </>
          )}
        </AnimatedPressable>

        <Pressable style={{ marginTop: 30 }} onPress={handleLogout}>
          <Text style={{ color: '#E56041', fontWeight: '700' }}>Kembali ke Halaman Login</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#FFF8F1' }}>
      <View style={StyleSheet.absoluteFill}>
        <FloatingOrb color="#FFD5C2" size={width * 0.9} startX={-width * 0.2} startY={-height * 0.1} duration={12000} />
        <FloatingOrb color="#FFC4A8" size={width * 1.1} startX={width * 0.3} startY={height * 0.4} duration={15000} delay={2000} />
        <FloatingOrb color="#FFAA9B" size={width * 0.8} startX={-width * 0.1} startY={height * 0.7} duration={10000} delay={4000} />
      </View>

      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            
            <View style={styles.headerRow}>
              <View style={{ flex: 1 }} />
              <Pressable onPress={handleLogout} hitSlop={10} disabled={loggingOut} style={({ pressed }) => [styles.logoutChip, pressed && { opacity: 0.6 }]}>
                {loggingOut ? <ActivityIndicator size="small" color="#E56041" /> : <><LogOut size={16} color="#E56041" strokeWidth={2.5} /><Text style={styles.logoutChipText}>Akhiri Shift</Text></>}
              </Pressable>
            </View>

            <View style={styles.centerAlign}>
              <Animated.Image source={logo} style={[styles.headerLogo, { transform: [{ scale: logoScaleAnim }, { translateY: logoFloatAnim }] }]} resizeMode="contain" />
              <View style={[styles.badge, { backgroundColor: '#2E7D43' }]}><Text style={styles.badgeText}>BERTUGAS 🟢</Text></View>
              <Text style={styles.title}>Kasir Seblak Nyo-nyor</Text>
              <Text style={styles.subtitle}>Pilih menu kasir di bawah ini.</Text>
            </View>

            {!customer ? (
              <View style={styles.actionCard}>
                <View style={styles.scanIconCircle}><QrCode size={36} color="#E56041" strokeWidth={2} /></View>
                <Text style={styles.scanCardTitle}>Mode Transaksi</Text>
                <Text style={styles.scanCardNote}>Arahkan kamera ke kartu member pelanggan atau buka alat hitung kasir.</Text>
                
                <View style={styles.buttonGroup}>
                  <AnimatedPressable style={styles.primaryButton} onPress={openScanner} disabled={loadingCustomer}>
                    {loadingCustomer ? <ActivityIndicator color="#FFF" /> : <><QrCode size={18} color="#FFF" /><Text style={styles.primaryButtonText}>Buka Scanner QR</Text></>}
                  </AnimatedPressable>

                  <AnimatedPressable style={styles.secondaryButton} onPress={() => setShowCalc(true)}>
                    <Calculator size={18} color="#3D1A0E" />
                    <Text style={styles.secondaryButtonText}>Kalkulator Kasir</Text>
                  </AnimatedPressable>
                </View>
              </View>
            ) : (
              <Animated.View style={{ opacity: uiAnim, transform: [{ translateY: uiAnim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>
                <View style={styles.premiumCustomerCard}>
                  <View style={styles.custCardHeader}>
                    <LinearGradient colors={['#FF8C70', '#E56041']} style={styles.custAvatar}>
                      <Text style={styles.custAvatarText}>{getInitials(customer.nama)}</Text>
                    </LinearGradient>
                    <View style={styles.custInfoBox}>
                      <Text style={styles.customerName} numberOfLines={1}>{customer.nama}</Text>
                      {customer.no_hp && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                          <Phone size={12} color="#EADCD0" style={{ marginRight: 4 }} />
                          <Text style={styles.customerPhone}>{customer.no_hp}</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  
                  <View style={styles.statRow}>
                    <View style={styles.statBox}>
                      <Text style={styles.statValue}>{formatPoin(customer.poin)}</Text>
                      <Text style={styles.statLabel}>Poin saat ini</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statBox}>
                      <Text style={styles.statValue}>{formatPoin(customer.total_poin)}</Text>
                      <Text style={styles.statLabel}>Total poin</Text>
                    </View>
                  </View>
                </View>

                {autoClaim ? (
                  <View style={styles.glassCard}>
                    <View style={styles.autoClaimHeader}>
                      <Gift size={26} color="#E56041" />
                      <Text style={styles.autoClaimTitle}>Permintaan Klaim</Text>
                    </View>
                    <Text style={styles.cardNoteCenter}>Pelanggan ini menukarkan hadiah dari HP-nya:</Text>
                    
                    <LinearGradient colors={['#FFF', '#FFF5F0']} style={styles.autoClaimBox}>
                      <Text style={styles.autoClaimItemText}>{autoClaim.title}</Text>
                      {autoClaim.kind === 'poin' && (
                        <View style={styles.poinDeductBadge}>
                          <Text style={styles.poinDeductText}>-{formatPoin(autoClaim.poin)} Poin</Text>
                        </View>
                      )}
                    </LinearGradient>

                    <AnimatedPressable style={styles.primaryButton} onPress={confirmClaim} disabled={processingClaim}>
                      {processingClaim ? <ActivityIndicator color="#FFF" /> : <><CheckCircle size={20} color="#FFF" /><Text style={styles.primaryButtonText}>Konfirmasi & Berikan</Text></>}
                    </AnimatedPressable>
                  </View>
                ) : (
                  <View style={styles.glassCard}>
                    <Text style={styles.cardTitleCenter}>Catat Transaksi Belanja</Text>
                    <Text style={styles.cardNoteCenter}>Total belanja otomatis dikonversi jadi poin.</Text>
                    
                    <View style={styles.fakeInput}>
                      <Text style={[styles.fakeInputText, !nominal && { color: '#B89A87' }]}>{nominal ? formatRupiah(nominal) : 'Rp 0'}</Text>
                    </View>

                    <View style={styles.numpadContainer}>
                      {['1','2','3','4','5','6','7','8','9','000','0','DEL'].map((key) => (
                        <Pressable key={key} style={({pressed}) => [styles.numBtn, pressed && styles.numBtnPressed]} onPress={() => handleNumpadPress(key)}>
                          {key === 'DEL' ? <Delete size={28} color="#3D1A0E" strokeWidth={2.5} /> : <Text style={styles.numText}>{key}</Text>}
                        </Pressable>
                      ))}
                    </View>

                    <AnimatedPressable style={styles.primaryButton} onPress={handleCatatTransaksi} disabled={submittingTx}>
                      {submittingTx ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryButtonText}>Selesaikan Transaksi</Text>}
                    </AnimatedPressable>
                  </View>
                )}

                <Pressable style={({ pressed }) => [styles.ghostButton, pressed && { opacity: 0.5 }]} onPress={resetScan}>
                  <RefreshCw size={18} color="#E56041" strokeWidth={2.5} />
                  <Text style={styles.ghostButtonText}>Scan Pelanggan Lain</Text>
                </Pressable>
              </Animated.View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 24, paddingVertical: 16, paddingBottom: 50 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginBottom: 10 },
  logoutChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.7)', borderWidth: 1.5, borderColor: '#F2D7C2' },
  logoutChipText: { color: '#E56041', fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },
  centerAlign: { alignItems: 'center' },
  headerLogo: { width: 140, height: 140, marginBottom: -10 },
  badge: { backgroundColor: '#E56041', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 999, marginBottom: 16, shadowColor: '#E56041', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  badgeText: { color: '#FFF', fontSize: 11, fontWeight: '900', letterSpacing: 1.5 },
  title: { fontSize: 26, fontWeight: '900', color: '#3D1A0E', letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: '#8A5A45', marginTop: 4, marginBottom: 24, textAlign: 'center', fontWeight: '500' },
  actionCard: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 28, paddingHorizontal: 20, paddingVertical: 24, alignItems: 'center', borderWidth: 1, borderColor: '#FFF', shadowColor: '#5A2A1A', shadowOpacity: 0.08, shadowRadius: 15, shadowOffset: { width: 0, height: 8 }, elevation: 4, marginBottom: 20 },
  scanIconCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#FFF5F0', alignItems: 'center', justifyContent: 'center', marginBottom: 12, borderWidth: 1.5, borderColor: '#F2D7C2' },
  scanCardTitle: { fontSize: 18, fontWeight: '800', color: '#3D1A0E', textAlign: 'center' },
  scanCardNote: { fontSize: 13, color: '#8A5A45', textAlign: 'center', marginTop: 4, marginBottom: 20, lineHeight: 20, paddingHorizontal: 10 },
  buttonGroup: { width: '100%', gap: 12 },
  primaryButton: { backgroundColor: '#3D1A0E', borderRadius: 16, paddingVertical: 14, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, shadowColor: '#3D1A0E', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 4, width: '100%' },
  primaryButtonText: { color: '#FFF', fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
  secondaryButton: { backgroundColor: '#FFF1E6', borderRadius: 16, paddingVertical: 14, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, borderWidth: 1.5, borderColor: '#F2D7C2', width: '100%' },
  secondaryButtonText: { color: '#3D1A0E', fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
  premiumCustomerCard: { backgroundColor: '#B23A1F', borderRadius: 24, padding: 22, marginBottom: 16, shadowColor: '#7A1F0E', shadowOpacity: 0.3, shadowRadius: 15, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  custCardHeader: { flexDirection: 'row', alignItems: 'center' },
  custAvatar: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FF8C70' },
  custAvatarText: { color: '#FFF', fontSize: 24, fontWeight: '900' },
  custInfoBox: { flex: 1, marginLeft: 16 },
  customerName: { fontSize: 20, fontWeight: '800', color: '#FFF', marginBottom: 2 },
  customerPhone: { fontSize: 13, color: '#EADCD0', fontWeight: '600' },
  statRow: { flexDirection: 'row', alignItems: 'center', marginTop: 18, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 16, paddingVertical: 12 },
  statBox: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, height: 34, backgroundColor: 'rgba(255,255,255,0.3)' },
  statValue: { fontSize: 22, fontWeight: '900', color: '#FFF' },
  statLabel: { fontSize: 11, color: '#FFE3D6', marginTop: 2, fontWeight: '600', textTransform: 'uppercase' },
  glassCard: { backgroundColor: 'rgba(255, 255, 255, 0.9)', borderRadius: 28, padding: 24, marginBottom: 20, borderWidth: 1, borderColor: '#FFF', shadowColor: '#5A2A1A', shadowOpacity: 0.05, shadowRadius: 15, shadowOffset: { width: 0, height: 8 }, elevation: 4 },
  cardTitleCenter: { fontSize: 18, fontWeight: '800', color: '#3D1A0E', textAlign: 'center' },
  cardNoteCenter: { fontSize: 13, color: '#8A5A45', marginTop: 6, marginBottom: 20, textAlign: 'center', fontWeight: '500' },
  autoClaimHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 4 },
  autoClaimTitle: { fontSize: 20, fontWeight: '900', color: '#E56041' },
  autoClaimBox: { borderWidth: 1.5, borderColor: '#F2D7C2', borderRadius: 20, padding: 20, marginVertical: 10, alignItems: 'center', shadowColor: '#E56041', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  autoClaimItemText: { fontSize: 18, fontWeight: '800', color: '#3D1A0E', textAlign: 'center' },
  poinDeductBadge: { backgroundColor: '#E56041', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, marginTop: 12 },
  poinDeductText: { color: '#FFF', fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },
  fakeInput: { backgroundColor: '#FFF', borderRadius: 20, paddingHorizontal: 20, paddingVertical: 18, borderWidth: 2, borderColor: '#F2D7C2', marginBottom: 24, alignItems: 'center', shadowColor: '#5A2A1A', shadowOpacity: 0.02, shadowRadius: 5, shadowOffset: { width: 0, height: 3 } },
  fakeInputText: { fontSize: 28, fontWeight: '900', color: '#3D1A0E', letterSpacing: -0.5 },
  numpadContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 24, paddingHorizontal: 10 },
  numBtn: { width: '30%', aspectRatio: 2, justifyContent: 'center', alignItems: 'center', marginBottom: 15, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.5)' },
  numBtnPressed: { backgroundColor: '#F2D7C2' },
  numText: { fontSize: 26, fontWeight: '700', color: '#3D1A0E' },
  ghostButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: 20, borderWidth: 1.5, borderColor: '#F2D7C2' },
  ghostButtonText: { color: '#E56041', fontSize: 15, fontWeight: '800' },
  cameraScreen: { flex: 1, backgroundColor: '#000' },
  overlayTop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' },
  overlayBottom: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', alignItems: 'center', paddingTop: 30 },
  overlayMiddleRow: { flexDirection: 'row', height: 260 },
  overlaySide: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)' },
  scannerCutout: { width: 260, height: 260, backgroundColor: 'transparent', position: 'relative', overflow: 'hidden' },
  corner: { position: 'absolute', width: 40, height: 40, borderColor: '#FFF' },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 24 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 24 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 24 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 24 },
  scanLaser: { width: '100%', height: 40, position: 'absolute', top: -40 },
  scanHintText: { color: '#FFF', fontSize: 16, fontWeight: '700', textShadowColor: 'rgba(0,0,0,0.8)', textShadowRadius: 8, letterSpacing: 0.5 },
  scanControls: { flexDirection: 'row', gap: 30, marginTop: 40 },
  actionCircleBtn: { width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 2, borderColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
  actionCircleActive: { backgroundColor: '#FFF', borderColor: '#FFF' },
  calcHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 10 },
  calcBackBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(61, 26, 14, 0.1)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  calcBackText: { color: '#3D1A0E', fontSize: 15, fontWeight: '700', marginLeft: 4 },
  calcDisplay: { flex: 1, justifyContent: 'flex-end', alignItems: 'flex-end', paddingHorizontal: 30, paddingBottom: 20 },
  calcExpText: { color: '#3D1A0E', fontSize: 48, fontWeight: '900', letterSpacing: -1 },
  calcResultText: { color: '#E56041', fontSize: 24, fontWeight: '700', marginTop: 4 },
  calcKeypad: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#FFF', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 16, paddingBottom: Platform.OS === 'ios' ? 32 : 16, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 20, elevation: 10 },
  calcBtn: { width: '25%', height: 75, justifyContent: 'center', alignItems: 'center' },
  calcBtnText: { fontSize: 28, fontWeight: '700', color: '#3D1A0E' },
  calcBtnOp: { backgroundColor: '#E56041', borderRadius: 20, margin: 6, width: '21%', height: 63, shadowColor: '#E56041', shadowOpacity: 0.3, shadowRadius: 8, elevation: 3 },
  calcBtnClear: { backgroundColor: '#F2D7C2', borderRadius: 20, margin: 6, width: '21%', height: 63 },
});