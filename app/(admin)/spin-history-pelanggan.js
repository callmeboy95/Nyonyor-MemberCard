import { useState, useEffect, useRef } from 'react';
import {
  View, Text, Pressable, StyleSheet,
  FlatList, ActivityIndicator, Animated, Easing, Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { ChevronLeft, Award, Star, RotateCcw } from 'lucide-react-native';

const { width, height } = Dimensions.get('window');

// --- BACKGROUND ANIMASI (ORB) ---
const FloatingOrb = ({ color, size, startX, startY, duration, delay = 0 }) => {
  const animX = useRef(new Animated.Value(0)).current;
  const animY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(animX, { toValue: 120, duration: duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(animY, { toValue: -80, duration: duration * 1.2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(animX, { toValue: 0, duration: duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(animY, { toValue: 0, duration: duration * 1.2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    ])).start();
  }, [animX, animY, duration, delay]);

  return <Animated.View style={{ position: 'absolute', left: startX, top: startY, width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: 0.45, transform: [{ translateX: animX }, { translateY: animY }] }} />;
};

// --- FORMAT TANGGAL ---
const fmtWaktu = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const bln = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  return `${d.getDate()} ${bln[d.getMonth()]} ${d.getFullYear()} • ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
};

export default function SpinHistoryPelanggan() {
  const router = useRouter();
  const { userId, nama } = useLocalSearchParams();

  const [history, setHistory]   = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    if (!userId) return;
    const fetch = async () => {
      const { data } = await supabase
        .from('spin_history')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (data) setHistory(data);
      setLoading(false);
    };
    fetch();
  }, [userId]);

  const totalSpin      = history.length;
  const totalPoinSpin  = history.reduce((s, h) => s + Number(h.poin_dapat || 0), 0);
  const totalMenang    = history.filter(h => Number(h.poin_dapat) > 0).length;
  const totalCoba      = history.filter(h => Number(h.poin_dapat) === 0).length;

  const renderItem = ({ item }) => {
    const dapat = Number(item.poin_dapat || 0);
    const menang = dapat > 0;
    const isFinal = item.is_final;

    // --- DESAIN ICON BARU: SOFT, BUNDAR & PREMIUM ---
    const iconBg = isFinal ? '#FFF3E0' : menang ? '#E8F5E9' : '#FFEBEE';
    const iconColor = isFinal ? '#F57C00' : menang ? '#2E7D32' : '#D32F2F';
    const IconComponent = isFinal ? Award : menang ? Star : RotateCcw;

    return (
      <View style={st.cardItem}>
        <View style={[st.iconBox, { backgroundColor: iconBg }]}>
          <IconComponent color={iconColor} size={24} strokeWidth={2.5} />
        </View>
        
        <View style={st.itemBody}>
          <Text style={st.itemTitle} numberOfLines={1}>
            {isFinal ? 'Jackpot Spin!' : menang ? item.label : 'Coba Lagi'}
          </Text>
          <Text style={st.itemTime}>{fmtWaktu(item.created_at)}</Text>
          <View style={st.spinNumBadge}>
            <Text style={st.spinNumTxt}>Spin ke-{item.spin_num}</Text>
          </View>
        </View>

        <View style={st.itemRight}>
          <Text style={[st.itemPoin, isFinal || menang ? st.itemPoinWin : st.itemPoinLose]}>
            {menang ? `+${dapat.toFixed(2)}` : '0 Poin'}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={st.root}>
      <View style={StyleSheet.absoluteFill}>
        <FloatingOrb color="#FFD5C2" size={width * 0.9} startX={-width * 0.2} startY={-height * 0.1} duration={12000} />
        <FloatingOrb color="#FFC4A8" size={width * 1.1} startX={width * 0.3} startY={height * 0.4} duration={15000} delay={2000} />
        <FloatingOrb color="#FFAA9B" size={width * 0.8} startX={-width * 0.1} startY={height * 0.7} duration={10000} delay={4000} />
      </View>

      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <View style={st.header}>
          <Pressable onPress={() => router.back()} style={st.backBtn}>
            <ChevronLeft size={26} color="#3D1A0E" strokeWidth={2.5} />
          </Pressable>
          <View style={st.headerMid}>
            <Text style={st.headerTitle}>History Spin</Text>
            <Text style={st.headerSub} numberOfLines={1}>{nama || 'Pelanggan'}</Text>
          </View>
          <View style={{ width: 44 }} />
        </View>

        <View style={st.summaryContainer}>
          <LinearGradient colors={['#C62828', '#8E0000']} style={st.summaryCard}>
            <View style={st.summaryRow}>
              <View style={st.summaryItem}>
                <Text style={st.summaryVal}>{totalSpin}</Text>
                <Text style={st.summaryLbl}>Total Spin</Text>
              </View>
              <View style={st.sumDiv} />
              <View style={st.summaryItem}>
                <Text style={[st.summaryVal, { color: '#FFD700' }]}>{totalPoinSpin.toFixed(2)}</Text>
                <Text style={st.summaryLbl}>Poin Didapat</Text>
              </View>
              <View style={st.sumDiv} />
              <View style={st.summaryItem}>
                <Text style={[st.summaryVal, { color: '#88FF88' }]}>{totalMenang}</Text>
                <Text style={st.summaryLbl}>Menang</Text>
              </View>
              <View style={st.sumDiv} />
              <View style={st.summaryItem}>
                <Text style={[st.summaryVal, { color: '#FFB8B8' }]}>{totalCoba}</Text>
                <Text style={st.summaryLbl}>Zonk</Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        <View style={st.listWrapper}>
          {loading ? (
            <View style={st.loadBox}>
              <ActivityIndicator size="large" color="#E56041" />
              <Text style={st.loadTxt}>Menarik data putaran...</Text>
            </View>
          ) : history.length === 0 ? (
            <View style={st.emptyBox}>
              <View style={st.emptyIconWrap}>
                <Text style={st.emptyEmoji}>🎡</Text>
              </View>
              <Text style={st.emptyTxt}>Belum Ada Riwayat</Text>
              <Text style={st.emptyHint}>Pelanggan ini belum pernah memutar roda spin keberuntungan.</Text>
            </View>
          ) : (
            <FlatList
              data={history}
              keyExtractor={(item) => item.id}
              renderItem={renderItem}
              contentContainerStyle={st.list}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>

      </SafeAreaView>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFF5F0' },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 10, paddingBottom: 16 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(61,26,14,0.08)', justifyContent: 'center', alignItems: 'center' },
  headerMid: { alignItems: 'center', flex: 1, paddingHorizontal: 8 },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#3D1A0E', letterSpacing: -0.5 },
  headerSub: { fontSize: 13, color: '#E56041', fontWeight: '800', marginTop: 2, textTransform: 'capitalize' },

  summaryContainer: { paddingHorizontal: 20, marginBottom: 16 },
  summaryCard: { borderRadius: 24, padding: 20, shadowColor: '#900000', shadowOpacity: 0.35, shadowRadius: 15, shadowOffset: { width: 0, height: 8 }, elevation: 8 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryVal: { fontSize: 22, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5 },
  summaryLbl: { fontSize: 10, color: '#FFE0D0', fontWeight: '800', marginTop: 6, textAlign: 'center', textTransform: 'uppercase' },
  sumDiv: { width: 1, height: 36, backgroundColor: 'rgba(255,255,255,0.2)' },

  listWrapper: { flex: 1 },
  loadBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingBottom: 100 },
  loadTxt: { color: '#E56041', fontSize: 14, fontWeight: '700' },

  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, paddingBottom: 100 },
  emptyIconWrap: { width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center', marginBottom: 20, borderWidth: 3, borderColor: '#F2D7C2', shadowColor: '#E56041', shadowOpacity: 0.15, shadowRadius: 12, elevation: 6 },
  emptyEmoji: { fontSize: 58, textShadowColor: 'rgba(0,0,0,0.15)', textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 8 },
  emptyTxt: { fontSize: 20, fontWeight: '900', color: '#3D1A0E', marginBottom: 8 },
  emptyHint: { fontSize: 14, color: '#8A5A45', textAlign: 'center', lineHeight: 22, fontWeight: '500' },

  list: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 40 },

  cardItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#F2D7C2', shadowColor: '#5A2A1A', shadowOpacity: 0.04, shadowRadius: 6, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  
  // --- DESAIN BOX ICON BARU ---
  iconBox: { 
    width: 50, height: 50, 
    borderRadius: 25, // Lingkaran Sempurna
    justifyContent: 'center', alignItems: 'center', 
    marginRight: 16, 
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)' // Efek border tipis minimalis
  },
  
  itemBody: { flex: 1, justifyContent: 'center' },
  itemTitle: { fontSize: 16, fontWeight: '800', color: '#3D1A0E', marginBottom: 4 },
  itemTime: { fontSize: 12, color: '#8A5A45', fontWeight: '600', marginBottom: 6 },
  spinNumBadge: { alignSelf: 'flex-start', backgroundColor: '#FFF5F0', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: '#F2D7C2' },
  spinNumTxt: { fontSize: 10, color: '#E56041', fontWeight: '800' },
  
  itemRight: { alignItems: 'flex-end', marginLeft: 10 },
  itemPoin: { fontSize: 16, fontWeight: '900' },
  itemPoinWin: { color: '#2E7D43' },
  itemPoinLose: { color: '#B89A87' },
});