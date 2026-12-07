import { useState, useRef, useEffect } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, Animated, Easing, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Eye, EyeOff, UserPlus, ChevronLeft } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../lib/supabase';

const { width, height } = Dimensions.get('window');
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-zA-Z])(?=.*\d).{8,}$/;
const FUNCTION_URL = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/create-user`;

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

const GlowingAvatar = () => {
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 1500, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 1500, easing: Easing.in(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, [pulseAnim]);

  const scale = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] });
  const opacity = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] });

  return (
    <View style={styles.avatarContainer}>
      <Animated.View style={[styles.avatarPulse, { transform: [{ scale }], opacity }]} />
      <LinearGradient colors={['#E25E43', '#B23A1F']} style={styles.avatarCircleWrapper}>
        <UserPlus size={40} color="#FFF" strokeWidth={2.5} />
      </LinearGradient>
      <View style={styles.roleBadge}>
        <Text style={styles.roleBadgeText}>AKSES KASIR</Text>
      </View>
    </View>
  );
};

function AnimatedPressable({ style, onPress, disabled, children, ...rest }) {
  const anim = useRef(new Animated.Value(0)).current;
  const handlePressIn = () => Animated.spring(anim, { toValue: 1, useNativeDriver: true, speed: 60, bounciness: 4 }).start();
  const handlePressOut = () => Animated.spring(anim, { toValue: 0, useNativeDriver: true, speed: 60, bounciness: 4 }).start();
  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.96] });
  const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.8] });

  return (
    <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut} disabled={disabled} {...rest}>
      <Animated.View style={[style, { transform: [{ scale }], opacity }]}>{children}</Animated.View>
    </Pressable>
  );
}

export default function TambahUserScreen() {
  const router = useRouter();
  const [nama, setNama] = useState('');
  const [noHp, setNoHp] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 400, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [fadeAnim]);

  function resetForm() { setNama(''); setNoHp(''); setEmail(''); setPassword(''); }

  async function handleSubmit() {
    const trimmedNama = nama.trim();
    const trimmedNoHp = noHp.trim();
    const trimmedEmail = email.trim();

    if (!trimmedNama || !trimmedNoHp || !trimmedEmail || !password) {
      return Alert.alert('Lengkapi data', 'Semua kolom wajib diisi.');
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      return Alert.alert('Email tidak valid', 'Masukkan format email yang benar.');
    }
    if (!PASSWORD_REGEX.test(password)) {
      return Alert.alert('Password Lemah', 'Password minimal 8 karakter dan wajib mengandung kombinasi huruf dan angka.');
    }

    setLoading(true); setSuccessMsg('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { Alert.alert('Sesi berakhir', 'Silakan login ulang.'); router.replace('/(auth)/login'); return; }

      const res = await fetch(FUNCTION_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        // Role dipatenkan sebagai 'kasir' di sini
        body: JSON.stringify({ nama: trimmedNama, no_hp: trimmedNoHp, email: trimmedEmail, password, role: 'kasir' }),
      });

      const result = await res.json().catch(() => ({}));
      if (!res.ok) { return Alert.alert('Gagal membuat akun', result?.error ?? 'Terjadi kesalahan.'); }

      setSuccessMsg(`Akun Kasir "${trimmedNama}" berhasil dibuat.`);
      resetForm();
    } catch (err) { Alert.alert('Gagal terhubung', err?.message ?? 'Periksa koneksi.'); } finally { setLoading(false); }
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#FFF5F0' }}>
      
      <View style={StyleSheet.absoluteFill}>
        <FloatingOrb color="#FFD5C2" size={width * 0.9} startX={-width * 0.2} startY={-height * 0.1} duration={12000} />
        <FloatingOrb color="#FFC4A8" size={width * 1.1} startX={width * 0.3} startY={height * 0.4} duration={15000} delay={2000} />
        <FloatingOrb color="#FFAA9B" size={width * 0.8} startX={-width * 0.1} startY={height * 0.7} duration={10000} delay={4000} />
      </View>

      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Animated.View style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: fadeAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }}>
            <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              
              <View style={styles.headerRow}>
                <Pressable onPress={() => router.back()} hitSlop={12} style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.6 }]}>
                  <ChevronLeft size={22} color="#E25E43" />
                  <Text style={styles.back}>Kembali</Text>
                </Pressable>
              </View>
              <Text style={styles.title}>Akun Kasir Baru</Text>
              <Text style={styles.subtitle}>Tambahkan akun kasir baru untuk melayani pelanggan Seblak Nyo-Nyor.</Text>

              {successMsg ? (
                <View style={styles.successBox}>
                  <Text style={styles.successText}>{successMsg}</Text>
                </View>
              ) : null}

              <View style={styles.card}>
                
                <GlowingAvatar />

                <View style={styles.divider} />

                <View style={styles.field}>
                  <Text style={styles.label}>Nama Lengkap</Text>
                  <TextInput style={styles.input} placeholder="Contoh: Budi Santoso" placeholderTextColor="#B89A87" autoCapitalize="words" value={nama} onChangeText={setNama} editable={!loading} />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>No. WhatsApp</Text>
                  <TextInput style={styles.input} placeholder="08xxxxxxxxxx" placeholderTextColor="#B89A87" keyboardType="phone-pad" value={noHp} onChangeText={setNoHp} editable={!loading} />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Email Staf</Text>
                  <TextInput style={styles.input} placeholder="nama@email.com" placeholderTextColor="#B89A87" autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} editable={!loading} />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Buat Password</Text>
                  <View style={styles.passwordWrap}>
                    <TextInput style={[styles.input, styles.inputWithIcon]} placeholder="Min. 8 karakter (huruf & angka)" placeholderTextColor="#B89A87" secureTextEntry={!showPassword} autoCapitalize="none" value={password} onChangeText={setPassword} editable={!loading} />
                    <Pressable style={styles.eyeButton} onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
                      {showPassword ? <EyeOff size={20} color="#8A5A45" /> : <Eye size={20} color="#8A5A45" />}
                    </Pressable>
                  </View>
                </View>

                <AnimatedPressable style={styles.primaryButton} onPress={handleSubmit} disabled={loading}>
                  {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryButtonText}>Simpan Akun Kasir</Text>}
                </AnimatedPressable>
              </View>

            </ScrollView>
          </Animated.View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 24, paddingVertical: 20, paddingBottom: 50 },
  headerRow: { flexDirection: 'row', marginBottom: 20 },
  backBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.7)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#F2D7C2' },
  back: { color: '#E25E43', fontSize: 14, fontWeight: '800', marginLeft: 4, letterSpacing: 0.5 },
  title: { fontSize: 34, fontWeight: '900', color: '#3D1A0E', letterSpacing: -1 },
  subtitle: { fontSize: 15, color: '#8A5A45', marginTop: 8, marginBottom: 24, lineHeight: 22 },
  successBox: { backgroundColor: '#EAF6EC', borderColor: '#BBE0C2', borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 20 },
  successText: { color: '#2E7D43', fontSize: 14, fontWeight: '700' },
  card: { backgroundColor: 'rgba(255, 255, 255, 0.85)', borderRadius: 36, padding: 24, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.9)', shadowColor: '#5A2A1A', shadowOpacity: 0.08, shadowRadius: 30, shadowOffset: { width: 0, height: 15 }, elevation: 5 },
  avatarContainer: { alignItems: 'center', marginBottom: 12, marginTop: -40, position: 'relative', zIndex: 10, elevation: 10 },
  avatarPulse: { position: 'absolute', top: 0, width: 90, height: 90, borderRadius: 45, backgroundColor: '#E25E43', zIndex: 1, elevation: 1 },
  avatarCircleWrapper: { width: 90, height: 90, borderRadius: 45, justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: '#FFFFFF', shadowColor: '#E25E43', shadowOpacity: 0.4, shadowRadius: 15, shadowOffset: { width: 0, height: 8 }, elevation: 8, zIndex: 2 },
  roleBadge: { backgroundColor: '#3D1A0E', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 20, marginTop: -14, borderWidth: 2, borderColor: '#FFF', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 5, shadowOffset: {width: 0, height: 2}, elevation: 10, zIndex: 3 },
  roleBadgeText: { fontSize: 11, fontWeight: 'bold', color: '#FFFFFF', textTransform: 'uppercase', letterSpacing: 1 },
  divider: { height: 1, backgroundColor: 'rgba(226, 94, 67, 0.15)', marginVertical: 24 },
  field: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '800', color: '#5A2A1A', marginBottom: 8, marginLeft: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { backgroundColor: 'rgba(255, 255, 255, 0.9)', borderRadius: 18, paddingHorizontal: 18, paddingVertical: Platform.OS === 'ios' ? 18 : 16, fontSize: 15, color: '#3D1A0E', borderWidth: 1.5, borderColor: '#F2D7C2' },
  passwordWrap: { position: 'relative', justifyContent: 'center' },
  inputWithIcon: { paddingRight: 48 },
  eyeButton: { position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' },
  primaryButton: { backgroundColor: '#3D1A0E', borderRadius: 20, paddingVertical: 20, alignItems: 'center', marginTop: 16, shadowColor: '#3D1A0E', shadowOpacity: 0.3, shadowRadius: 15, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  primaryButtonText: { color: '#FFF', fontSize: 16, fontWeight: '900', letterSpacing: 1, textTransform: 'uppercase' },
});