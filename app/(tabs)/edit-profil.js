import { useState, useContext, useEffect } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ChevronLeft, Save } from 'lucide-react-native';
import { supabase } from '../../lib/supabase';

import LoyaltyBubbleBackground from '../../components/LoyaltyBubbleBackground';
import { NotifContext } from '../../components/NotifContext';

export default function EditProfilScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  
  const { profile, setProfile } = useContext(NotifContext) || { profile: null };
  
  const [nama, setNama] = useState('');
  const [noHp, setNoHp] = useState('');

  useEffect(() => {
    if (profile) {
      setNama(profile.nama || '');
      setNoHp(profile.no_hp || '');
    }
  }, [profile]);

  async function handleSimpan() {
    if (!nama) { Alert.alert("Error", "Nama tidak boleh kosong!"); return; }
    if (!profile?.id) { Alert.alert("Error", "Sesi tidak ditemukan, harap login ulang."); return; }
    
    setLoading(true);
    try {
      const { error } = await supabase.from('profiles').update({ nama: nama, no_hp: noHp }).eq('id', profile.id);
      if (error) throw error;
      
      if (setProfile) setProfile({ ...profile, nama, no_hp: noHp });

      Alert.alert("Sukses", "Profil berhasil diperbarui!");
      router.replace('/(tabs)/profil'); 
    } catch (error) {
      Alert.alert("Gagal", error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.root}>
      <LoyaltyBubbleBackground bubbleCount={20} particleCount={15} sparkleCount={10} />
      <SafeAreaView style={styles.safe}>
        <View style={styles.topBar}>
          <Pressable style={({pressed}) => [styles.backBtn, pressed && styles.backBtnPressed]} onPress={() => router.replace('/(tabs)/profil')}>
            <ChevronLeft size={24} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.topTitle}>Edit Profil</Text>
          {/* FIX: Ganti tombol palsu dengan View kosong ukuran sama, biar buletannya musnah! */}
          <View style={{ width: 40 }} /> 
        </View>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.content}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nama Lengkap</Text>
            <TextInput style={styles.input} value={nama} onChangeText={setNama} placeholder="Masukkan nama..." placeholderTextColor="rgba(255,200,180,0.5)" />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Nomor WhatsApp</Text>
            <TextInput style={styles.input} value={noHp} onChangeText={setNoHp} placeholder="08xxxxxxxxxx" placeholderTextColor="rgba(255,200,180,0.5)" keyboardType="phone-pad" />
          </View>

          <Pressable style={({pressed}) => [styles.saveBtn, pressed && {opacity: 0.8}]} onPress={handleSimpan} disabled={loading}>
            {loading ? <ActivityIndicator color="#FFF" /> : (
              <>
                <Save size={20} color="#FFF" />
                <Text style={styles.saveBtnText}>Simpan Perubahan</Text>
              </>
            )}
          </Pressable>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1A0000' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  backBtn: { width: 40, height: 40, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  backBtnPressed: { backgroundColor: 'rgba(255,255,255,0.2)' },
  topTitle: { fontSize: 18, fontWeight: '900', color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.4)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },
  content: { padding: 24 },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '800', color: 'rgba(255,200,180,0.8)', marginBottom: 8, marginLeft: 4 },
  input: { backgroundColor: 'rgba(60,0,0,0.7)', borderWidth: 1, borderColor: 'rgba(255,80,80,0.2)', borderRadius: 16, padding: 16, fontSize: 16, color: '#FFFFFF', shadowColor: '#000', shadowOpacity: 0.1, elevation: 2 },
  saveBtn: { flexDirection: 'row', backgroundColor: '#B23A1F', padding: 18, borderRadius: 16, alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 20, shadowColor: '#B23A1F', shadowOpacity: 0.3, shadowRadius: 10, elevation: 5 },
  saveBtnText: { color: '#FFF', fontSize: 16, fontWeight: '900' }
});