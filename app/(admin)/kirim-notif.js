import { useState, useRef, useEffect } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, Image, Animated, Easing, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Megaphone, ImagePlus, X, Send } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../../lib/supabase';

const { width, height } = Dimensions.get('window');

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

export default function KirimNotifScreen() {
  const [judul, setJudul] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [fotoUri, setFotoUri] = useState(null);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Ditolak', 'Butuh izin galeri untuk upload gambar promo.');
      
      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.3,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setFotoUri(`data:image/jpeg;base64,${result.assets[0].base64}`);
      }
    } catch (error) { console.log("Error picker:", error); }
  };

  const handleKirimNotif = async () => {
    if (!judul.trim() || !deskripsi.trim()) return Alert.alert('Gagal', 'Judul dan deskripsi wajib diisi!');
    setLoading(true); setSuccessMsg('');

    try {
      const { data: customers, error: errCust } = await supabase.from('profiles').select('id').eq('role', 'customer');
      if (errCust) throw errCust;
      if (!customers || customers.length === 0) throw new Error("Tidak ada pelanggan untuk dikirimkan notif.");

      const payload = customers.map(cust => ({ customer_id: cust.id, title: judul, deskripsi: deskripsi, foto: fotoUri }));

      const { error: errInsert } = await supabase.from('notifikasi').insert(payload);
      if (errInsert) throw errInsert;

      setSuccessMsg(`Notifikasi berhasil dikirim ke ${customers.length} pelanggan! 🚀`);
      setJudul(''); setDeskripsi(''); setFotoUri(null);
      setTimeout(() => setSuccessMsg(''), 4000);

    } catch (error) { Alert.alert('Terjadi Kesalahan', error.message); } finally { setLoading(false); }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#FFF5F0' }}>
      <View style={StyleSheet.absoluteFill}>
        {/* FIX: Ditambah bola ketiga biar persis kaya dashboard utama admin */}
        <FloatingOrb color="#FFD5C2" size={width * 0.9} startX={-width * 0.2} startY={-height * 0.1} duration={12000} />
        <FloatingOrb color="#FFC4A8" size={width * 1.1} startX={width * 0.3} startY={height * 0.4} duration={15000} delay={2000} />
        <FloatingOrb color="#FFAA9B" size={width * 0.8} startX={-width * 0.1} startY={height * 0.7} duration={10000} delay={4000} />
      </View>

      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            
            <View style={styles.header}>
              <LinearGradient colors={['#FF8C70', '#E56041']} style={styles.iconWrap}>
                <Megaphone size={34} color="#FFF" strokeWidth={2.5} style={{ marginLeft: 2 }} />
              </LinearGradient>
              <Text style={styles.title}>Broadcast Notif</Text>
              <Text style={styles.subtitle}>Kirim info promo atau pengumuman ke seluruh pelanggan secara real-time.</Text>
            </View>

            {successMsg ? (
              <View style={styles.successBox}>
                <Text style={styles.successText}>{successMsg}</Text>
              </View>
            ) : null}

            <View style={styles.card}>
              <Text style={styles.label}>Foto Banner (Opsional)</Text>
              <Pressable onPress={pickImage} style={styles.imagePicker}>
                {fotoUri ? (
                  <View style={{ width: '100%', height: '100%' }}>
                    <Image source={{ uri: fotoUri }} style={styles.previewImage} />
                    <Pressable onPress={() => setFotoUri(null)} style={styles.removeImageBtn}>
                      <X size={18} color="#FFF" />
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.placeholderWrap}>
                    <ImagePlus size={32} color="#E56041" />
                    <Text style={styles.placeholderText}>Tap untuk upload foto promo</Text>
                    <Text style={styles.placeholderHint}>Rekomendasi ukuran: 16:9</Text>
                  </View>
                )}
              </Pressable>

              <View style={styles.field}>
                <Text style={styles.label}>Judul Notifikasi</Text>
                <TextInput style={styles.input} placeholder="Cth: Promo Gila Seblak Nyo-Nyor! 🔥" placeholderTextColor="#B89A87" value={judul} onChangeText={setJudul} editable={!loading} />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Deskripsi Pesan</Text>
                <TextInput style={[styles.input, styles.textArea]} placeholder="Ketik isi pesan promo di sini..." placeholderTextColor="#B89A87" multiline numberOfLines={4} textAlignVertical="top" value={deskripsi} onChangeText={setDeskripsi} editable={!loading} />
              </View>

              <Pressable style={({pressed}) => [styles.primaryButton, (loading || pressed) && { opacity: 0.8 }]} onPress={handleKirimNotif} disabled={loading}>
                {loading ? <ActivityIndicator color="#FFF" /> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Send size={20} color="#FFF" /><Text style={styles.primaryButtonText}>Kirim Sekarang</Text></View>}
              </Pressable>
            </View>

          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 24, paddingVertical: 20, paddingBottom: 120 },
  header: { alignItems: 'center', marginBottom: 24 },
  iconWrap: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', shadowColor: '#E56041', shadowOpacity: 0.4, shadowRadius: 15, shadowOffset: { width: 0, height: 6 }, elevation: 8, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '900', color: '#3D1A0E', letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: '#8A5A45', textAlign: 'center', marginTop: 6, lineHeight: 20, paddingHorizontal: 10 },
  successBox: { backgroundColor: '#EAF6EC', borderColor: '#BBE0C2', borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 20 },
  successText: { color: '#2E7D43', fontSize: 14, fontWeight: '700', textAlign: 'center' },
  card: { backgroundColor: 'rgba(255, 255, 255, 0.85)', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#FFF', shadowColor: '#5A2A1A', shadowOpacity: 0.08, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 5 },
  imagePicker: { height: 160, backgroundColor: '#F9EFE6', borderRadius: 16, borderWidth: 1.5, borderColor: '#EADCD0', borderStyle: 'dashed', overflow: 'hidden', marginBottom: 20 },
  previewImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  removeImageBtn: { position: 'absolute', top: 10, right: 10, backgroundColor: 'rgba(0,0,0,0.6)', padding: 6, borderRadius: 16 },
  placeholderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  placeholderText: { fontSize: 14, fontWeight: '700', color: '#3D1A0E', marginTop: 12 },
  placeholderHint: { fontSize: 12, color: '#8A5A45', marginTop: 4 },
  field: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '800', color: '#5A2A1A', marginBottom: 8, marginLeft: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { backgroundColor: 'rgba(255, 255, 255, 0.9)', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: '#3D1A0E', borderWidth: 1, borderColor: '#F2D7C2' },
  textArea: { height: 100 },
  primaryButton: { backgroundColor: '#E56041', borderRadius: 18, paddingVertical: 18, alignItems: 'center', justifyContent: 'center', marginTop: 10, shadowColor: '#E56041', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  primaryButtonText: { color: '#FFF', fontSize: 16, fontWeight: '900', letterSpacing: 0.5 },
});