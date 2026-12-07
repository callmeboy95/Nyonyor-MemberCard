import { useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, LayoutAnimation } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronDown, MessageCircle } from 'lucide-react-native';
import { useRouter } from 'expo-router';

const DAFTAR_ISI = [
  { key: 'pengumpulan', judul: 'Pengumpulan Data', ringkasan: 'Data apa saja yang kami kumpulkan saat Anda mendaftar dan menggunakan aplikasi, seperti nama, nomor HP, email, dan riwayat transaksi.' },
  { key: 'penggunaan', judul: 'Penggunaan Data', ringkasan: 'Bagaimana data Anda dipakai untuk menjalankan program loyalitas, memproses transaksi, dan mengirim notifikasi.' },
  { key: 'keamanan', judul: 'Keamanan', ringkasan: 'Langkah pengamanan data Anda melalui infrastruktur cloud terenkripsi dan kontrol akses yang ketat.' },
  { key: 'hak', judul: 'Hak Pengguna', ringkasan: 'Hak Anda untuk mengakses, memperbarui, atau menghapus data pribadi Anda kapan saja.' },
  { key: 'perubahan', judul: 'Perubahan Kebijakan', ringkasan: 'Kapan dan bagaimana kami menginformasikan perubahan pada Kebijakan Privasi ini.' },
  { key: 'kontak', judul: 'Kontak', ringkasan: 'Cara menghubungi kami jika ada pertanyaan seputar privasi dan data pribadi Anda.' },
];

