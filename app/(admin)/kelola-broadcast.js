import React, { useState, useEffect, useRef } from 'react';
import { View, Text, FlatList, Pressable, Alert, StyleSheet, Animated, Easing, Dimensions, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Trash2, Radio } from 'lucide-react-native';
import { supabase } from '../../lib/supabase';

const { width, height } = Dimensions.get('window');

// Animasi Bola (Sama persis dengan halaman utama admin)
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

export default function KelolaBroadcastAdmin() {
  const [broadcasts, setBroadcasts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBroadcasts = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('notifikasi') 
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.log('Error fetch:', error);
    } else {
      // FIX: Logika nge-group notifikasi supaya cuma muncul 1 walaupun terkirim ke 100 orang
      const grouped = [];
      const seen = new Set();
      
      (data || []).forEach(item => {
        const key = `${item.title}-${item.deskripsi}`;
        if(!seen.has(key)) {
          seen.add(key);
          grouped.push(item);
        }
      });
      setBroadcasts(grouped);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchBroadcasts();
  }, []);

  const handleDelete = async (title, deskripsi) => {
    Alert.alert(
      "Hapus Broadcast",
      "Yakin mau hapus pengumuman ini? Pelanggan nggak akan bisa lihat lagi.",
      [
        { text: "Batal", style: "cancel" },
        { 
          text: "Hapus", 
          style: "destructive",
          onPress: async () => {
            // FIX: Hapus berdasarkan judul dan deskripsi biar bersih semua
            const { error } = await supabase
              .from('notifikasi')
              .delete()
              .match({ title: title, deskripsi: deskripsi });

            if (error) {
              Alert.alert("Gagal!", error.message);
            } else {
              Alert.alert("Sukses", "Broadcast berhasil ditarik dari semua pelanggan!");
              setBroadcasts((prev) => prev.filter((item) => item.title !== title || item.deskripsi !== deskripsi)); 
            }
          }
        }
      ]
    );
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.desc}>{item.deskripsi}</Text>
      
      <Pressable 
        style={({ pressed }) => [styles.deleteButton, pressed && { opacity: 0.7 }]} 
        onPress={() => handleDelete(item.title, item.deskripsi)}
      >
        <Trash2 size={16} color="#FFF" style={{ marginRight: 6 }} />
        <Text style={styles.deleteText}>Tarik dari Semua Pelanggan</Text>
      </Pressable>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#FFF5F0' }}>
      <View style={StyleSheet.absoluteFill}>
        <FloatingOrb color="#FFD5C2" size={width * 0.9} startX={-width * 0.2} startY={-height * 0.1} duration={12000} />
        <FloatingOrb color="#FFC4A8" size={width * 1.1} startX={width * 0.3} startY={height * 0.4} duration={15000} delay={2000} />
        <FloatingOrb color="#FFAA9B" size={width * 0.8} startX={-width * 0.1} startY={height * 0.7} duration={10000} delay={4000} />
      </View>

      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <LinearGradient colors={['#FF8C70', '#E56041']} style={styles.iconWrap}>
            <Radio size={34} color="#FFF" strokeWidth={2.5} />
          </LinearGradient>
          <Text style={styles.headerTitle}>Riwayat Broadcast</Text>
          <Text style={styles.headerSubtitle}>Pantau dan hapus pesan siaran yang sudah dikirim.</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#E56041" style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={broadcasts}
            keyExtractor={(item, index) => `${item.title}-${index}`}
            renderItem={renderItem}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Text style={styles.emptyText}>Belum ada riwayat broadcast.</Text>
              </View>
            }
          />
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', marginBottom: 10, marginTop: 20 },
  iconWrap: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', shadowColor: '#E56041', shadowOpacity: 0.4, shadowRadius: 15, shadowOffset: { width: 0, height: 6 }, elevation: 8, marginBottom: 16 },
  headerTitle: { fontSize: 28, fontWeight: '900', color: '#3D1A0E', letterSpacing: -0.5 },
  headerSubtitle: { fontSize: 14, color: '#8A5A45', textAlign: 'center', marginTop: 6, paddingHorizontal: 20 },
  
  listContainer: { padding: 24, paddingBottom: 120 },
  
  card: { backgroundColor: 'rgba(255, 255, 255, 0.9)', padding: 20, marginBottom: 16, borderRadius: 20, borderWidth: 1, borderColor: '#FFF', shadowColor: '#5A2A1A', shadowOpacity: 0.08, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 5 },
  title: { fontWeight: '900', fontSize: 18, color: '#3D1A0E', marginBottom: 6 },
  desc: { color: '#8A5A45', fontSize: 14, lineHeight: 22, marginBottom: 16 },
  
  deleteButton: { flexDirection: 'row', backgroundColor: '#e11d48', paddingVertical: 14, borderRadius: 14, alignItems: 'center', justifyContent: 'center', shadowColor: '#e11d48', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  deleteText: { color: 'white', fontWeight: '800', fontSize: 14 },
  
  emptyWrap: { alignItems: 'center', marginTop: 40 },
  emptyText: { textAlign: 'center', color: '#8A5A45', fontSize: 15, fontWeight: '600' }
});