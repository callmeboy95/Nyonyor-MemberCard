import { useRouter } from 'expo-router'; // FIX: Hapus useFocusEffect
import { ChevronLeft } from 'lucide-react-native';
import QRCode from 'react-native-qrcode-svg';
import { useContext } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import LoyaltyBubbleBackground from '../../components/LoyaltyBubbleBackground';
import { NotifContext } from '../../components/NotifContext'; // FIX: Panggil Otak Global

export default function QrCodeScreen() {
  const router = useRouter();
  
  // FIX: Ambil data profile secara Instan, bebas lemot!
  const { profile } = useContext(NotifContext) || { profile: null };

  return (
    <View style={styles.root}>
      <LoyaltyBubbleBackground bubbleCount={40} particleCount={30} sparkleCount={18} />
      <SafeAreaView style={styles.safe}>
      <View style={styles.topBar}>
        <Pressable
          style={({ pressed }) => [styles.backBtn, pressed && styles.backBtnPressed]}
          onPress={() => router.push('/(tabs)')}
        >
          <ChevronLeft size={24} color="#FFFFFF" strokeWidth={2.4} />
        </Pressable>
        <Text style={styles.topTitle}>QR Code Saya</Text>
        <View style={styles.backBtn} />
      </View>

      <View style={styles.center}>
        {!profile ? (
          <>
            <ActivityIndicator size="large" color="#B33F2C" />
            <Text style={styles.loadingText}>Memuat QR code…</Text>
          </>
        ) : (
          <>
            <View style={styles.qrCard}>
              {profile?.qr_code ? (
                <View style={styles.qrWrap}>
                  <QRCode
                    value={profile.qr_code}
                    size={230}
                    color="#3D1A0E"
                    backgroundColor="#FFFFFF"
                  />
                </View>
              ) : (
                <Text style={styles.noQrText}>
                  QR code belum tersedia. Hubungi admin.
                </Text>
              )}

              <Text style={styles.customerName} numberOfLines={1}>
                {profile?.nama ?? 'Member Seblak'}
              </Text>
              {profile?.qr_code ? (
                <Text style={styles.qrCode}>{profile.qr_code}</Text>
              ) : null}
            </View>

            <Text style={styles.hint}>
              Tunjukkan QR ini ke kasir saat transaksi atau klaim hadiah
            </Text>
          </>
        )}
      </View>
    </SafeAreaView>
    </View>
  );
}

// Desain Claude tidak disentuh sama sekali!
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1A0000' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnPressed: { backgroundColor: 'rgba(255,255,255,0.1)' },
  topTitle: { fontSize: 17, fontWeight: '800', color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.4)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 20,
  },
  loadingText: { color: 'rgba(255,200,180,0.8)', fontSize: 14, fontWeight: '600', marginTop: 12 },
  errorText: { color: '#FF8080', fontSize: 14, textAlign: 'center' },

  qrCard: {
    backgroundColor: 'rgba(60,0,0,0.7)',
    borderRadius: 28,
    paddingVertical: 28,
    paddingHorizontal: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,80,80,0.25)',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5,
  },
  qrWrap: {
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
  },
  noQrText: {
    color: 'rgba(255,200,180,0.8)',
    fontSize: 14,
    textAlign: 'center',
    paddingVertical: 40,
    maxWidth: 200,
  },
  customerName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 20,
    textShadowColor: 'rgba(255,80,80,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  qrCode: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,200,180,0.7)',
    letterSpacing: 1,
    marginTop: 4,
  },
  hint: {
    fontSize: 13,
    color: 'rgba(255,200,180,0.75)',
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 19,
  },
});