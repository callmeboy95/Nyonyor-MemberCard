import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, View, Animated, Easing, Dimensions, Platform, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Activity, Clock, CreditCard, Star, User, Calendar, TrendingUp, TrendingDown, X, Settings2 } from 'lucide-react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { supabase } from '../../lib/supabase';
import { useFocusEffect } from 'expo-router';

const { width, height } = Dimensions.get('window');
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const formatRupiah = (angka) => {
  if (!angka) return 'Rp 0';
  return 'Rp ' + angka.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

const formatJam = (isoString) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
};

// --- LOGIKA PENGELOMPOKAN TANGGAL ---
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

    if (!grouped[dateLabel]) { grouped[dateLabel] = []; }
    grouped[dateLabel].push(t);
  });

  return Object.keys(grouped).map(date => ({ title: date, data: grouped[date] }));
}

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

export default function LiveMonitoringScreen() {
  const [kasirList, setKasirList] = useState([]);
  const [transaksiRaw, setTransaksiRaw] = useState([]);
  const [activeKasirProfile, setActiveKasirProfile] = useState(null);
  
  const [loadingData, setLoadingData] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [activeTab, setActiveTab] = useState('Semua'); 
  const tabs = ['Semua', 'Pemasukan', 'Penukaran'];
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date()); 

  const [modalKasirVisible, setModalKasirVisible] = useState(false);
  const modalUIAnim = useRef(new Animated.Value(0)).current;

  const currentHour = new Date().getHours();
  const isOpHours = currentHour >= 10 && currentHour < 21;

  useEffect(() => {
    if (modalKasirVisible) {
      modalUIAnim.setValue(0);
      Animated.spring(modalUIAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }).start();
    }
  }, [modalKasirVisible, modalUIAnim]);

  const fetchData = useCallback(async () => {
    setLoadingData(true);
    
    // 1. Tarik Data Semua Kasir (Untuk di Modal & Fallback Nama)
    const { data: kasirData } = await supabase.from('profiles').select('id, nama, no_hp, status_aktif, sedang_shift').eq('role', 'kasir').order('nama', { ascending: true });
    if (kasirData) setKasirList(kasirData);
    
    const now = new Date();
    const isToday = !selectedDate || (selectedDate.getDate() === now.getDate() && selectedDate.getMonth() === now.getMonth() && selectedDate.getFullYear() === now.getFullYear());
    
    const targetDate = selectedDate || now;
    const startOfDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 0, 0, 0, 0);
    const endOfDay = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 23, 59, 59, 999);
    
    // 2. Tarik Transaksi (DITAMBAH QUERY UNTUK NAMA KASIR)
    const { data: txData, error: txError } = await supabase
      .from('transaksi')
      .select(`id, nominal, poin_didapat, keterangan, created_at, kasir_id, customer:profiles!customer_id(nama), kasir:profiles!kasir_id(nama)`)
      .gte('created_at', startOfDay.toISOString())
      .lte('created_at', endOfDay.toISOString())
      .order('created_at', { ascending: false })
      .limit(300); 

    const transactions = (!txError && txData) ? txData : [];
    setTransaksiRaw(transactions);

    // 3. Deteksi Otomatis Siapa Kasirnya
    if (isToday) {
      const { data: onShift } = await supabase.from('profiles').select('*').eq('role', 'kasir').eq('sedang_shift', true).limit(1);
      if (onShift && onShift.length > 0) setActiveKasirProfile(onShift[0]);
      else if (transactions.length > 0) {
        const { data: fromTx } = await supabase.from('profiles').select('*').eq('id', transactions[0].kasir_id).single();
        setActiveKasirProfile(fromTx);
      } else {
        const { data: fallback } = await supabase.from('profiles').select('*').eq('role', 'kasir').limit(1).single();
        setActiveKasirProfile(fallback);
      }
    } else {
      if (transactions.length > 0) {
        const { data: fromHistory } = await supabase.from('profiles').select('*').eq('id', transactions[0].kasir_id).single();
        setActiveKasirProfile(fromHistory);
      } else {
        setActiveKasirProfile(null); 
      }
    }
    
    setLoadingData(false);
  }, [selectedDate]); 

  useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const onChangeDate = (event, date) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (date) setSelectedDate(date);
  };

  const toggleBanKasir = async (kasirId, currentStatus) => {
    const newStatus = currentStatus === false ? true : false; 
    Alert.alert(
      "Manajemen Akses",
      newStatus ? "Buka blokir (Unbanned) kasir ini?" : "Banned akun kasir ini? (Otomatis ditendang dan tidak bisa login)",
      [
        { text: "Batal", style: "cancel" },
        {
          text: newStatus ? "Ya, Izinkan" : "Ya, Banned!",
          style: newStatus ? "default" : "destructive",
          onPress: async () => {
            setKasirList(prev => prev.map(k => k.id === kasirId ? { ...k, status_aktif: newStatus, sedang_shift: newStatus ? k.sedang_shift : false } : k));
            if (activeKasirProfile?.id === kasirId) {
              setActiveKasirProfile(prev => ({...prev, status_aktif: newStatus, sedang_shift: newStatus ? prev.sedang_shift : false}));
            }
            const updatePayload = newStatus ? { status_aktif: true } : { status_aktif: false, sedang_shift: false };
            const { error } = await supabase.from('profiles').update(updatePayload).eq('id', kasirId);
            if (!error) {
              Alert.alert("Sukses", `Akses Kasir berhasil di${newStatus ? 'izinkan' : 'banned'}.`);
              fetchData(); 
            } else {
              Alert.alert("Gagal Memperbarui", error.message);
              fetchData(); 
            }
          }
        }
      ]
    );
  };

  const forceEndShiftKasir = async (kasirId) => {
    Alert.alert(
      "Akhiri Shift Kasir",
      "Hentikan paksa shift kasir ini sekarang? (Akan dikunci sampai kasir menekan tombol Mulai Shift lagi)",
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Ya, Hentikan!",
          style: "destructive",
          onPress: async () => {
            setActiveKasirProfile(prev => ({...prev, sedang_shift: false}));
            setKasirList(prev => prev.map(k => k.id === kasirId ? { ...k, sedang_shift: false } : k));
            const { error } = await supabase.from('profiles').update({ sedang_shift: false }).eq('id', kasirId);
            if (!error) {
              Alert.alert("Sukses", "Shift kasir berhasil dihentikan paksa.");
              fetchData();
            } else {
              Alert.alert("Gagal", error.message);
              fetchData();
            }
          }
        }
      ]
    );
  };

  const { groupedData, totalMasuk, totalKeluar } = useMemo(() => {
    let result = transaksiRaw;
    if (activeTab === 'Pemasukan') result = result.filter(t => t.poin_didapat > 0 || t.nominal > 0);
    else if (activeTab === 'Penukaran') result = result.filter(t => t.poin_didapat < 0 || (t.nominal === 0 && t.poin_didapat === 0));

    let masuk = 0; let keluar = 0;
    result.forEach(t => {
      masuk += Number(t.nominal || 0);
      if (t.poin_didapat < 0) keluar += Math.abs(t.poin_didapat);
    });
    return { groupedData: groupTransactionsByDate(result), totalMasuk: masuk, totalKeluar: keluar };
  }, [transaksiRaw, activeTab]);

  const isToday = !selectedDate || (selectedDate.getDate() === new Date().getDate() && selectedDate.getMonth() === new Date().getMonth() && selectedDate.getFullYear() === new Date().getFullYear());

  // --- UI CARD TRANSAKSI YANG SUDAH DIROMBAK ---
  const renderTransaksiItem = ({ item }) => {
    // Ambil nama kasir dari Supabase ATAU dari data kasirList sebagai backup
    const namaKasir = item.kasir?.nama || kasirList.find(k => k.id === item.kasir_id)?.nama || 'Sistem / Admin';

    return (
      <View style={styles.transaksiCard}>
        <View style={styles.transaksiHeader}>
          <View style={styles.customerRow}>
            <View style={styles.iconUserWrap}>
              <User size={18} color="#E56041" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.customerName}>{item.customer?.nama || 'Pelanggan Tidak Diketahui'}</Text>
              <Text style={styles.kasirNameText}>Kasir: {namaKasir}</Text>
            </View>
          </View>
          <View style={styles.timeRow}>
            <Clock size={12} color="#8A5A45" style={{ marginRight: 4 }} />
            <Text style={styles.timeText}>{formatJam(item.created_at)}</Text>
          </View>
        </View>
        <View style={styles.transaksiBody}>
          <Text style={styles.keteranganText}>{item.keterangan || 'Transaksi'}</Text>
        </View>
        <View style={styles.transaksiFooter}>
          <View style={styles.footerData}>
            <CreditCard size={14} color="#2E7D43" style={{ marginRight: 6 }} />
            <Text style={styles.nominalText}>{formatRupiah(item.nominal)}</Text>
          </View>
          <View style={styles.footerData}>
            <Star size={14} color="#E56041" style={{ marginRight: 6 }} />
            <Text style={styles.poinText}>{item.poin_didapat > 0 ? `+${item.poin_didapat}` : item.poin_didapat} Poin</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={StyleSheet.absoluteFill}>
        <FloatingOrb color="#FFD5C2" size={width * 0.9} startX={-width * 0.2} startY={-height * 0.1} duration={12000} />
        <FloatingOrb color="#FFC4A8" size={width * 1.1} startX={width * 0.3} startY={height * 0.4} duration={15000} delay={2000} />
        <FloatingOrb color="#FFAA9B" size={width * 0.8} startX={-width * 0.1} startY={height * 0.7} duration={10000} delay={4000} />
      </View>

      <SafeAreaView style={{ flex: 1 }}>
        <Modal animationType="slide" transparent={true} visible={modalKasirVisible} statusBarTranslucent={true} onRequestClose={() => setModalKasirVisible(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(61, 26, 14, 0.4)' }}>
            <SafeAreaView style={{ flex: 1 }}>
              <Animated.View style={[styles.modalHeader, { backgroundColor: '#FFF5F0', opacity: modalUIAnim, transform: [{ translateY: modalUIAnim.interpolate({ inputRange: [0,1], outputRange: [15,0] }) }] }]}>
                <Pressable onPress={() => setModalKasirVisible(false)} style={({pressed}) => [styles.closeBtn, pressed && {opacity: 0.5}]}>
                  <X size={28} color="#E56041" strokeWidth={3} />
                </Pressable>
                <Text style={styles.modalTitle}>Manajemen Kasir</Text>
                <View style={styles.spacer} />
              </Animated.View>

              <View style={{ flex: 1, backgroundColor: '#FFF5F0' }}>
                <ScrollView contentContainerStyle={styles.modalScroll} showsVerticalScrollIndicator={false}>
                  {kasirList.map((kasir) => (
                    <View key={kasir.id} style={[styles.infoAdminBox, kasir.status_aktif === false && styles.infoAdminBoxBanned, { marginBottom: 12 }]}>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <Text style={styles.namaKasirInfo}>{kasir.nama}</Text>
                          {kasir.sedang_shift && isOpHours && (
                            <View style={{ backgroundColor: '#E5F6EB', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, marginLeft: 8, flexDirection: 'row', alignItems: 'center' }}>
                              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#2E7D43', marginRight: 4 }} />
                              <Text style={{ fontSize: 10, color: '#2E7D43', fontWeight: '800' }}>BERTUGAS</Text>
                            </View>
                          )}
                        </View>
                        <Text style={{fontSize: 12, color: '#8A5A45'}}>({kasir.no_hp})</Text>
                      </View>
                      
                      <View style={styles.switchWrapper}>
                        <Text style={[styles.statusText, {color: kasir.status_aktif !== false ? '#2E7D43' : '#E56041'}]}>{kasir.status_aktif !== false ? 'DIIZINKAN' : 'BANNED'}</Text>
                        <Switch value={kasir.status_aktif !== false} onValueChange={() => toggleBanKasir(kasir.id, kasir.status_aktif)} trackColor={{ false: '#FFCDD2', true: '#C8E6C9' }} thumbColor={kasir.status_aktif !== false ? '#2E7D43' : '#E56041'} />
                      </View>
                    </View>
                  ))}
                </ScrollView>
              </View>
            </SafeAreaView>
          </View>
        </Modal>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#E56041']} />}>
          
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Live Monitoring</Text>
              <Text style={styles.subtitle}>Pantau omzet & shift kasir secara real-time.</Text>
            </View>
          </View>

          <View style={styles.contentWrapper}>
            <Pressable style={({pressed}) => [styles.manageKasirBtn, pressed && {opacity: 0.8}]} onPress={() => setModalKasirVisible(true)}>
              <View style={styles.manageKasirIconWrap}>
                <Settings2 size={24} color="#FFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.manageKasirTitle}>Kelola Akses Semua Kasir</Text>
                <Text style={styles.manageKasirDesc}>Klik untuk lihat daftar kasir & matikan shift.</Text>
              </View>
            </Pressable>

            {loadingData ? (
              <ActivityIndicator color="#E56041" style={{ marginTop: 60 }} size="large" />
            ) : (
              <>
                {activeKasirProfile ? (
                  <View style={[styles.infoAdminBox, activeKasirProfile.status_aktif === false && styles.infoAdminBoxBanned]}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.infoAdminText}>{isToday ? 'KASIR BERTUGAS:' : 'KASIR BERTUGAS (HISTORI):'}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={styles.namaKasirInfo}>{activeKasirProfile.nama}</Text>
                        {activeKasirProfile.sedang_shift && isToday && isOpHours && (
                          <View style={{ backgroundColor: '#E5F6EB', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, marginLeft: 8, flexDirection: 'row', alignItems: 'center' }}>
                            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#2E7D43', marginRight: 4 }} />
                            <Text style={{ fontSize: 10, color: '#2E7D43', fontWeight: '800' }}>BERTUGAS</Text>
                          </View>
                        )}
                      </View>
                    </View>
                    
                    <View style={styles.switchWrapper}>
                      {!isToday ? (
                        <Text style={{ fontSize: 10, color: '#8A5A45', fontWeight: '700', textAlign: 'center', width: 80 }}>Histori</Text>
                      ) : !isOpHours ? (
                        <Text style={{ fontSize: 10, color: '#E56041', fontWeight: '700', textAlign: 'center', width: 80 }}>Toko Tutup</Text>
                      ) : (
                        <>
                          <Text style={[styles.statusText, {color: activeKasirProfile.sedang_shift ? '#2E7D43' : '#8A5A45'}]}>{activeKasirProfile.sedang_shift ? 'SHIFT AKTIF' : 'SHIFT OFF'}</Text>
                          <Switch 
                            value={activeKasirProfile.sedang_shift} 
                            onValueChange={(val) => {
                              if (!val) forceEndShiftKasir(activeKasirProfile.id);
                              else Alert.alert("Info", "Kasir harus menekan tombol 'Mulai Shift' dari HP mereka sendiri untuk aktif.");
                            }} 
                            trackColor={{ false: '#EADCD0', true: '#C8E6C9' }} 
                            thumbColor={activeKasirProfile.sedang_shift ? '#2E7D43' : '#A8795F'} 
                          />
                        </>
                      )}
                    </View>
                  </View>
                ) : (
                  <View style={styles.infoAdminBox}>
                    <Text style={[styles.infoAdminText, {textAlign: 'center', width: '100%', paddingVertical: 10}]}>Tidak ada data kasir yang bertugas pada tanggal ini.</Text>
                  </View>
                )}

                <View style={styles.summaryContainer}>
                  <View style={styles.summaryBox}>
                    <View style={[styles.summaryIcon, {backgroundColor: '#EAF6EC'}]}>
                      <TrendingUp size={18} color="#2E7D43" />
                    </View>
                    <View style={{ flex: 1, paddingRight: 4 }}>
                      <Text style={styles.summaryLabel}>Total Pemasukan</Text>
                      <Text style={[styles.summaryValue, {color: '#2E7D43'}]} adjustsFontSizeToFit numberOfLines={1}>{formatRupiah(totalMasuk)}</Text>
                    </View>
                  </View>

                  <View style={styles.summaryDivider} />

                  <View style={styles.summaryBox}>
                    <View style={[styles.summaryIcon, {backgroundColor: '#FFF5F0'}]}>
                      <TrendingDown size={18} color="#E56041" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.summaryLabel}>Total Poin Keluar</Text>
                      <Text style={[styles.summaryValue, {color: '#E56041'}]} adjustsFontSizeToFit numberOfLines={1}>{totalKeluar}</Text>
                    </View>
                  </View>

                  <Pressable style={({pressed}) => [styles.calendarBtn, pressed && {opacity: 0.7}]} onPress={() => setShowDatePicker(true)}>
                    <Calendar size={20} color="#E56041" /> 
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

                {!isToday && selectedDate && (
                  <View style={styles.activeDateWrapper}>
                    <View style={styles.activeDateBadge}>
                      <Text style={styles.activeDateText}>Filter Tanggal: {selectedDate.getDate()} {BULAN[selectedDate.getMonth()]} {selectedDate.getFullYear()}</Text>
                      <Pressable onPress={() => setSelectedDate(new Date())} style={styles.clearDateBtn}><X size={14} color="#FFF" /></Pressable>
                    </View>
                  </View>
                )}

                {showDatePicker && <DateTimePicker value={selectedDate || new Date()} mode="date" display="default" onChange={onChangeDate} maximumDate={new Date()} />}

                <View style={styles.listWrapper}>
                  {groupedData.length > 0 ? (
                    <View>
                      {groupedData.map((section) => (
                        <View key={section.title}>
                          <View style={styles.sectionHeaderWrap}><Text style={styles.sectionHeaderText}>{section.title}</Text></View>
                          {section.data.map((item) => <View key={item.id}>{renderTransaksiItem({ item })}</View>)}
                        </View>
                      ))}
                    </View>
                  ) : (
                    <View style={styles.emptyState}>
                      <Activity size={48} color="#F2D7C2" />
                      <Text style={styles.emptyText}>Belum ada riwayat di periode ini.</Text>
                    </View>
                  )}
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF5F0' },
  scrollContent: { paddingBottom: 100 },
  header: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 10 },
  title: { fontSize: 28, fontWeight: '900', color: '#3D1A0E', letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: '#8A5A45', marginTop: 4, fontWeight: '500' },
  
  contentWrapper: { paddingHorizontal: 24, paddingTop: 10 },

  manageKasirBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#3D1A0E', padding: 16, borderRadius: 20, marginBottom: 20, shadowColor: '#3D1A0E', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  manageKasirIconWrap: { width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  manageKasirTitle: { color: '#FFF', fontSize: 16, fontWeight: '800', marginBottom: 4 },
  manageKasirDesc: { color: '#EADCD0', fontSize: 12, fontWeight: '500', lineHeight: 18 },

  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 10 : 20, paddingBottom: 16 },
  closeBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-start' },
  spacer: { width: 44 },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#3D1A0E' },
  modalScroll: { paddingHorizontal: 24, paddingBottom: 50, paddingTop: 20 },
  
  infoAdminBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255, 255, 255, 0.9)', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#F2D7C2', marginBottom: 16, shadowColor: '#5A2A1A', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  infoAdminBoxBanned: { borderColor: '#FFCDD2', backgroundColor: 'rgba(255, 249, 250, 0.9)' },
  infoAdminText: { fontSize: 12, color: '#8A5A45', fontWeight: '800', textTransform: 'uppercase', marginBottom: 4 },
  namaKasirInfo: { fontSize: 17, fontWeight: '900', color: '#3D1A0E' },
  switchWrapper: { alignItems: 'center', minWidth: 60 },
  statusText: { fontSize: 11, fontWeight: '900', marginBottom: 2, letterSpacing: 0.5 },
  
  summaryContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 20, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#F2D7C2', shadowColor: '#5A2A1A', shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 },
  summaryBox: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  summaryIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  summaryLabel: { fontSize: 10, color: '#8A5A45', fontWeight: '800', textTransform: 'uppercase', marginBottom: 2 },
  summaryValue: { fontSize: 18, fontWeight: '900', letterSpacing: -0.5 },
  summaryDivider: { width: 1, height: 30, backgroundColor: '#F2D7C2', marginHorizontal: 12 },
  calendarBtn: { width: 44, height: 44, backgroundColor: 'rgba(229, 96, 65, 0.1)', borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginLeft: 6 },

  segmentedControl: { flexDirection: 'row', backgroundColor: '#FFF', borderRadius: 14, padding: 4, marginBottom: 16, borderWidth: 1, borderColor: '#F2D7C2' },
  segmentBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  segmentBtnActive: { backgroundColor: '#E56041', shadowColor: '#E56041', shadowOpacity: 0.2, shadowRadius: 4, elevation: 2 },
  segmentText: { fontSize: 13, fontWeight: '700', color: '#A8795F' },
  segmentTextActive: { color: '#FFF' },

  activeDateWrapper: { marginBottom: 16 },
  activeDateBadge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E56041', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999 },
  activeDateText: { fontSize: 12, fontWeight: '700', color: '#E56041', marginRight: 8 },
  clearDateBtn: { backgroundColor: '#E56041', borderRadius: 10, padding: 2 },

  listWrapper: { marginBottom: 20 },
  sectionHeaderWrap: { paddingTop: 10, paddingBottom: 10 },
  sectionHeaderText: { fontSize: 15, fontWeight: '900', color: '#8A5A45', letterSpacing: 0.5 },

  // --- STYLE CARD TRANSAKSI YANG DIPERBARUI ---
  transaksiCard: { backgroundColor: 'rgba(255, 255, 255, 0.95)', padding: 16, borderRadius: 20, marginBottom: 12, borderWidth: 1, borderColor: '#F2D7C2', shadowColor: '#5A2A1A', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  transaksiHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  customerRow: { flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 10 },
  iconUserWrap: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(229, 96, 65, 0.1)', alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  customerName: { fontSize: 15, fontWeight: '800', color: '#3D1A0E', marginBottom: 2 },
  kasirNameText: { fontSize: 12, color: '#A8795F', fontWeight: '700' },
  timeRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF5F0', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginTop: 2, alignSelf: 'flex-start' },
  timeText: { fontSize: 11, fontWeight: '700', color: '#8A5A45' },
  transaksiBody: { marginBottom: 12 },
  keteranganText: { fontSize: 14, color: '#5A2A1A', lineHeight: 20 },
  transaksiFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F2D7C2' },
  footerData: { flexDirection: 'row', alignItems: 'center' },
  nominalText: { fontSize: 14, fontWeight: '800', color: '#2E7D43' },
  poinText: { fontSize: 14, fontWeight: '800', color: '#E56041' },

  emptyState: { alignItems: 'center', justifyContent: 'center', marginTop: 40 },
  emptyText: { marginTop: 12, fontSize: 15, color: '#A8795F', fontWeight: '600' },
});