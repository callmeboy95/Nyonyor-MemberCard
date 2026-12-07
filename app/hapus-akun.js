import { useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, AlertTriangle, XCircle } from 'lucide-react-native';
import { useRouter } from 'expo-router';

import { supabase } from '../lib/supabase';

const FUNCTION_URL = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/delete-account`;
const CONFIRM_WORD = 'HAPUS';

const KONSEKUENSI = [
  'Semua poin dan total poin akan terhapus permanen.',
  'Seluruh riwayat transaksi dan klaim akan hilang.',
  'Akun tidak bisa dipulihkan setelah dihapus.',
  'Proses berlaku langsung dan tidak bisa dibatalkan.',
];

export default function HapusAkun() {
  const router = useRouter();
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);

  const isConfirmed = confirmText === CONFIRM_WORD;

  async function handleHapusAkun() {
    if (!isConfirmed || loading) return;

    Alert.alert(
      'Hapus Akun Permanen',
      'Tindakan ini tidak bisa dibatalkan. Apakah kamu yakin ingin menghapus akunmu sekarang?',
      [
        { text: 'Batal', style: 'cancel' },
        { text: 'Ya, Hapus', style: 'destructive', onPress: prosesHapusAkun },
      ],
    );
  }

  async function prosesHapusAkun() {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        Alert.alert('Sesi berakhir', 'Silakan login ulang.');
        router.replace('/(auth)/login');
        return;
      }

      const res = await fetch(FUNCTION_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
      });

      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        Alert.alert('Gagal menghapus akun', result?.error ?? 'Terjadi kesalahan. Coba lagi nanti.');
        return;
      }

      await supabase.auth.signOut();
      router.replace('/(auth)/login');
    } catch (err) {
      Alert.alert('Gagal terhubung', err?.message ?? 'Periksa koneksi internetmu.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={() => router.replace('/(tabs)')} style={styles.backBtn}>
          <ChevronLeft size={26} color="#3D1A0E" strokeWidth={2.5} />
        </Pressable>
        <Text style={styles.headerTitle}>Hapus Akun</Text>
        <View style={{ width: 44 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.warningIconWrap}>
            <AlertTriangle size={48} color="#B23A1F" strokeWidth={2} />
          </View>

          <Text style={styles.title}>Hapus Akun Secara Permanen</Text>
          <Text style={styles.subtitle}>
            Mohon baca dengan saksama sebelum melanjutkan. Menghapus akun akan menyebabkan hal-hal berikut:
          </Text>

          <View style={styles.consequenceCard}>
            {KONSEKUENSI.map((item, index) => (
              <View key={index} style={styles.consequenceRow}>
                <XCircle size={18} color="#B23A1F" style={{ marginTop: 1 }} />
                <Text style={styles.consequenceText}>{item}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.confirmLabel}>
            Ketik <Text style={styles.confirmWord}>{CONFIRM_WORD}</Text> untuk mengonfirmasi bahwa kamu memahami dan menyetujui penghapusan akun ini.
          </Text>
          <TextInput
            style={styles.input}
            placeholder={CONFIRM_WORD}
            placeholderTextColor="#D8B9A6"
            autoCapitalize="characters"
            autoCorrect={false}
            value={confirmText}
            onChangeText={setConfirmText}
            editable={!loading}
          />

          <Pressable
            style={[styles.deleteButton, !isConfirmed && styles.deleteButtonDisabled]}
            onPress={handleHapusAkun}
            disabled={!isConfirmed || loading}
          >
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.deleteButtonText}>Hapus Akun Saya</Text>}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFF8F1' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16 },
  backBtn: { width: 44, height: 44, backgroundColor: '#FFF', borderRadius: 14, alignItems: 'center', justifyContent: 'center', shadowColor: '#3D1A0E', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#3D1A0E' },
  content: { padding: 24, paddingBottom: 50 },

  warningIconWrap: { alignSelf: 'center', width: 88, height: 88, borderRadius: 44, backgroundColor: '#FBE4DC', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  title: { fontSize: 22, fontWeight: '900', color: '#3D1A0E', textAlign: 'center', marginBottom: 10 },
  subtitle: { fontSize: 14, color: '#8A5A45', textAlign: 'center', lineHeight: 22, fontWeight: '500', marginBottom: 24, paddingHorizontal: 8 },

  consequenceCard: { backgroundColor: '#FFF', borderRadius: 20, padding: 20, marginBottom: 28, borderWidth: 1.5, borderColor: '#F0B8A6' },
  consequenceRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 14, gap: 10 },
  consequenceText: { flex: 1, fontSize: 14, color: '#5A2A1A', lineHeight: 20, fontWeight: '600' },

  confirmLabel: { fontSize: 14, color: '#5A2A1A', lineHeight: 22, fontWeight: '600', marginBottom: 12 },
  confirmWord: { fontWeight: '900', color: '#B23A1F' },
  input: {
    backgroundColor: '#FFF', borderRadius: 14, paddingHorizontal: 18, paddingVertical: 16,
    fontSize: 16, fontWeight: '800', color: '#3D1A0E', letterSpacing: 2, textAlign: 'center',
    borderWidth: 2, borderColor: '#F2D7C2', marginBottom: 24,
  },

  deleteButton: { backgroundColor: '#B23A1F', borderRadius: 16, paddingVertical: 18, alignItems: 'center', shadowColor: '#B23A1F', shadowOpacity: 0.3, shadowRadius: 10, elevation: 4 },
  deleteButtonDisabled: { backgroundColor: '#E8D4C8', shadowOpacity: 0 },
  deleteButtonText: { color: '#FFF', fontSize: 16, fontWeight: '900', letterSpacing: 0.5 },
});