export default function KebijakanPrivasi() {
  const router = useRouter();
  const [openToc, setOpenToc] = useState(null);

  function toggleToc(key) {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenToc((prev) => (prev === key ? null : key));
  }

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ChevronLeft size={26} color="#3D1A0E" strokeWidth={2.5} />
        </Pressable>
        <Text style={styles.headerTitle}>Kebijakan Privasi</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.effectiveDate}>Berlaku sejak: 1 Juli 2026</Text>

        <Text style={styles.intro}>
          <Text style={styles.bold}>Seblak Nyonyor Since 2020</Text> menghargai kepercayaan Anda dalam menggunakan aplikasi ini. Kebijakan Privasi ini menjelaskan bagaimana kami mengumpulkan, menggunakan, menyimpan, dan melindungi <Text style={styles.bold}>data pribadi</Text> Anda selama menggunakan layanan kami.
        </Text>

        <View style={styles.tocCard}>
          <Text style={styles.tocTitle}>Daftar Isi</Text>
          {DAFTAR_ISI.map((item, index) => {
            const isOpen = openToc === item.key;
            return (
              <View key={item.key} style={[styles.tocItem, index === DAFTAR_ISI.length - 1 && { borderBottomWidth: 0 }]}>
                <Pressable style={styles.tocHeader} onPress={() => toggleToc(item.key)}>
                  <Text style={styles.tocNumber}>{index + 1}</Text>
                  <Text style={styles.tocLabel}>{item.judul}</Text>
                  <ChevronDown size={18} color="#A8795F" style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }} />
                </Pressable>
                {isOpen && <Text style={styles.tocRingkasan}>{item.ringkasan}</Text>}
              </View>
            );
          })}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>1. Pengumpulan Data</Text>
          <Text style={styles.desc}>a. <Text style={styles.bold}>Nama lengkap</Text> yang Anda daftarkan pada akun.</Text>
          <Text style={styles.desc}>b. <Text style={styles.bold}>Nomor HP/WhatsApp</Text> yang digunakan untuk login dan verifikasi akun.</Text>
          <Text style={styles.desc}>c. <Text style={styles.bold}>Alamat email</Text> yang terhubung dengan akun Anda.</Text>
          <Text style={styles.desc}>d. Riwayat transaksi, klaim hadiah, dan perolehan <Text style={styles.bold}>poin loyalitas</Text>.</Text>
          <Text style={styles.desc}>e. Tanggal Anda bergabung sebagai member Seblak Nyonyor Since 2020.</Text>
          <Text style={styles.desc}>f. Foto profil, apabila Anda memilih untuk mengunggahnya sendiri.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>2. Penggunaan Data</Text>
          <Text style={styles.desc}>a. Mengelola akun Anda dan menjalankan program loyalitas (<Text style={styles.bold}>poin</Text>, <Text style={styles.bold}>tier</Text>, dan hadiah).</Text>
          <Text style={styles.desc}>b. Memproses transaksi pembelian dan penukaran hadiah secara akurat.</Text>
          <Text style={styles.desc}>c. Mengirimkan notifikasi terkait promo, info transaksi, dan pembaruan layanan.</Text>
          <Text style={styles.desc}>d. Meningkatkan kualitas layanan, fitur, dan pengalaman pengguna aplikasi.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. Keamanan</Text>
          <Text style={styles.desc}>
            Seluruh data Anda disimpan menggunakan infrastruktur cloud <Text style={styles.bold}>Supabase</Text> yang aman dan <Text style={styles.bold}>terenkripsi</Text>. Kami menerapkan kontrol akses ketat sehingga hanya sistem dan staf yang berwenang yang dapat mengakses data pribadi Anda sesuai kebutuhan operasional.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>4. Hak Pengguna</Text>
          <Text style={styles.desc}>
            Anda berhak meminta <Text style={styles.bold}>penghapusan akun</Text> beserta seluruh data pribadi yang terkait kapan saja melalui menu &quot;Hapus Akun&quot; di dalam aplikasi. Setelah proses ini dilakukan, seluruh data Anda akan dihapus secara permanen dari sistem kami.
          </Text>
          <Text style={styles.desc}>
            Kami tidak menjual, menyewakan, atau membagikan data pribadi Anda kepada pihak ketiga mana pun untuk keperluan komersial. Data hanya digunakan secara internal untuk mendukung operasional Seblak Nyonyor Since 2020.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>5. Perubahan Kebijakan</Text>
          <Text style={styles.desc}>
            Kebijakan Privasi ini dapat diperbarui dari waktu ke waktu mengikuti perkembangan layanan kami. Setiap perubahan akan diinformasikan melalui aplikasi agar Anda selalu mengetahui bagaimana data Anda dikelola.
          </Text>
        </View>

        <View style={[styles.section, { marginBottom: 100 }]}>
          <Text style={styles.sectionTitle}>6. Kontak</Text>
          <Text style={styles.desc}>
            Jika Anda memiliki pertanyaan seputar privasi atau pengelolaan data pribadi Anda, silakan hubungi kami melalui menu &quot;Hubungi Kami&quot; pada aplikasi ini.
          </Text>
        </View>
      </ScrollView>

      <Pressable style={({ pressed }) => [styles.fab, pressed && { opacity: 0.85 }]} onPress={() => router.push('/hubungi-kami')}>
        <MessageCircle size={26} color="#FFF" strokeWidth={2.2} />
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16, backgroundColor: '#FFFFFF' },
  backBtn: { width: 44, height: 44, backgroundColor: '#F7F7F7', borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#1A1A1A' },
  content: { padding: 24, paddingBottom: 60 },

  effectiveDate: { fontSize: 13, color: '#7A1F0E', fontWeight: '800', marginBottom: 16, letterSpacing: 0.2 },

  intro: { fontSize: 15, color: '#333333', lineHeight: 24, marginBottom: 24, fontWeight: '500' },
  bold: { fontWeight: '800', color: '#1A1A1A' },

  tocCard: { backgroundColor: '#F9F9F9', borderRadius: 20, borderWidth: 1, borderColor: '#ECECEC', padding: 18, marginBottom: 28 },
  tocTitle: { fontSize: 16, fontWeight: '900', color: '#1A1A1A', marginBottom: 8 },
  tocItem: { borderBottomWidth: 1, borderBottomColor: '#ECECEC', paddingVertical: 12 },
  tocHeader: { flexDirection: 'row', alignItems: 'center' },
  tocNumber: { width: 22, fontSize: 14, fontWeight: '800', color: '#B23A1F' },
  tocLabel: { flex: 1, fontSize: 15, fontWeight: '700', color: '#1A1A1A' },
  tocRingkasan: { fontSize: 13, color: '#666666', lineHeight: 20, marginTop: 8, paddingLeft: 22, fontWeight: '500' },

  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 17, fontWeight: '900', color: '#1A1A1A', marginBottom: 10 },
  desc: { fontSize: 14, color: '#444444', lineHeight: 24, fontWeight: '500', marginBottom: 8, paddingLeft: 4 },

  fab: {
    position: 'absolute', right: 20, bottom: 28, width: 58, height: 58, borderRadius: 29,
    backgroundColor: '#B23A1F', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
});