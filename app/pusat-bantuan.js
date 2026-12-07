import { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, LayoutAnimation, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, Search, ChevronDown, MessageCircle, MapPin } from 'lucide-react-native';
import { useRouter } from 'expo-router';

import { supabase } from '../lib/supabase';
import { FAQS, CATEGORIES } from '../lib/faq';

const TABS = [{ key: 'semua', label: 'Semua' }, ...CATEGORIES];
const ALAMAT_SINGKAT = 'Belakang Pasar, Jl. Kebun Pisang, Ps. Baru, Kedondong, Pesawaran';

export default function PusatBantuan() {
  const router = useRouter();
  const [nama, setNama] = useState('');
  const [activeTab, setActiveTab] = useState('semua');
  const [search, setSearch] = useState('');
  const [openIndex, setOpenIndex] = useState(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from('profiles').select('nama').eq('id', user.id).single();
      if (data?.nama) setNama(data.nama.split(' ')[0]);
    })();
  }, []);

  const filteredFaqs = useMemo(() => {
    const query = search.trim().toLowerCase();
    return FAQS.filter((faq) => {
      const matchTab = activeTab === 'semua' || faq.category === activeTab;
      const matchSearch = !query || faq.q.toLowerCase().includes(query) || faq.a.toLowerCase().includes(query);
      return matchTab && matchSearch;
    });
  }, [activeTab, search]);

  function toggleFaq(key) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenIndex((prev) => (prev === key ? null : key));
  }

  return (
    <SafeAreaView style={styles.root} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <ChevronLeft size={24} color="#FFF" strokeWidth={2.5} />
          </Pressable>
          <Text style={styles.headerTitle}>Pusat Bantuan</Text>
          <View style={{ width: 40 }} />
        </View>
        <Text style={styles.greeting}>Halo, {nama || 'Sobat Seblak Nyonyor Since 2020'}! Ada yang bisa kami bantu?</Text>

        <View style={styles.searchBar}>
          <Search size={20} color="#A8795F" />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari pertanyaan..."
            placeholderTextColor="#B89A87"
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsRow} contentContainerStyle={styles.tabsContent}>
        {TABS.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <Pressable key={tab.key} style={[styles.tabChip, active && styles.tabChipActive]} onPress={() => setActiveTab(tab.key)}>
              <Text style={[styles.tabChipText, active && styles.tabChipTextActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView style={styles.faqScroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {filteredFaqs.length === 0 ? (
          <Text style={styles.emptyText}>Tidak ada pertanyaan yang cocok. Coba kata kunci lain.</Text>
        ) : (
          filteredFaqs.map((faq, index) => {
            const key = `${faq.category}-${index}`;
            const isOpen = openIndex === key;
            return (
              <Pressable key={key} style={styles.faqCard} onPress={() => toggleFaq(key)}>
                <View style={styles.faqHeader}>
                  <Text style={styles.faqQuestion}>{faq.q}</Text>
                  <ChevronDown size={18} color="#A8795F" style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }} />
                </View>
                {isOpen && <Text style={styles.faqAnswer}>{faq.a}</Text>}
              </Pressable>
            );
          })
        )}

        <Text style={styles.contactSectionTitle}>HUBUNGI KAMI</Text>

        <Pressable style={styles.contactItem} onPress={() => router.push('/hubungi-kami')}>
          <View style={[styles.contactIconWrap, { backgroundColor: '#25D366' }]}>
            <MessageCircle size={20} color="#FFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.contactLabel}>Chat via WhatsApp</Text>
            <Text style={styles.contactSub}>Senin-Minggu, 10.00-21.00 WIB</Text>
          </View>
        </Pressable>

        <Pressable style={styles.contactItem} onPress={() => router.push('/hubungi-kami')}>
          <View style={[styles.contactIconWrap, { backgroundColor: '#B23A1F' }]}>
            <MapPin size={20} color="#FFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.contactLabel}>Kunjungi Warung</Text>
            <Text style={styles.contactSub}>{ALAMAT_SINGKAT}</Text>
          </View>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFF8F1' },
  header: { backgroundColor: '#B23A1F', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '900', color: '#FFF' },
  greeting: { fontSize: 19, fontWeight: '800', color: '#FFF', marginBottom: 16, lineHeight: 26 },

  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 16, paddingHorizontal: 16, height: 52, gap: 10 },
  searchInput: { flex: 1, fontSize: 15, color: '#3D1A0E', fontWeight: '600' },

  tabsRow: { flexGrow: 0, backgroundColor: '#FFF8F1' },
  tabsContent: { paddingHorizontal: 20, paddingVertical: 14, gap: 10 },
  tabChip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, backgroundColor: '#FFF', borderWidth: 1.5, borderColor: '#F2D7C2', marginRight: 10 },
  tabChipActive: { backgroundColor: '#B23A1F', borderColor: '#B23A1F' },
  tabChipText: { fontSize: 13, fontWeight: '700', color: '#8A5A45' },
  tabChipTextActive: { color: '#FFF' },

  faqScroll: { flex: 1 },

  content: { paddingHorizontal: 20, paddingBottom: 50 },
  emptyText: { fontSize: 14, color: '#8A5A45', textAlign: 'center', marginTop: 30, fontWeight: '600' },

  faqCard: { backgroundColor: '#FFF', borderRadius: 18, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: '#EADCD0' },
  faqHeader: { flexDirection: 'row', alignItems: 'flex-start' },
  faqQuestion: { flex: 1, fontSize: 15, fontWeight: '800', color: '#3D1A0E', marginRight: 8, lineHeight: 21 },
  faqAnswer: { fontSize: 13.5, color: '#8A5A45', lineHeight: 21, fontWeight: '500', marginTop: 12 },

  contactSectionTitle: { fontSize: 13, fontWeight: '900', color: '#A8795F', letterSpacing: 1, marginTop: 12, marginBottom: 14 },
  contactItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', borderRadius: 18, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#EADCD0', gap: 14 },
  contactIconWrap: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  contactLabel: { fontSize: 15, fontWeight: '800', color: '#3D1A0E', marginBottom: 2 },
  contactSub: { fontSize: 12.5, color: '#8A5A45', fontWeight: '600' },
});