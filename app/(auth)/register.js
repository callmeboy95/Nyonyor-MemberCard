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
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons'; 

import { supabase } from '../../lib/supabase';
import { normalizePhone } from '../../lib/phone';

const logo = require('../../assets/images/logo.png');
const { width, height } = Dimensions.get('window');

const CLOUDFLARE_SITE_KEY = '0x4AAAAAADt-TP5PqCGgptoP';

const turnstileHtml = (siteKey) => `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <script src="https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onloadTurnstileCallback" async defer></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body {
        width: 100%; height: 100%;
        display: flex; justify-content: center; align-items: center;
        background: transparent; overflow: hidden;
      }
      .cf-turnstile iframe { border-radius: 8px; }
    </style>
  </head>
  <body>
    <div id="turnstile-widget"></div>
    <script>
      let widgetId = null;

      function onloadTurnstileCallback() {
        widgetId = window.turnstile.render('#turnstile-widget', {
          sitekey: '${siteKey}',
          callback: onSuccess,
          'error-callback': onError,
          'expired-callback': onExpired,
          theme: 'dark',
          size: 'flexible'
        });
      }

      function onSuccess(token) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'success', token }));
      }

      function onError(code) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'error', code: String(code) }));
      }

      function onExpired() {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'expired' }));
        // Auto-reset on expiration
        if (widgetId !== null) {
          window.turnstile.reset(widgetId);
        }
      }

      // Listen for reset command from React Native
      window.addEventListener('message', function(event) {
        try {
          const data = JSON.parse(event.data);
          if (data.action === 'reset' && widgetId !== null) {
            window.turnstile.reset(widgetId);
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'reset_complete' }));
          }
        } catch (e) {
          // Ignore parsing errors
        }
      });

      document.addEventListener('message', function(event) {
        try {
          const data = JSON.parse(event.data);
          if (data.action === 'reset' && widgetId !== null) {
            window.turnstile.reset(widgetId);
            window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'reset_complete' }));
          }
        } catch (e) {
          // Ignore parsing errors
        }
      });
    </script>
  </body>
</html>`;


function generateLoyaltyQrCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let token = '';
  for (let i = 0; i < 10; i++) {
    token += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `SBLK-${Date.now().toString(36).toUpperCase()}-${token}`;
}

