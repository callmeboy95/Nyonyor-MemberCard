import { useContext } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import QRCode from 'react-native-qrcode-svg';

import { formatPoin } from '../../lib/format';
import LoyaltyBubbleBackground from '../../components/LoyaltyBubbleBackground';
import { NotifContext } from '../../components/NotifContext';

export default function KlaimQrScreen() {
  const router = useRouter();
  const { tipe, nama, poin, rewardKey, tierKey } = useLocalSearchParams();
  
  // FIX: Ambil data langsung dari Otak Global, 0 Detik Delay!
  const { profile } = useContext(NotifContext) || { profile: null };

  const isTier = tipe === 'tier';
  const badgeText = isTier
    ? `Tier yang dipilih: ${nama}`
    : `Hadiah yang dipilih: ${nama}${poin ? ` (${formatPoin(poin)} poin)` : ''}`;

  const claimKey = isTier ? tierKey : rewardKey;
  const qrPayload = profile?.qr_code && claimKey
    ? `KLAIM|${tipe}|${claimKey}|${profile.qr_code}`
    : '';

  return (
    <View style={styles.root}>
      <LoyaltyBubbleBackground bubbleCount={40} particleCount={30} sparkleCount={18} />
      <SafeAreaView style={styles.safe}>
        <View style={styles.topBar}>
          <Pressable
            style={({ pressed }) => [styles.backBtn, pressed && styles.backBtnPressed]}
            onPress={() => router.back()}
          >
            <ChevronLeft size={24} color="#FFFFFF" strokeWidth={2.4} />
          </Pressable>
          <Text style={styles.topTitle}>Klaim Hadiah</Text>
          <View style={styles.backBtnFlat} />
        </View>

        <View style={styles.center}>
          {!profile ? (
            <>
              <ActivityIndicator size="large" color="#FF8080" />
              <Text style={styles.loadingText}>Memuat QR code…</Text>
            </>
          ) : (
            <>
              <View style={styles.selectionBadge}>
                <Text style={styles.selectionBadgeText}>{badgeText}</Text>
              </View>

              <View style={styles.qrCard}>
                {qrPayload ? (
                  <View style={styles.qrWrap}>
                    <QRCode
                      value={qrPayload}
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
                Tunjukkan QR ini ke kasir untuk diproses otomatis
              </Text>
            </>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1A0000' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)' },
  backBtnPressed: { backgroundColor: 'rgba(255,255,255,0.2)' },
  backBtnFlat: { width: 40 },
  topTitle: { fontSize: 18, fontWeight: '900', color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.4)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },
  
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 20 },
  loadingText: { color: 'rgba(255,200,180,0.8)', fontSize: 14, fontWeight: '700', marginTop: 12 },
  errorText: { color: '#FF8080', fontSize: 14, textAlign: 'center' },
  
  selectionBadge: { backgroundColor: 'rgba(255,215,0,0.15)', borderRadius: 16, paddingHorizontal: 18, paddingVertical: 12, maxWidth: 320, borderWidth: 1, borderColor: 'rgba(255,215,0,0.5)' },
  selectionBadgeText: { color: '#FFD700', fontSize: 15, fontWeight: '900', textAlign: 'center', letterSpacing: 0.2 },
  
  qrCard: { backgroundColor: 'rgba(60,0,0,0.7)', borderRadius: 28, paddingVertical: 28, paddingHorizontal: 28, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,80,80,0.25)', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 5 },
  qrWrap: { padding: 12, backgroundColor: '#FFFFFF', borderRadius: 16 },
  noQrText: { color: 'rgba(255,200,180,0.8)', fontSize: 14, textAlign: 'center', paddingVertical: 40, maxWidth: 200 },
  
  customerName: { fontSize: 22, fontWeight: '900', color: '#FFFFFF', marginTop: 20, textShadowColor: 'rgba(255,80,80,0.5)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 },
  qrCode: { fontSize: 13, fontWeight: '700', color: 'rgba(255,200,180,0.7)', letterSpacing: 1, marginTop: 4 },
  hint: { fontSize: 13, color: 'rgba(255,200,180,0.75)', textAlign: 'center', maxWidth: 280, lineHeight: 19 },
});