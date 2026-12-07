import { useState, useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Animated,
  Dimensions,
  Easing,
  RefreshControl,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons'; 
import { supabase } from '../../lib/supabase';

const logo = require('../../assets/images/logo.png');
const { width, height } = Dimensions.get('window');

const PASSWORD_REGEX = /^(?=.*[a-zA-Z])(?=.*\d).{8,}$/;

// ==========================================
// ANIMASI SPICY HEAT (70 Partikel, Bulat Bolong, Jaring)
// ==========================================
const FloatingParticle = () => {
  const translateY = useRef(new Animated.Value(height + 100)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const particleTypes = [
    { name: 'radio-button-unchecked', color: 'rgba(250, 204, 21, 0.4)' }, 
    { name: 'panorama-fish-eye', color: 'rgba(249, 115, 22, 0.4)' },       
    { name: 'grain', color: 'rgba(250, 204, 21, 0.5)' },                   
    { name: 'whatshot', color: 'rgba(239, 68, 68, 0.4)' },                 
    { name: 'local-fire-department', color: 'rgba(249, 115, 22, 0.4)' },   
  ];

  const typeIndex = Math.floor(Math.random() * particleTypes.length);
  const particle = particleTypes[typeIndex];
  
  const size = Math.random() * 32 + 16;
  const startX = Math.random() * width;
  const duration = Math.random() * 12000 + 8000;
  const delay = Math.random() * 15000; 
  const drift = (Math.random() - 0.5) * 300; 

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(translateY, { toValue: -150, duration: duration, easing: Easing.linear, useNativeDriver: true }),
          Animated.timing(translateX, { toValue: drift, duration: duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(rotate, { toValue: 1, duration: duration, easing: Easing.linear, useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(opacity, { toValue: Math.random() * 0.5 + 0.3, duration: duration * 0.2, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: Math.random() * 0.5 + 0.3, duration: duration * 0.6, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0, duration: duration * 0.2, useNativeDriver: true }),
          ]),
        ]),
        Animated.timing(translateY, { toValue: height + 100, duration: 0, useNativeDriver: true }),
        Animated.timing(translateX, { toValue: 0, duration: 0, useNativeDriver: true })
      ])
    ).start();
  }, [delay, duration, opacity, rotate, translateY, translateX, drift]);

  const spin = rotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '1080deg'], 
  });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: startX,
        opacity: opacity,
        transform: [{ translateY }, { translateX }, { rotate: spin }],
      }}
    >
      <MaterialIcons name={particle.name} size={size} color={particle.color} />
    </Animated.View>
  );
};

const SpicyHeatBackground = () => {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: 70 }).map((_, i) => (
        <FloatingParticle key={i} />
      ))}
    </View>
  );
};

// ==========================================
// ANIMASI LOGO MELAYANG
// ==========================================
const FloatingLogo = () => {
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -12, duration: 3000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 3000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, [floatAnim]);

  return (
    <Animated.View style={[styles.logoContainer, { transform: [{ translateY: floatAnim }] }]}>
      <Image source={logo} style={styles.brandLogo} resizeMode="contain" />
    </Animated.View>
  );
};