// ==========================================
// ANIMASI SPICY HEAT (JARING & BULET BOLONG, 70 PARTIKEL)
// ==========================================
const FloatingParticle = () => {
  const translateY = useRef(new Animated.Value(height + 100)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const particleTypes = [
    { name: 'radio-button-unchecked', color: 'rgba(250, 204, 21, 0.4)' }, // Kuning terang (bolong)
    { name: 'panorama-fish-eye', color: 'rgba(249, 115, 22, 0.4)' },       // Oranye (bolong)
    { name: 'grain', color: 'rgba(250, 204, 21, 0.5)' },                   // JARING-JARING (Grain)
    { name: 'whatshot', color: 'rgba(239, 68, 68, 0.4)' },                 // Merah nyala
    { name: 'local-fire-department', color: 'rgba(249, 115, 22, 0.4)' },   // Oranye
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
// HALAMAN REGISTER
// ==========================================
export default function RegisterScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState(null);
  const [, setCaptchaReady] = useState(false);
  const webviewRef = useRef(null);

  // Reset Turnstile widget
  const resetCaptcha = () => {
    setCaptchaToken(null);
    setCaptchaReady(false);
    if (webviewRef.current) {
      webviewRef.current.postMessage(JSON.stringify({ action: 'reset' }));
    }
  };

  async function handleRegister() {
    const trimmedName = name.trim();
    const trimmedPhone = normalizePhone(phone);
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedPhone || !trimmedEmail || !password) {
      Alert.alert('Lengkapi data', 'Semua kolom wajib diisi.');
      return;
    }

    if (!captchaToken) {
      Alert.alert('Verifikasi CAPTCHA', 'Silakan centang kotak verifikasi keamanan terlebih dahulu.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      Alert.alert('Format Email Salah', 'Pastikan Anda memasukkan format email yang valid (contoh: nama@gmail.com).');
      return;
    }

    const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d).{8,}$/;
    if (!passwordRegex.test(password)) {
      Alert.alert('Password Lemah', 'Password minimal 8 karakter dan wajib mengandung kombinasi huruf dan angka.');
      return;
    }

    setLoading(true);
    const tokenToUse = captchaToken;

    try {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          captchaToken: tokenToUse,  // ✅ Token Turnstile ke Supabase
          data: { name: trimmedName, phone: trimmedPhone },
        },
      });

      if (error) {
        Alert.alert('Pendaftaran gagal', error.message);
        resetCaptcha(); // Reset untuk coba lagi
        return;
      }

      const userId = data.user?.id;
      if (!userId) {
        Alert.alert('Pendaftaran gagal', 'Terjadi kesalahan pada sistem, coba lagi nanti.');
        resetCaptcha();
        return;
      }

      const { error: profileError } = await supabase.from('profiles').insert({
        id: userId,
        nama: trimmedName,
        no_hp: trimmedPhone,
        role: 'customer',
        qr_code: generateLoyaltyQrCode(),
      });

      if (profileError) {
        Alert.alert('Gagal menyimpan profil', profileError.message);
        resetCaptcha();
        return;
      }

      Alert.alert('Sukses!', 'Akun berhasil dibuat. Silakan login.');
      router.replace('/(auth)/login');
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
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            
            <View style={styles.brandBlock}>
              <FloatingLogo />
              <Text style={styles.brandTitle}>GABUNG MEMBER</Text>
              <Text style={styles.brandSubtitle}>Daftar gratis, kumpulkan poin tiap mampir.</Text>
            </View>

            <View style={styles.glassCard}>
              <Text style={styles.heading}>Buat Akun</Text>
              <Text style={styles.subheading}>Kami simpan datamu untuk catatan poin loyalitas.</Text>

              <View style={styles.field}>
                <Text style={styles.label}>NAMA LENGKAP</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Contoh: Dewi Lestari"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  autoCapitalize="words"
                  value={name}
                  onChangeText={setName}
                  editable={!loading}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>NOMOR HP / WHATSAPP</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Contoh: 081234567890"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                  editable={!loading}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>EMAIL AKTIF</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Contoh: nama@gmail.com"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                  editable={!loading}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>PASSWORD</Text>
                <View style={styles.passwordWrap}>
                  <TextInput
                    style={[styles.input, styles.inputWithIcon]}
                    placeholder="Min. 8 karakter (Huruf & Angka)"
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

              {/* ✅ CAPTCHA Cloudflare Turnstile — user klik untuk verifikasi */}
              <View style={styles.captchaContainer}>
                <WebView
                  ref={webviewRef}
                  source={{ html: turnstileHtml(CLOUDFLARE_SITE_KEY), baseUrl: 'https://seblaknyonyor.id' }}
                  onMessage={(event) => {
                    try {
                      const msg = JSON.parse(event.nativeEvent.data);
                      if (msg.type === 'success') {
                        setCaptchaToken(msg.token);
                        setCaptchaReady(true);
                      } else if (msg.type === 'error') {
                        setCaptchaToken(null);
                        setCaptchaReady(false);
                      } else if (msg.type === 'expired') {
                        setCaptchaToken(null);
                        setCaptchaReady(false);
                      } else if (msg.type === 'reset_complete') {
                        setCaptchaReady(false);
                      }
                    } catch (_e) {
                      setCaptchaToken(null);
                      setCaptchaReady(false);
                    }
                  }}
                  style={styles.webview}
                  scrollEnabled={false}
                  bounces={false}
                  javaScriptEnabled={true}
                  domStorageEnabled={true}
                  originWhitelist={['*']}
                  androidLayerType="software"
                  javaScriptCanOpenWindowsAutomatically={true}
                  allowFileAccess={true}
                  allowFileAccessFromFileURLs={true}
                  mixedContentMode="always"
                />
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  (pressed || loading) && styles.primaryButtonPressed,
                ]}
                onPress={handleRegister}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.primaryButtonText}>DAFTAR SEKARANG</Text>}
              </Pressable>

              <View style={styles.footerRow}>
                <Text style={styles.footerText}>Sudah punya akun? </Text>
                <Link href="/(auth)/login" replace style={styles.footerLink}>Masuk di sini</Link>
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
  logoContainer: {
    width: 100, height: 100, backgroundColor: '#FFFFFF', borderRadius: 50,
    padding: 0, justifyContent: 'center', alignItems: 'center', marginBottom: 16,
    borderWidth: 4, borderColor: 'rgba(255,255,255,0.4)', shadowColor: '#FFFFFF',
    shadowOpacity: 0.4, shadowRadius: 30, shadowOffset: { width: 0, height: 0 },
    elevation: 15, overflow: 'hidden',
  },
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
  passwordHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, paddingHorizontal: 4 },
  passwordWrap: { position: 'relative', justifyContent: 'center' },
  inputWithIcon: { paddingRight: 50, fontSize: 14 },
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
  footerText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },
  footerLink: { color: '#FFFFFF', fontSize: 14, fontWeight: '900', textDecorationLine: 'underline', textDecorationColor: 'rgba(255,255,255,0.5)' },
  
  captchaContainer: {
    height: 70,
    width: '100%',
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  copyright: { textAlign: 'center', color: 'rgba(255,255,255,0.6)', fontSize: 10, fontWeight: '900', letterSpacing: 1, marginTop: 24 }
});