import { useState, useCallback, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, Alert, ActivityIndicator, Modal, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { ChevronLeft, MapPin, Plus, ChevronRight, Search, Pencil, Trash2 } from 'lucide-react-native';
import MapView, { Marker } from 'react-native-maps';
import { supabase } from '../../lib/supabase';

import LoyaltyBubbleBackground from '../../components/LoyaltyBubbleBackground';

// FIX 1: Memori Eksternal biar data gak keriset pas halaman ditutup! (0 Detik Delay)
let cachedAlamat = [];
let isAlamatCached = false;

const validasiKodePosLokal = (provinsi, kodepos) => {
  if (!provinsi || !kodepos) return { valid: true, msg: "" }; 

  const p = provinsi.toUpperCase();
  const pos = kodepos.replace(/[^0-9]/g, '').trim();

  if (pos.length !== 5) return { valid: false, msg: "Kode pos wajib 5 angka persis!" };
  if (/^(\d)\1{4}$/.test(pos) || pos === '12345' || pos.startsWith('0')) {
    return { valid: false, msg: "Kode pos fiktif/ngasal terdeteksi! Masukkan angka yang benar." };
  }

  let awalanWajib = [];
  if (p.includes('ACEH') || p.includes('NAD')) awalanWajib = ['23', '24'];
  else if (p.includes('SUMATERA UTARA')) awalanWajib = ['20', '21', '22'];
  else if (p.includes('SUMATERA BARAT')) awalanWajib = ['25', '26', '27'];
  else if (p.includes('RIAU')) awalanWajib = ['28', '29'];
  else if (p.includes('JAMBI')) awalanWajib = ['36'];
  else if (p.includes('SUMATERA SELATAN')) awalanWajib = ['30', '31', '32'];
  else if (p.includes('BENGKULU')) awalanWajib = ['38', '39'];
  else if (p.includes('LAMPUNG')) awalanWajib = ['34', '35'];
  else if (p.includes('BANGKA')) awalanWajib = ['33'];
  else if (p.includes('JAKARTA')) awalanWajib = ['10', '11', '12', '13', '14'];
  else if (p.includes('BANTEN')) awalanWajib = ['15', '42'];
  else if (p.includes('JAWA BARAT')) awalanWajib = ['16', '17', '40', '41', '43', '44', '45', '46'];
  else if (p.includes('JAWA TENGAH')) awalanWajib = ['50', '51', '52', '53', '54', '56', '57', '58', '59'];
  else if (p.includes('YOGYAKARTA')) awalanWajib = ['55'];
  else if (p.includes('JAWA TIMUR')) awalanWajib = ['60', '61', '62', '63', '64', '65', '66', '67', '68', '69'];
  else if (p.includes('KALIMANTAN BARAT')) awalanWajib = ['78', '79'];
  else if (p.includes('KALIMANTAN TENGAH')) awalanWajib = ['73', '74'];
  else if (p.includes('KALIMANTAN SELATAN')) awalanWajib = ['70', '71', '72'];
  else if (p.includes('KALIMANTAN TIMUR') || p.includes('KALIMANTAN UTARA')) awalanWajib = ['75', '76', '77'];
  else if (p.includes('BALI')) awalanWajib = ['80', '81', '82'];
  else if (p.includes('NUSA TENGGARA BARAT') || p.includes('NTB')) awalanWajib = ['83', '84'];
  else if (p.includes('NUSA TENGGARA TIMUR') || p.includes('NTT')) awalanWajib = ['85', '86'];
  else if (p.includes('SULAWESI SELATAN') || p.includes('SULAWESI BARAT')) awalanWajib = ['90', '91', '92'];
  else if (p.includes('SULAWESI TENGAH')) awalanWajib = ['93', '94'];
  else if (p.includes('SULAWESI TENGGARA')) awalanWajib = ['93'];
  else if (p.includes('SULAWESI UTARA') || p.includes('GORONTALO')) awalanWajib = ['95', '96'];
  else if (p.includes('MALUKU')) awalanWajib = ['97'];
  else if (p.includes('PAPUA')) awalanWajib = ['98', '99'];

  if (awalanWajib.length > 0) {
    const cocok = awalanWajib.some(awal => pos.startsWith(awal));
    if (!cocok) {
      return { 
        valid: false, 
        msg: `Kode Pos Nyasar!\n\nWilayah ${provinsi} harus diawali angka ${awalanWajib.join(' atau ')}. Kode "${pos}" adalah milik wilayah provinsi lain!` 
      };
    }
  }

  return { valid: true, msg: "" };
};

export default function AlamatScreen() {
  const router = useRouter();
  
  // Ambil state dari Memori Eksternal
  const [loading, setLoading] = useState(!isAlamatCached);
  const [alamatList, setAlamatList] = useState(cachedAlamat);
  
  const [showForm, setShowForm] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showRegion, setShowRegion] = useState(false);

  const [editingId, setEditingId] = useState(null); 
  const [namaPenerima, setNamaPenerima] = useState('');
  const [noHp, setNoHp] = useState('');
  const [namaJalan, setNamaJalan] = useState('');
  const [detailLainnya, setDetailLainnya] = useState('');
  const [saving, setSaving] = useState(false);

  const mapRef = useRef(null); 
  const [mapCoords, setMapCoords] = useState({ latitude: -6.175110, longitude: 106.865039, latitudeDelta: 0.01, longitudeDelta: 0.01 }); 
  const [savedCoords, setSavedCoords] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [loadingMap, setLoadingMap] = useState(false);

  const [regionStep, setRegionStep] = useState(0); 
  const [regionData, setRegionData] = useState([]);
  const [loadingRegion, setLoadingRegion] = useState(false);
  const [selProv, setSelProv] = useState({ id: '', name: '' });
  const [selKota, setSelKota] = useState({ id: '', name: '' });
  const [selKec, setSelKec] = useState({ id: '', name: '' });
  const [selPos, setSelPos] = useState('');

  const loadAlamat = useCallback(async () => {
    if (!isAlamatCached) setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data, error } = await supabase.from('alamat').select('*').eq('customer_id', user.id).order('created_at', { ascending: false });
      if (error) throw error;
      
      cachedAlamat = data || [];
      isAlamatCached = true;
      setAlamatList(cachedAlamat);
    } catch (error) {
      console.log('Error memuat alamat:', error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadAlamat(); }, [loadAlamat]));

  const handleCloseForm = () => {
    if (namaPenerima || noHp || selProv.name || namaJalan || detailLainnya || savedCoords) {
      Alert.alert(
        'Batalkan Pengisian?',
        'Data alamat yang sedang kamu isi/edit akan hilang.',
        [{ text: 'Lanjut Isi', style: 'cancel' }, { text: 'Ya, Keluar', style: 'destructive', onPress: () => resetForm() }]
      );
    } else {
      resetForm();
    }
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setNamaPenerima(''); setNoHp(''); setNamaJalan(''); setDetailLainnya(''); setSavedCoords(null);
    setSelProv({id:'', name:''}); setSelKota({id:'', name:''}); setSelKec({id:'', name:''}); setSelPos('');
  };

  const handleHapusAlamat = (id) => {
    Alert.alert('Hapus Alamat', 'Yakin mau menghapus alamat ini dari daftar?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: async () => {
          setLoading(true);
          try {
            const { error } = await supabase.from('alamat').delete().eq('id', id);
            if (error) throw error;
            loadAlamat();
          } catch (error) {
            Alert.alert('Gagal menghapus', error.message);
            setLoading(false);
          }
      }}
    ]);
  };

  const handleEditAlamat = (alamat) => {
    setEditingId(alamat.id);
    setNamaPenerima(alamat.label || '');
    setNoHp(alamat.no_hp || '');
    setSelProv({ id: 'edit', name: alamat.provinsi || '' });
    setSelKota({ id: 'edit', name: alamat.kota || '' });
    setSelKec({ id: 'edit', name: alamat.kecamatan || '' });
    setSelPos(alamat.kode_pos || '');
    setNamaJalan(alamat.nama_jalan || '');
    setDetailLainnya(alamat.detail_lainnya || '');
    
    if (alamat.latitude && alamat.longitude) {
      const coords = { latitude: parseFloat(alamat.latitude), longitude: parseFloat(alamat.longitude), latitudeDelta: 0.01, longitudeDelta: 0.01 };
      setSavedCoords(coords);
      setMapCoords(coords);
    } else {
      setSavedCoords(null);
    }
    setShowForm(true);
  };

  const fetchRegions = async (type, id = '') => {
    setLoadingRegion(true);
    try {
      let url = '';
      if (type === 'prov') url = 'https://www.emsifa.com/api-wilayah-indonesia/api/provinces.json';
      if (type === 'kota') url = `https://www.emsifa.com/api-wilayah-indonesia/api/regencies/${id}.json`;
      if (type === 'kec') url = `https://www.emsifa.com/api-wilayah-indonesia/api/districts/${id}.json`;

      const response = await fetch(url);
      const data = await response.json();
      setRegionData(data);
    } catch (_error) {
      Alert.alert('Error', 'Gagal menarik data wilayah. Pastikan internet lancar.');
    } finally {
      setLoadingRegion(false);
    }
  };

  const openRegionSelector = () => {
    if (selProv.name && selKota.name && selKec.name) {
      setRegionStep(3); 
    } else {
      setRegionStep(0); 
      fetchRegions('prov');
    }
    setShowRegion(true);
  };

  const formatRegionText = () => {
    if (!selProv.name) return '';
    let text = `${selProv.name}, ${selKota.name}, ${selKec.name}`;
    if (selPos) text += `, ${selPos}`;
    return text;
  };

  const handleCariLokasi = async () => {
    if (!searchText) return;
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?q=${searchText}&format=json&limit=1`, {
        headers: { 'User-Agent': 'SeblakNyoNyorApp/1.0' }
      });
      const data = await response.json();

      if (data && data.length > 0) {
        const newCoords = { latitude: parseFloat(data[0].lat), longitude: parseFloat(data[0].lon), latitudeDelta: 0.01, longitudeDelta: 0.01 };
        setMapCoords(newCoords);
        mapRef.current?.animateToRegion(newCoords, 1000); 
      } else {
        Alert.alert('Pencarian', 'Lokasi tidak ditemukan.');
      }
    } catch (error) {
      console.log('Satelit error:', error);
    }
  };

  const handleKonfirmasiPeta = async () => {
    setLoadingMap(true);
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${mapCoords.latitude}&lon=${mapCoords.longitude}`, {
        headers: { 'User-Agent': 'SeblakNyoNyorApp/1.0' }
      });
      const data = await response.json();

      if (data && data.address) {
        const addr = data.address;
        setSelProv({ id: 'auto', name: addr.state || addr.region || '' });
        setSelKota({ id: 'auto', name: addr.city || addr.county || addr.town || '' });
        setSelKec({ id: 'auto', name: addr.suburb || addr.village || addr.district || '' });
        
        if (addr.postcode) {
           const cleanSatelitPos = addr.postcode.replace(/[^0-9]/g, '');
           if(cleanSatelitPos.length === 5) setSelPos(cleanSatelitPos);
        }
        
        const jalan = addr.road || addr.neighbourhood || data.display_name.split(',')[0] || '';
        setNamaJalan(jalan);
      }
    } catch (_error) {
      console.log('Reverse geocode Satelit gagal');
    } finally {
      setSavedCoords(mapCoords);
      setShowMap(false);
      setLoadingMap(false);
    }
  };

  async function handleSimpanAlamat() {
    let missing = [];
    if (!namaPenerima) missing.push("Nama Lengkap");
    if (!noHp) missing.push("Nomor Telepon");
    if (!selProv.name) missing.push("Provinsi");
    if (!selKota.name) missing.push("Kota");
    if (!selKec.name) missing.push("Kecamatan");
    if (!selPos) missing.push("Kode Pos");
    if (!namaJalan) missing.push("Nama Jalan");

    if (missing.length > 0) {
      Alert.alert('Data Belum Lengkap', 'Harap lengkapi data wajib berikut:\n\n- ' + missing.join('\n- '));
      return;
    }

    const cleanPos = selPos.replace(/[^0-9]/g, '').trim();

    const cekPos = validasiKodePosLokal(selProv.name, cleanPos);
    if (!cekPos.valid) {
      Alert.alert('Keamanan Ditolak', cekPos.msg);
      return; 
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const isFirst = alamatList.length === 0;
      const alamatDisplay = `${namaJalan}, ${selKec.name}, ${selKota.name}, ${selProv.name} (${cleanPos}). Telp: ${noHp}`;
      
      const dataPayload = {
        customer_id: user.id,
        label: namaPenerima,
        detail: alamatDisplay, 
        no_hp: noHp,
        provinsi: selProv.name,
        kota: selKota.name,
        kecamatan: selKec.name,
        kode_pos: cleanPos,
        nama_jalan: namaJalan,
        detail_lainnya: detailLainnya,
        latitude: savedCoords ? mapCoords.latitude : null,
        longitude: savedCoords ? mapCoords.longitude : null,
        is_utama: isFirst
      };

      if (editingId) {
        const { error } = await supabase.from('alamat').update(dataPayload).eq('id', editingId);
        if (error) throw error;
        Alert.alert('Sukses', 'Alamat berhasil diperbarui!');
      } else {
        const { error } = await supabase.from('alamat').insert([dataPayload]);
        if (error) throw error;
        Alert.alert('Sukses', 'Alamat baru berhasil ditambahkan!');
      }

      resetForm();
      loadAlamat(); 
    } catch (error) {
      Alert.alert('Gagal', error.message);
    } finally {
      setSaving(false);
    }
  }

  const handleKonfirmasiKodePos = () => {
    const cleanPos = selPos.replace(/[^0-9]/g, '').trim();
    
    const cekPos = validasiKodePosLokal(selProv.name, cleanPos);
    if (!cekPos.valid) {
      Alert.alert('Keamanan Ditolak', cekPos.msg);
      return;
    }

    setSelPos(cleanPos);
    setShowRegion(false);
  };

  const renderRegionList = () => {
    if (loadingRegion) return <ActivityIndicator size="large" color="#FF8080" style={{marginTop: 50}} />;
    
    if (regionStep === 3) {
      return (
        <View style={{ padding: 24, alignItems: 'center' }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#FFFFFF', marginBottom: 16 }}>Masukkan Kode Pos</Text>
          <TextInput 
            style={styles.inputPos} 
            placeholder="Ketik Kode Pos (Cth: 15620)" 
            placeholderTextColor="rgba(255,200,180,0.5)"
            keyboardType="number-pad"
            value={selPos}
            onChangeText={(text) => setSelPos(text.replace(/[^0-9]/g, ''))} 
            maxLength={5}
          />
          <Pressable style={styles.btnSimpanPos} onPress={handleKonfirmasiKodePos}>
            <Text style={{ color: '#FFF', fontWeight: '900' }}>Konfirmasi Kode Pos</Text>
          </Pressable>
        </View>
      );
    }

    return (
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        {regionData.map((item) => (
          <Pressable 
            key={item.id} 
            style={styles.regionItem} 
            onPress={() => {
              if (regionStep === 0) { setSelProv(item); fetchRegions('kota', item.id); setRegionStep(1); }
              else if (regionStep === 1) { setSelKota(item); fetchRegions('kec', item.id); setRegionStep(2); }
              else if (regionStep === 2) { setSelKec(item); setRegionStep(3); }
            }}
          >
            <Text style={styles.regionItemText}>{item.name}</Text>
            <ChevronRight size={18} color="rgba(255,200,180,0.5)" />
          </Pressable>
        ))}
      </ScrollView>
    );
  };

  return (
    <View style={styles.rootWrap}>
      <LoyaltyBubbleBackground bubbleCount={30} particleCount={20} sparkleCount={12} />
      <SafeAreaView style={styles.root}>
        
        <View style={styles.topBar}>
          <Pressable style={styles.backBtn} onPress={() => router.replace('/(tabs)/profil')}>
            <ChevronLeft size={24} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.topTitle}>Alamat Saya</Text>
          <View style={styles.backBtnFlat} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {loading ? (
            <ActivityIndicator size="large" color="#FF8080" style={{ marginTop: 50 }} />
          ) : alamatList.length === 0 ? (
            <View style={styles.emptyStateContainer}>
              <View style={styles.emptyIconCircle}><MapPin size={48} color="#FF8080" strokeWidth={1.5} /></View>
              <Text style={styles.emptyTitle}>Belum ada alamat</Text>
              <Text style={styles.emptySubtitle}>Tambahkan alamat untuk mempermudah pemesanan Seblak Nyo-nyor ke rumahmu.</Text>
              <Pressable style={({pressed}) => [styles.addBtn, pressed && {opacity: 0.7}]} onPress={() => setShowForm(true)}>
                <Plus size={20} color="#FFD700" />
                <Text style={styles.addBtnText}>Tambahkan Alamat Baru</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.listContainer}>
              {alamatList.map((alamat) => (
                <View key={alamat.id} style={styles.addressCard}>
                  <View style={styles.cardHeader}>
                    <MapPin size={20} color="#FF8080" />
                    <Text style={styles.cardTitle}>{alamat.label}</Text>
                    {alamat.is_utama && <View style={styles.badge}><Text style={styles.badgeText}>Utama</Text></View>}
                    <View style={styles.actionButtons}>
                      <Pressable onPress={() => handleEditAlamat(alamat)} style={styles.actionIcon}><Pencil size={18} color="#FFD700" /></Pressable>
                      <Pressable onPress={() => handleHapusAlamat(alamat.id)} style={styles.actionIcon}><Trash2 size={18} color="#FF3B30" /></Pressable>
                    </View>
                  </View>
                  <Text style={styles.addressText}>{alamat.detail}</Text>
                </View>
              ))}
              <Pressable style={({pressed}) => [styles.addBtn, { marginTop: 20 }, pressed && {opacity: 0.7}]} onPress={() => setShowForm(true)}>
                <Plus size={20} color="#FFD700" />
                <Text style={styles.addBtnText}>Tambahkan Alamat Baru</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>

        {/* LAYAR FORMULIR ALAMAT */}
        <Modal animationType="slide" visible={showForm} statusBarTranslucent={true} transparent={true} onRequestClose={handleCloseForm}>
          <SafeAreaView style={styles.modalFullScreen}>
            <View style={styles.formHeader}>
              <Pressable onPress={handleCloseForm} style={styles.backBtnFlat}><ChevronLeft size={28} color="#FFFFFF" /></Pressable>
              <Text style={styles.formTitle}>{editingId ? "Edit Alamat" : "Alamat Baru"}</Text>
            </View>

            {/* FIX 2: Tombol Simpan dipindah ke DALAM ScrollView biar gak nyangkut pas ngetik! */}
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
              <ScrollView contentContainerStyle={styles.formContent} showsVerticalScrollIndicator={false}>
                
                <Pressable style={({pressed}) => [styles.pilihAlamatBtn, pressed && {backgroundColor: 'rgba(255,80,80,0.1)'}]} onPress={() => setShowMap(true)}>
                  <MapPin size={24} color="#FF8080" />
                  <Text style={styles.pilihAlamatText}>{savedCoords ? "Ubah Koordinat Peta" : "Pilih Lokasi Peta"}</Text>
                  <ChevronRight size={20} color="rgba(255,200,180,0.8)" />
                </Pressable>

                <Text style={styles.sectionFormTitle}>Kontak</Text>
                <View style={styles.inputWrap}>
                  <TextInput style={styles.inputField} value={namaPenerima} onChangeText={setNamaPenerima} placeholder="Nama Lengkap" placeholderTextColor="rgba(255,200,180,0.5)" />
                </View>
                <View style={styles.inputWrap}>
                  <TextInput style={styles.inputField} value={noHp} onChangeText={(t) => setNoHp(t.replace(/[^0-9]/g, ''))} placeholder="Nomor Telepon" placeholderTextColor="rgba(255,200,180,0.5)" keyboardType="phone-pad" />
                </View>

                <Text style={[styles.sectionFormTitle, {marginTop: 10}]}>Alamat</Text>
                
                <Pressable style={styles.inputWrap} onPress={openRegionSelector}>
                  <View style={[styles.inputField, {justifyContent: 'center', minHeight: 55}]}>
                    <Text style={{color: selProv.name ? '#FFFFFF' : 'rgba(255,200,180,0.5)', fontSize: 15, lineHeight: 22}}>
                      {selProv.name ? formatRegionText() : 'Provinsi, Kota, Kecamatan, Kode Pos'}
                    </Text>
                  </View>
                </Pressable>

                <View style={styles.inputWrap}>
                  <TextInput style={styles.inputField} value={namaJalan} onChangeText={setNamaJalan} placeholder="Nama Jalan, Gedung, No. Rumah" placeholderTextColor="rgba(255,200,180,0.5)" />
                </View>
                <View style={styles.inputWrap}>
                  <TextInput style={[styles.inputField, {height: 80}]} value={detailLainnya} onChangeText={setDetailLainnya} placeholder="Detail Lainnya (Opsional: Blok / Unit No., Patokan)" placeholderTextColor="rgba(255,200,180,0.5)" multiline textAlignVertical="top" />
                </View>

                {savedCoords && (
                  <View style={styles.staticMapContainer}>
                    <Text style={styles.staticMapLabel}>Titik Peta Tersimpan:</Text>
                    <View style={styles.staticMapBox}>
                      <MapView 
                        style={StyleSheet.absoluteFillObject} 
                        region={{...savedCoords, latitudeDelta: 0.005, longitudeDelta: 0.005}} 
                        scrollEnabled={false} zoomEnabled={false} pitchEnabled={false}
                      >
                        <Marker coordinate={savedCoords} pinColor="#B23A1F" />
                      </MapView>
                    </View>
                  </View>
                )}

                {/* Tombol Simpan sekarang nyatu sama Scroll, aman dari bug terbang! */}
                <View style={{ marginTop: 24, paddingBottom: 20 }}>
                  <Pressable style={({pressed}) => [styles.btnSubmit, pressed && {opacity: 0.8}]} onPress={handleSimpanAlamat} disabled={saving}>
                    {saving ? <ActivityIndicator color="#FFF" /> : <Text style={styles.btnSubmitText}>{editingId ? "Update Alamat" : "Simpan Alamat"}</Text>}
                  </Pressable>
                </View>

              </ScrollView>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </Modal>

        {/* LAYAR PETA INTERAKTIF */}
        <Modal animationType="fade" visible={showMap} statusBarTranslucent={true} transparent={true} onRequestClose={() => setShowMap(false)}>
          <SafeAreaView style={styles.modalMapFullScreen}>
            <View style={styles.mapSearchBox}>
              <Pressable onPress={() => setShowMap(false)} style={{padding: 4}}><ChevronLeft size={28} color="#1A0000" /></Pressable>
              <View style={styles.mapSearchInputWrap}>
                <Search size={18} color="#888" style={{marginLeft: 10}} />
                <TextInput style={styles.mapSearchInput} placeholder="Cari Kota / Wilayah..." placeholderTextColor="#888" value={searchText} onChangeText={setSearchText} onSubmitEditing={handleCariLokasi} returnKeyType="search" />
              </View>
            </View>
            <View style={styles.mapArea}>
              <MapView ref={mapRef} style={StyleSheet.absoluteFillObject} initialRegion={mapCoords} onRegionChangeComplete={(region) => setMapCoords(region)} />
              <View style={styles.centerPinWrapper}>
                <View style={styles.pinBubble}>
                  <Text style={styles.pinBubbleTitle}>Titik Koordinat Saya</Text>
                  <Text style={styles.pinBubbleSub}>Geser peta untuk menentukan titik</Text>
                  <View style={styles.bubbleArrow} />
                </View>
                <View style={styles.customPin}><MapPin size={38} color="#FFF" fill="#B23A1F" /></View>
              </View>
            </View>
            <View style={styles.mapBottomSheet}>
              <Pressable style={({pressed}) => [styles.btnSubmit, pressed && {opacity: 0.8}]} onPress={handleKonfirmasiPeta} disabled={loadingMap}>
                 {loadingMap ? <ActivityIndicator color="#FFF" /> : <Text style={styles.btnSubmitText}>Konfirmasi Lokasi Peta</Text>}
              </Pressable>
            </View>
          </SafeAreaView>
        </Modal>

        {/* LAYAR WILAYAH EMSIFA */}
        <Modal animationType="fade" visible={showRegion} statusBarTranslucent={true} transparent={true} onRequestClose={() => setShowRegion(false)}>
          <SafeAreaView style={styles.modalFullScreen}>
            <View style={styles.formHeader}>
              <Pressable onPress={() => setShowRegion(false)} style={styles.backBtnFlat}><ChevronLeft size={28} color="#FFFFFF" /></Pressable>
              <Text style={styles.formTitle}>Pilih Wilayah</Text>
            </View>
            <View style={styles.breadcrumbBox}>
              <Text style={styles.breadcrumbTitle}>Lokasi Terpilih (Klik untuk mengubah)</Text>
              {regionStep > 0 && selProv.name ? (
                <Pressable onPress={() => { setRegionStep(0); setSelProv({id:'', name:''}); setSelKota({id:'', name:''}); setSelKec({id:'', name:''}); fetchRegions('prov'); }}><Text style={styles.breadcrumbText}>✓ {selProv.name}</Text></Pressable>
              ) : null}
              {regionStep > 1 && selKota.name ? (
                <Pressable onPress={() => { setRegionStep(1); setSelKota({id:'', name:''}); setSelKec({id:'', name:''}); fetchRegions('kota', selProv.id); }}><Text style={styles.breadcrumbText}>✓ {selKota.name}</Text></Pressable>
              ) : null}
              {regionStep > 2 && selKec.name ? (
                <Pressable onPress={() => { setRegionStep(2); setSelKec({id:'', name:''}); fetchRegions('kec', selKota.id); }}><Text style={styles.breadcrumbText}>✓ {selKec.name}</Text></Pressable>
              ) : null}
              <Text style={styles.breadcrumbActive}>
                {regionStep === 0 ? "📍 Pilih Provinsi" : regionStep === 1 ? "📍 Pilih Kota" : regionStep === 2 ? "📍 Pilih Kecamatan" : "📍 Isi Kode Pos"}
              </Text>
            </View>
            <View style={{flex: 1, backgroundColor: '#1A0000'}}>{renderRegionList()}</View>
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  rootWrap: { flex: 1, backgroundColor: '#1A0000' },
  root: { flex: 1, backgroundColor: 'transparent' },
  modalFullScreen: { flex: 1, backgroundColor: '#1A0000' },
  modalMapFullScreen: { flex: 1, backgroundColor: '#FFFFFF' }, 
  
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  backBtn: { width: 40, height: 40, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  backBtnFlat: { width: 40 },
  topTitle: { fontSize: 18, fontWeight: '900', color: '#FFFFFF' },
  
  content: { padding: 24, paddingBottom: 120, flexGrow: 1 },
  emptyStateContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyIconCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(255,80,80,0.1)', alignItems: 'center', justifyContent: 'center', marginBottom: 20, borderWidth: 2, borderColor: 'rgba(255,80,80,0.2)' },
  emptyTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: 'rgba(255,200,180,0.8)', textAlign: 'center', lineHeight: 22, paddingHorizontal: 20, marginBottom: 32 },
  
  listContainer: { flex: 1, justifyContent: 'flex-start' },
  addressCard: { backgroundColor: 'rgba(60,0,0,0.7)', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,80,80,0.2)', shadowColor: '#000', shadowOpacity: 0.2, elevation: 3, marginBottom: 16 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 16, fontWeight: '900', color: '#FFFFFF', marginLeft: 8, flex: 1 },
  badge: { backgroundColor: 'rgba(255,80,80,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { color: '#FFD700', fontSize: 11, fontWeight: '900' },
  actionButtons: { flexDirection: 'row', gap: 12, marginLeft: 10 },
  actionIcon: { padding: 4 },
  addressText: { fontSize: 14, color: 'rgba(255,200,180,0.8)', lineHeight: 22 },
  addBtn: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.05)', padding: 18, borderRadius: 16, borderStyle: 'dashed', borderWidth: 2, borderColor: 'rgba(255,215,0,0.5)', gap: 10 },
  addBtnText: { color: '#FFD700', fontSize: 16, fontWeight: '900' },
  
  formHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255,80,80,0.2)', backgroundColor: '#1A0000' },
  formTitle: { fontSize: 18, fontWeight: '900', color: '#FFFFFF', marginLeft: 16 },
  formContent: { padding: 16, paddingBottom: 40 },
  pilihAlamatBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,80,80,0.5)', marginBottom: 24, borderStyle: 'dashed' },
  pilihAlamatText: { flex: 1, fontSize: 15, fontWeight: '800', color: '#FFFFFF', marginLeft: 12 },
  sectionFormTitle: { fontSize: 14, fontWeight: '800', color: 'rgba(255,200,180,0.8)', marginBottom: 12, marginLeft: 4 },
  
  inputWrap: { marginBottom: 12 },
  inputField: { backgroundColor: 'rgba(60,0,0,0.7)', borderWidth: 1, borderColor: 'rgba(255,80,80,0.2)', borderRadius: 12, padding: 16, fontSize: 15, color: '#FFFFFF' },
  
  staticMapContainer: { marginTop: 10, marginBottom: 24 },
  staticMapLabel: { fontSize: 13, fontWeight: '800', color: 'rgba(255,200,180,0.8)', marginBottom: 8, marginLeft: 4 },
  staticMapBox: { height: 140, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,80,80,0.2)' },
  btnSubmit: { backgroundColor: '#B23A1F', padding: 16, borderRadius: 12, alignItems: 'center', shadowColor: '#B23A1F', shadowOpacity: 0.3, elevation: 4 },
  btnSubmitText: { color: '#FFF', fontSize: 16, fontWeight: '900' },
  
  mapSearchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingVertical: 12, gap: 12, zIndex: 10, elevation: 5, borderBottomWidth: 1, borderBottomColor: '#E0E0E0' },
  mapSearchInputWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#F5F5F5', borderRadius: 8, height: 44 },
  mapSearchInput: { flex: 1, paddingHorizontal: 10, fontSize: 15, color: '#333' },
  mapArea: { flex: 1, position: 'relative' },
  centerPinWrapper: { position: 'absolute', top: '50%', left: '50%', transform: [{translateX: -100}, {translateY: -75}], alignItems: 'center', zIndex: 10 },
  pinBubble: { backgroundColor: '#B23A1F', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, alignItems: 'center', shadowColor: '#B23A1F', shadowOpacity: 0.4, elevation: 5 },
  pinBubbleTitle: { color: '#FFF', fontSize: 14, fontWeight: '900' },
  pinBubbleSub: { color: '#FFD5C2', fontSize: 11, fontWeight: '600', marginTop: 2 },
  bubbleArrow: { width: 0, height: 0, borderStyle: 'solid', borderLeftWidth: 8, borderRightWidth: 8, borderTopWidth: 10, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: '#B23A1F', marginTop: -1 },
  customPin: { marginTop: -2 },
  mapBottomSheet: { backgroundColor: '#FFFFFF', padding: 20, elevation: 20 },
  
  breadcrumbBox: { backgroundColor: 'rgba(60,0,0,0.8)', padding: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255,80,80,0.2)' },
  breadcrumbTitle: { fontSize: 13, color: 'rgba(255,200,180,0.6)', marginBottom: 8, fontWeight: '700' },
  breadcrumbText: { fontSize: 15, color: '#FFFFFF', marginBottom: 6, marginLeft: 8 },
  breadcrumbActive: { fontSize: 15, fontWeight: '900', color: '#FFD700', marginTop: 4, marginLeft: 8 },
  regionItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: 'rgba(255,80,80,0.1)' },
  regionItemText: { fontSize: 15, color: '#FFFFFF', fontWeight: '600' },
  inputPos: { backgroundColor: 'rgba(60,0,0,0.7)', borderWidth: 1, borderColor: 'rgba(255,80,80,0.5)', borderRadius: 12, padding: 16, fontSize: 18, width: '100%', textAlign: 'center', letterSpacing: 2, marginBottom: 20, color: '#FFFFFF', fontWeight: '800' },
  btnSimpanPos: { backgroundColor: '#B23A1F', paddingVertical: 16, width: '100%', borderRadius: 12, alignItems: 'center' }
});