// ==========================================
// HALAMAN VERIFIKASI OTP
// ==========================================
export default function VerifikasiOtpScreen() {
  const router = useRouter();
  const { email } = useLocalSearchParams();

  const [otp, setOtp] = useState('');
  const otpInputRef = useRef(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // ==========================================
  // FITUR REFRESH
  // ==========================================
  const onRefresh = () => {
    setRefreshing(true);
    setOtp('');
    setPassword('');
    setConfirmPassword('');
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  async function handleSubmit() {
    if (!email) {
      Alert.alert('Sesi Tidak Valid', 'Email tidak ditemukan. Silakan ulangi proses lupa password.');
      return;
    }

    if (!otp || otp.length !== 6) {
      Alert.alert('Kode OTP Tidak Valid', 'Masukkan 6 digit kode OTP yang dikirim ke email Anda.');
      return;
    }

    if (!password || !confirmPassword) {
      Alert.alert('Data Tidak Lengkap', 'Silakan isi password baru dan konfirmasinya.');
      return;
    }

    if (!PASSWORD_REGEX.test(password)) {
      Alert.alert(
        'Password Lemah',
        'Password minimal 8 karakter dan wajib mengandung kombinasi huruf dan angka.'
      );
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Password Tidak Cocok', 'Konfirmasi password harus sama dengan password baru.');
      return;
    }

    setLoading(true);

    try {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'recovery',
      });

      if (verifyError) {
        const message = /expired/i.test(verifyError.message)
          ? 'Kode OTP sudah kedaluwarsa. Silakan minta kode baru.'
          : 'Kode OTP salah atau sudah tidak berlaku. Periksa kembali kode Anda.';
        Alert.alert('Verifikasi Gagal', message);
        return;
      }

      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        Alert.alert('Gagal Mengubah Password', updateError.message);
        return;
      }

      Alert.alert('Password berhasil diubah!', 'Silakan login menggunakan password baru Anda.', [
        { text: 'OK', onPress: () => router.replace('/(auth)/login') },
      ]);
    } catch (_error) {
      Alert.alert('Terjadi Kesalahan', 'Gagal memproses permintaan Anda. Periksa koneksi internet.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <LinearGradient
      colors={['#be123c', '#991b1b', '#450a0a']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      locations={[0, 0.4, 1]} 
      style={styles.container}
    >
      <SpicyHeatBackground />

      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView 
            contentContainerStyle={styles.scroll} 
            keyboardShouldPersistTaps="handled" 
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FFFFFF" colors={['#e11d48']} />
            }
          >
            
            <View style={styles.brandBlock}>
              <FloatingLogo />
              <Text style={styles.brandTitle}>SEBLAK NYO-NYOR</Text>
              <Text style={styles.brandSubtitle}>Verifikasi Keamanan</Text>
            </View>

            <View style={styles.glassCard}>
              <Text style={styles.heading}>Verifikasi OTP</Text>
              <Text style={styles.subheading}>Masukkan kode OTP yang dikirim ke email di bawah, lalu buat password baru.</Text>

              <View style={styles.field}>
                <Text style={styles.label}>EMAIL TERDAFTAR</Text>
                <View style={styles.emailBox}>
                  <Text style={styles.emailText}>{email || '-'}</Text>
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>KODE OTP (6 DIGIT)</Text>
                <TextInput
                  ref={otpInputRef}
                  style={styles.otpInput}
                  placeholder="000000"
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  keyboardType="number-pad"
                  maxLength={6}
                  autoFocus
                  multiline={false}         
                  scrollEnabled={false}     
                  value={otp}
                  onChangeText={(text) => {
                    const digits = text.replace(/[^0-9]/g, '');
                    setOtp(digits);
                    if (digits.length === 0) {
                      requestAnimationFrame(() => {
                        otpInputRef.current?.setNativeProps({
                          selection: { start: 0, end: 0 },
                        });
                      });
                    }
                  }}
                  onSelectionChange={() => {
                    if (otp.length === 0) {
                      otpInputRef.current?.setNativeProps({
                        selection: { start: 0, end: 0 },
                      });
                    }
                  }}
                  onFocus={() => {
                    if (otp.length === 0) {
                      requestAnimationFrame(() => {
                        otpInputRef.current?.setNativeProps({
                          selection: { start: 0, end: 0 },
                        });
                      });
                    }
                  }}
                  editable={!loading}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>PASSWORD BARU</Text>
                <View style={styles.passwordWrap}>
                  <TextInput
                    style={[styles.input, styles.inputWithIcon]}
                    placeholder="Min. 8 karakter"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    value={password}
                    onChangeText={setPassword}
                    editable={!loading}
                  />
                  <Pressable style={styles.eyeButton} onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
                    <MaterialIcons name={showPassword ? "visibility-off" : "visibility"} size={22} color="rgba(255,255,255,0.6)" />
                  </Pressable>
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>KONFIRMASI PASSWORD</Text>
                <View style={styles.passwordWrap}>
                  <TextInput
                    style={[styles.input, styles.inputWithIcon]}
                    placeholder="Ulangi password baru"
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    secureTextEntry={!showConfirmPassword}
                    autoCapitalize="none"
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    editable={!loading}
                  />
                  <Pressable style={styles.eyeButton} onPress={() => setShowConfirmPassword((v) => !v)} hitSlop={8}>
                    <MaterialIcons name={showConfirmPassword ? "visibility-off" : "visibility"} size={22} color="rgba(255,255,255,0.6)" />
                  </Pressable>
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  (pressed || loading) && styles.primaryButtonPressed,
                ]}
                onPress={handleSubmit}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryButtonText}>SIMPAN PASSWORD</Text>}
              </Pressable>

              <View style={styles.footerRow}>
                <Pressable onPress={() => router.replace('/(auth)/lupa-password')}>
                  <Text style={styles.footerLink}>Belum menerima kode? Kirim ulang</Text>
                </Pressable>
              </View>
            </View>
            
            <Text style={styles.copyright}>© Seblak Nyo-Nyor since 2020</Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 40,
    justifyContent: 'center',
  },
  
  brandBlock: { alignItems: 'center', marginBottom: 32 },
  
  // Bulatan background logo diperkecil jadi 100x100
  logoContainer: {
    width: 100, height: 100, backgroundColor: '#FFFFFF', borderRadius: 50,
    padding: 0, justifyContent: 'center', alignItems: 'center', marginBottom: 16,
    borderWidth: 4, borderColor: 'rgba(255,255,255,0.4)', shadowColor: '#FFFFFF',
    shadowOpacity: 0.4, shadowRadius: 30, shadowOffset: { width: 0, height: 0 },
    elevation: 15, overflow: 'hidden',
  },
  
  // Gambar logo diperbesar/zoom pakai scale: 1.35 biar nggak tenggelam
  brandLogo: { 
    width: '100%', 
    height: '100%',
    transform: [{ scale: 1.35 }] 
  },
  
  brandTitle: {
    fontSize: 24, fontWeight: '900', color: '#FFFFFF', textTransform: 'uppercase',
    letterSpacing: -0.5, textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8, resizeMode: 'cover',
  },
  brandSubtitle: { 
    fontSize: 14, fontWeight: '700', color: '#FFFFFF', fontStyle: 'italic', marginTop: 4,
    letterSpacing: 0.5, textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },

  glassCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.25)', borderRadius: 40, padding: 32, 
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  heading: { 
    fontSize: 30, fontWeight: '800', color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 8,
  },
  subheading: { 
    fontSize: 14, fontWeight: '500', color: 'rgba(255,255,255,0.9)', marginTop: 8, 
    marginBottom: 24, lineHeight: 22, textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
  },

  field: { marginBottom: 20 },
  label: { 
    fontSize: 12, fontWeight: '900', color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase', 
    letterSpacing: 1.5, marginBottom: 8, marginLeft: 4, textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
  },
  
  input: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)', borderRadius: 16, paddingHorizontal: 20,
    paddingVertical: Platform.OS === 'ios' ? 18 : 14, fontSize: 15, color: '#FFFFFF',
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  
  emailBox: { 
    backgroundColor: 'rgba(0, 0, 0, 0.5)', 
    borderRadius: 16, 
    paddingHorizontal: 20,
    paddingVertical: Platform.OS === 'ios' ? 18 : 14,
    borderWidth: 1, 
    borderColor: 'rgba(255, 255, 255, 0.1)' 
  },
  emailText: { fontSize: 15, color: 'rgba(255,255,255,0.7)', fontWeight: '700' },
  
  otpInput: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    color: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: Platform.OS === 'ios' ? 18 : 14,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 2,
    textAlign: 'center',
  },

  passwordWrap: { position: 'relative', justifyContent: 'center' },
  inputWithIcon: { paddingRight: 50, fontSize: 13 },
  eyeButton: { position: 'absolute', right: 16, top: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' },
  
  primaryButton: {
    backgroundColor: '#e11d48', borderRadius: 16, paddingVertical: 18, alignItems: 'center',
    marginTop: 8, borderBottomWidth: 4, borderBottomColor: '#7f1d1d',
  },
  primaryButtonPressed: { backgroundColor: '#be123c', borderBottomWidth: 0, transform: [{ translateY: 4 }] },
  primaryButtonText: { 
    color: '#FFFFFF', fontSize: 18, fontWeight: '900', letterSpacing: 2,
    textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4, 
  },
  
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  footerLink: { color: '#FFFFFF', fontSize: 14, fontWeight: '900', textDecorationLine: 'underline', textDecorationColor: 'rgba(255,255,255,0.5)' },
  
  copyright: { textAlign: 'center', color: 'rgba(255,255,255,0.6)', fontSize: 10, fontWeight: '900', letterSpacing: 1, marginTop: 24 }
});