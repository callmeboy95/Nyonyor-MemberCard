import { useCallback, useState, useMemo, useEffect, useRef } from 'react';
import { 
  ActivityIndicator, 
  SectionList, 
  StyleSheet, 
  Text, 
  View, 
  Pressable, 
  Platform, 
  Animated, 
  Easing,
  RefreshControl,
  ScrollView,
  Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { History, Calendar, X, TrendingUp, TrendingDown } from 'lucide-react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

import { supabase } from '../../lib/supabase';
import { formatPoin } from '../../lib/format';
import AppHeader from '../../components/AppHeader';
import LoyaltyBubbleBackground from '../../components/LoyaltyBubbleBackground';

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function formatRupiah(value) {
  const n = Number(value) || 0;
  return 'Rp ' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function formatJam(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function groupTransactionsByDate(transactions) {
  const grouped = {};
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  transactions.forEach(t => {
    const d = new Date(t.created_at);
    let dateLabel = `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
    
    if (d.toDateString() === today.toDateString()) {
      dateLabel = 'Hari Ini';
    } else if (d.toDateString() === yesterday.toDateString()) {
      dateLabel = 'Kemarin';
    }

    if (!grouped[dateLabel]) {
      grouped[dateLabel] = [];
    }
    grouped[dateLabel].push(t);
  });

  return Object.keys(grouped).map(date => ({
    title: date,
    data: grouped[date]
  }));
}

function getTransactionVisual(title) {
  const t = title.toLowerCase();
  
  if (t.includes('pembelian')) {
    return { type: 'image', source: require('../../assets/images/seblak.jpeg') };
  }

  if (t.includes('boba strawberry') && !t.includes('seblak paket')) {
    return { type: 'image', source: require('../../assets/images/1pcs_Drink_Boba_Strawberry.jpeg') };
  }

  if (t.includes('1pcs seblak paket') && t.includes('es teh')) {
    return { type: 'image', source: require('../../assets/images/1pcs_Seblak_Paket_10k_+_Es_Teh.jpeg') };
  }

  if (t.includes('silver')) {
    return { type: 'image', source: require('../../assets/images/1pcs_Seblak_Paket_+_1pcs_Boba_drink_Strawberry.jpeg') };
  }

  if (t.includes('platinum') || (t.includes('2pcs seblak paket') && t.includes('boba'))) {
    return { type: 'image', source: require('../../assets/images/2pcs_Seblak_Paket_10k_+_1pcs_Drink_Boba_Strawberry.jpeg') };
  }

  if (t.includes('gold') || t.includes('tunjangan')) {
    return { type: 'image', source: require('../../assets/images/Tunjangan_hari_raya_Idul_fitri.jpeg') };
  }
  
  if (t.includes('klaim')) return { type: 'emoji', value: '🎁' };
  if (t.includes('spin harian')) return { type: 'emoji', value: '🎡' };
  
  return { type: 'emoji', value: '🧾' };
}

const AnimatedCard = ({ item, index }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    const delay = Math.min(index * 60, 400); 
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 350, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 350, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true })
    ]).start();
  }, [fadeAnim, index, translateY]); 

  const isSpin    = item.type === 'spin';
  const isRedeem  = !isSpin && (item.poin_didapat < 0 || (item.nominal === 0 && item.poin_didapat === 0));
  const title     = item.keterangan ? item.keterangan : (isRedeem ? 'Penukaran Poin / Tier' : 'Pembelian Seblak');
  const typeLabel = isSpin
    ? (item.poin_didapat > 0 ? 'Spin Harian ✨' : 'Spin Harian')
    : (isRedeem ? 'Reward' : 'Transaksi Masuk');
  const absPoin      = Math.abs(item.poin_didapat);
  const displayPoin  = isSpin
    ? (item.poin_didapat > 0 ? `+${formatPoin(item.poin_didapat)}` : 'Coba Lagi')
    : ((isRedeem && absPoin === 0) ? 'Reward' : (isRedeem ? `-${formatPoin(absPoin)}` : `+${formatPoin(absPoin)}`));

  const visual = getTransactionVisual(title);

  return (
    <Animated.View style={[styles.cardWrapper, { opacity: fadeAnim, transform: [{ translateY }] }]}>
      <View style={[styles.cardBorder, isRedeem ? styles.borderRed : styles.borderGreen]} />
      <View style={styles.cardContent}>
        <View style={styles.cardLeft}>
          
          <View style={[styles.iconBox, isRedeem ? styles.iconBoxRed : styles.iconBoxGreen]}>
            {visual.type === 'image' ? (
              <Image source={visual.source} style={styles.iconImage} />
            ) : (
              <Text style={styles.iconEmoji}>{visual.value}</Text>
            )}
          </View>
          
          <View style={styles.textWrap}>
            <Text style={styles.titleText} numberOfLines={2}>{title}</Text>
            <Text style={styles.subtitleText}>{formatJam(item.created_at)} • {typeLabel}</Text>
          </View>
        </View>

        <View style={styles.cardRight}>
          {!isSpin && <Text style={styles.nominalText}>{formatRupiah(item.nominal)}</Text>}
          <Text style={[styles.poinText, (isRedeem || (isSpin && item.poin_didapat === 0)) ? styles.poinTextRed : styles.poinTextGreen]}>
            {displayPoin}{isSpin && item.poin_didapat > 0 ? ' pts' : isSpin ? '' : ' pts'}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
};

export default function RiwayatScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [transaksi, setTransaksi] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  
  const hasLoaded = useRef(false);

  const [activeTab, setActiveTab] = useState('Semua'); 
  const tabs = ['Semua', 'Pemasukan', 'Penukaran'];

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);

  const loadRiwayat = useCallback(async ({ silent = false } = {}) => {
    if (silent || hasLoaded.current) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    
    setErrorMsg('');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { router.replace('/(auth)/login'); return; }

      const [{ data, error }, { data: spinData }] = await Promise.all([
        supabase
          .from('transaksi')
          .select('id, nominal, poin_didapat, keterangan, created_at')
          .eq('customer_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('spin_history')
          .select('id, poin_dapat, label, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

      if (error) { setErrorMsg(error.message); return; }

      // ✅ Map spin entries ke format transaksi
      const spinEntries = (spinData ?? []).map(s => ({
        id: `spin_${s.id}`,
        nominal: 0,
        poin_didapat: Number(s.poin_dapat || 0),
        keterangan: `Spin Harian - ${s.label}`,
        created_at: s.created_at,
        type: 'spin',
      }));

      // Merge & sort descending
      const allData = [...(data ?? []), ...spinEntries]
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

      setTransaksi(allData);
    } finally {
      hasLoaded.current = true; 
      setRefreshing(false);
      setLoading(false);
    }
  }, [router]);

  useFocusEffect(useCallback(() => { loadRiwayat(); }, [loadRiwayat]));

  const onRefresh = useCallback(() => { loadRiwayat({ silent: true }); }, [loadRiwayat]);

  const onChangeDate = (event, date) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (date) setSelectedDate(date);
  };

  const { filteredData, totalMasuk, totalKeluar } = useMemo(() => {
    let result = transaksi;

    if (activeTab === 'Penukaran') {
      // Spin entries tidak masuk tab Penukaran
      result = result.filter(t => !t.type && (t.poin_didapat < 0 || (t.nominal === 0 && t.poin_didapat === 0)));
    } else if (activeTab === 'Pemasukan') {
      // Spin yang menang masuk Pemasukan, transaksi biasa juga
      result = result.filter(t => t.type === 'spin' ? t.poin_didapat > 0 : (t.poin_didapat > 0 && t.nominal > 0));
    }

    if (selectedDate) {
      result = result.filter(t => {
        const tDate = new Date(t.created_at);
        return (tDate.getFullYear() === selectedDate.getFullYear() && tDate.getMonth() === selectedDate.getMonth() && tDate.getDate() === selectedDate.getDate());
      });
    }

    let masuk = 0;
    let keluar = 0;
    result.forEach(t => {
      if (t.poin_didapat > 0) masuk += t.poin_didapat;
      else if (t.poin_didapat < 0) keluar += Math.abs(t.poin_didapat);
    });

    return { 
      filteredData: groupTransactionsByDate(result), 
      totalMasuk: masuk, 
      totalKeluar: keluar 
    };
  }, [transaksi, activeTab, selectedDate]);

  return (
    <View style={styles.root}>
    <LoyaltyBubbleBackground bubbleCount={35} particleCount={25} sparkleCount={15} />
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* FIX BRANDING HEADER */}
      <AppHeader title="Seblak NyoNyor Since 2020" />

      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>Riwayat Jajan</Text>
        <Text style={styles.pageSubtitle}>Pantau jejak jajan dan hadiahmu di sini.</Text>
      </View>

      <View style={styles.summaryContainer}>
        <View style={styles.summaryBox}>
          <View style={[styles.summaryIcon, {backgroundColor: '#F0FAEB'}]}>
            <TrendingUp size={18} color="#2E7D43" />
          </View>
          <View>
            <Text style={styles.summaryLabel}>Poin Didapat</Text>
            <Text style={[styles.summaryValue, {color: '#2E7D43'}]}>+{formatPoin(totalMasuk)}</Text>
          </View>
        </View>

        <View style={styles.summaryDivider} />

        <View style={styles.summaryBox}>
          <View style={[styles.summaryIcon, {backgroundColor: '#FFF5F0'}]}>
            <TrendingDown size={18} color="#E56041" />
          </View>
          <View>
            <Text style={styles.summaryLabel}>Poin Ditukar</Text>
            <Text style={[styles.summaryValue, {color: '#E56041'}]}>-{formatPoin(totalKeluar)}</Text>
          </View>
        </View>

        <Pressable style={({pressed}) => [styles.calendarBtn, pressed && {opacity: 0.7}]} onPress={() => setShowDatePicker(true)}>
          <Calendar size={20} color="#FFFFFF" /> 
        </Pressable>
      </View>

      <View style={styles.segmentedControl}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <Pressable key={tab} style={[styles.segmentBtn, isActive && styles.segmentBtnActive]} onPress={() => setActiveTab(tab)}>
              <Text style={[styles.segmentText, isActive && styles.segmentTextActive]}>{tab}</Text>
            </Pressable>
          );
        })}
      </View>

      {selectedDate && (
        <View style={styles.activeDateWrapper}>
          <View style={styles.activeDateBadge}>
            <Text style={styles.activeDateText}>Filter: {selectedDate.getDate()} {BULAN[selectedDate.getMonth()]} {selectedDate.getFullYear()}</Text>
            <Pressable onPress={() => setSelectedDate(null)} style={styles.clearDateBtn}><X size={14} color="#FFF" /></Pressable>
          </View>
        </View>
      )}

      {showDatePicker && <DateTimePicker value={selectedDate || new Date()} mode="date" display="default" onChange={onChangeDate} />}

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#E56041" /><Text style={styles.loadingText}>Memuat riwayat…</Text></View>
      ) : errorMsg ? (
        <View style={styles.center}><Text style={styles.errorText}>Gagal memuat riwayat: {errorMsg}</Text></View>
      ) : filteredData.length === 0 ? (
        <ScrollView contentContainerStyle={styles.center} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#E56041"]} tintColor={"#E56041"} />}>
          <View style={styles.emptyIconWrap}><History size={48} color="#E56041" strokeWidth={1.5} /></View>
          <Text style={styles.emptyTitle}>Belum Ada Riwayat</Text>
          <Text style={styles.emptySubtitle}>Data tidak ditemukan untuk kategori ini.</Text>
        </ScrollView>
      ) : (
        <SectionList
          key={`list-${activeTab}-${selectedDate ? selectedDate.getTime() : 'all'}`}
          sections={filteredData}
          keyExtractor={(item, index) => String(item.id ?? index)}
          renderItem={({ item, index }) => <AnimatedCard item={item} index={index} />}
          renderSectionHeader={({ section: { title } }) => (
            <View style={styles.sectionHeaderWrap}>
              <Text style={styles.sectionHeaderText}>{title}</Text>
            </View>
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#E56041"]} tintColor={"#E56041"} />}
        />
      )}
    </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1A0000' },
  safe: { flex: 1, backgroundColor: 'transparent' },
  pageHeader: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16 },
  pageTitle: { fontSize: 28, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5, textShadowColor: 'rgba(255,80,80,0.4)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 6 },
  pageSubtitle: { fontSize: 14, color: 'rgba(255,200,180,0.8)', marginTop: 4, fontWeight: '500' },
  
  summaryContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(60,0,0,0.7)', marginHorizontal: 20, borderRadius: 20, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255,80,80,0.2)', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, elevation: 2 },
  summaryBox: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  summaryIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  summaryLabel: { fontSize: 11, color: 'rgba(255,200,180,0.7)', fontWeight: '600', textTransform: 'uppercase', marginBottom: 2 },
  summaryValue: { fontSize: 16, fontWeight: '900', letterSpacing: -0.5 },
  summaryDivider: { width: 1, height: 30, backgroundColor: 'rgba(255,80,80,0.2)', marginHorizontal: 12 },
  calendarBtn: { width: 40, height: 40, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },

  segmentedControl: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.08)', marginHorizontal: 20, borderRadius: 14, padding: 4, marginBottom: 16 },
  segmentBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  segmentBtnActive: { backgroundColor: 'rgba(255,80,80,0.2)', shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, elevation: 1 },
  segmentText: { fontSize: 13, fontWeight: '700', color: 'rgba(255,200,180,0.6)' },
  segmentTextActive: { color: '#FFD700' },

  activeDateWrapper: { paddingHorizontal: 20, marginBottom: 12 },
  activeDateBadge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', backgroundColor: '#E56041', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999 },
  activeDateText: { fontSize: 12, fontWeight: '700', color: '#FFF', marginRight: 8 },
  clearDateBtn: { backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 10, padding: 2 },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24, paddingBottom: 100 },
  loadingText: { color: '#FF8080', fontSize: 14, fontWeight: '700', marginTop: 12 },
  errorText: { color: '#FF8080', fontSize: 14, textAlign: 'center' },
  emptyIconWrap: { width: 96, height: 96, borderRadius: 48, backgroundColor: 'rgba(255,80,80,0.1)', alignItems: 'center', justifyContent: 'center', marginBottom: 12, borderWidth: 1.5, borderColor: 'rgba(255,80,80,0.2)', borderStyle: 'dashed' },
  emptyTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  emptySubtitle: { fontSize: 14, color: 'rgba(255,200,180,0.7)', textAlign: 'center', fontWeight: '500', lineHeight: 20, paddingHorizontal: 20 },

  listContent: { paddingHorizontal: 20, paddingBottom: 100 },
  
  sectionHeaderWrap: { paddingTop: 16, paddingBottom: 10, backgroundColor: 'transparent' },
  sectionHeaderText: { fontSize: 14, fontWeight: '800', color: 'rgba(255,200,180,0.8)', letterSpacing: 0.5 },

  cardWrapper: { backgroundColor: 'rgba(60,0,0,0.7)', borderRadius: 16, marginBottom: 12, flexDirection: 'row', overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,80,80,0.2)', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 8, elevation: 1 },
  cardBorder: { width: 6 },
  borderGreen: { backgroundColor: '#2E7D43' },
  borderRed: { backgroundColor: '#E56041' },
  cardContent: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, paddingHorizontal: 14 },
  cardLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingRight: 10 },
  
  iconBox: { width: 46, height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12, overflow: 'hidden' },
  iconBoxGreen: { backgroundColor: 'rgba(46,125,67,0.2)' },
  iconBoxRed: { backgroundColor: 'rgba(229,96,65,0.2)' },
  iconImage: { width: "100%", height: "100%", resizeMode: "cover" },
  iconEmoji: { fontSize: 22 },

  textWrap: { flex: 1 },
  titleText: { fontSize: 15, fontWeight: '800', color: '#FFFFFF', marginBottom: 2, lineHeight: 18 },
  subtitleText: { fontSize: 12, color: 'rgba(255,200,180,0.7)', fontWeight: '500' },
  cardRight: { alignItems: 'flex-end', justifyContent: 'center' },
  nominalText: { fontSize: 13, fontWeight: '700', color: 'rgba(255,200,180,0.7)', marginBottom: 4 },
  poinText: { fontSize: 14, fontWeight: '900' },
  poinTextGreen: { color: '#4ADE80' },
  poinTextRed: { color: '#FF8080' }
});