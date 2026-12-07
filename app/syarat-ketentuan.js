import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { useRouter } from 'expo-router';

import { TIERS } from '../lib/tiers';
import { REWARDS } from '../lib/rewards';

const B = (text) => <Text style={styles.bold}>{text}</Text>;

export default function SyaratKetentuan() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        {/* FIX: Pakai router.back() biar balik ke posisi tab terakhir si pelanggan! */}
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ChevronLeft size={26} color="#3D1A0E" strokeWidth={2.5} />
        </Pressable>
        <Text style={styles.headerTitle}>Syarat &amp; Ketentuan</Text>
        <View style={styles.versionBadge}>
          <Text style={styles.versionText}>v01.2026</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.docTitle}>SYARAT DAN KETENTUAN PENGGUNAAN{'\n'}APLIKASI {B('SEBLAK NYONYOR SINCE 2020')}</Text>

        <Text style={styles.intro}>
          Dokumen ini mengatur hubungan hukum antara pengguna (&quot;Pelanggan&quot;) dan pengelola aplikasi {B('Seblak Nyonyor Since 2020')} (&quot;Kami&quot;) sehubungan dengan penggunaan layanan program loyalitas, pemesanan, dan fitur lain di dalam aplikasi. Dengan mengunduh, mendaftar, atau menggunakan aplikasi ini, Pelanggan dinyatakan telah membaca, memahami, dan menyetujui untuk terikat pada seluruh ketentuan yang diatur di bawah ini.
        </Text>

        <View style={styles.pasal}>
          <Text style={styles.pasalTitle}>Pasal 1 - Ketentuan Umum</Text>
          <Text style={styles.desc}>1. Pelanggan bertanggung jawab penuh atas kerahasiaan kata sandi dan keamanan akunnya sendiri.</Text>
          <Text style={styles.desc}>2. Pihak {B('Seblak Nyonyor Since 2020')} tidak akan pernah meminta kata sandi (password) atau kode OTP Pelanggan dengan alasan apa pun.</Text>
          <Text style={styles.desc}>3. Satu nomor telepon hanya dapat didaftarkan untuk satu akun.</Text>
        </View>

        <View style={styles.pasal}>
          <Text style={styles.pasalTitle}>Pasal 2 - Perolehan Poin</Text>
          <Text style={styles.desc}>1. Setiap transaksi senilai Rp10.000 (berlaku kelipatan) yang tercatat lewat pemindaian QR Code Pelanggan di kasir akan menghasilkan 1 (satu) {B('Poin')}.</Text>
          <Text style={styles.desc}>2. Poin yang didapat akan menambah saldo {B('Poin')} (untuk ditukar hadiah kecil) sekaligus {B('Total Poin')} (untuk akumulasi kenaikan tier) secara bersamaan.</Text>
          <Text style={styles.desc}>3. Poin tidak dapat diuangkan, diwariskan, atau ditransfer ke akun pelanggan lain.</Text>
        </View>

        <View style={styles.pasal}>
          <Text style={styles.pasalTitle}>Pasal 3 - Penukaran Poin</Text>
          <Text style={styles.desc}>1. {B('Poin')} dapat ditukarkan dengan hadiah pada menu &quot;Rewards&quot; apabila saldo {B('Poin')} Pelanggan mencukupi syarat hadiah tersebut, dengan katalog sebagai berikut:</Text>
          {REWARDS.map((reward) => (
            <Text key={reward.key} style={styles.descIndent}>- {reward.nama} — {reward.poin} {B('Poin')}</Text>
          ))}
          <Text style={styles.desc}>2. Penukaran hadiah dilakukan dengan menunjukkan QR Code pribadi kepada kasir untuk diproses secara langsung di lokasi.</Text>
          <Text style={styles.desc}>3. Poin yang telah digunakan untuk menukar hadiah akan langsung terpotong dari saldo {B('Poin')} dan tidak dapat dikembalikan (hangus).</Text>
        </View>

        <View style={styles.pasal}>
          <Text style={styles.pasalTitle}>Pasal 4 - Tier Loyalitas</Text>
          <Text style={styles.desc}>1. Tingkatan keanggotaan (&quot;Tier&quot;) ditentukan berdasarkan akumulasi {B('Total Poin')} Pelanggan dan diklaim langsung di kasir melalui menu &quot;Rewards&quot;. Syarat dan hadiah tiap Tier yang berlaku saat ini:</Text>
          {TIERS.map((tier) => (
            <Text key={tier.key} style={styles.descIndent}>- {B(tier.label)} — syarat {tier.target} {B('Total Poin')}, hadiah: {tier.hadiah}</Text>
          ))}
          <Text style={styles.desc}>
            2. Tier {TIERS.filter((t) => t.key !== 'gold').map((t) => t.label).join(' dan ')} yang telah diklaim tidak dapat diklaim ulang (hangus untuk tier tersebut), namun {B('Total Poin')} Pelanggan tidak dikurangi dan tetap terpakai untuk menuju tier berikutnya.
          </Text>
          <Text style={styles.desc}>
            3. Khusus tier {B('Gold')}: klaim hanya tersedia selama periode Ramadhan aktif. Setelah tier {B('Gold')} berhasil diklaim, {B('Total Poin')} akan direset menjadi 0 (nol) dan seluruh riwayat tier yang sudah diklaim ({TIERS.map((t) => t.label).join('/')}) akan dibersihkan, sehingga Pelanggan memulai kembali perjalanan tier dari awal.
          </Text>
        </View>

        <View style={styles.pasal}>
          <Text style={styles.pasalTitle}>Pasal 5 - Pemesanan dan Alamat</Text>
          <Text style={styles.desc}>1. Pelanggan wajib memastikan keakuratan titik koordinat peta dan detail alamat pada menu &quot;Alamat Saya&quot;. Kesalahan pengiriman akibat alamat yang tidak valid bukan merupakan tanggung jawab {B('Seblak Nyonyor Since 2020')}.</Text>
          <Text style={styles.desc}>2. Pesanan yang telah masuk ke sistem dan diproses oleh dapur tidak dapat dibatalkan secara sepihak.</Text>
        </View>

        <View style={styles.pasal}>
          <Text style={styles.pasalTitle}>Pasal 6 - Kebijakan Privasi</Text>
          <Text style={styles.desc}>Data pribadi Pelanggan (seperti nama, nomor HP, dan alamat) hanya digunakan untuk keperluan pemrosesan pesanan, program loyalitas, dan peningkatan layanan. Kami tidak memperjualbelikan data Pelanggan kepada pihak ketiga. Ketentuan lebih lengkap diatur pada halaman &quot;Kebijakan Privasi&quot;.</Text>
        </View>

        <View style={[styles.pasal, { marginBottom: 48 }]}>
          <Text style={styles.pasalTitle}>Pasal 7 - Hak Perusahaan dan Perubahan Ketentuan</Text>
          <Text style={styles.desc}>1. {B('Seblak Nyonyor Since 2020')} berhak membekukan akun, membatalkan Poin, atau menarik kembali hadiah apabila ditemukan indikasi kecurangan, penyalahgunaan bug aplikasi, atau pelanggaran terhadap Syarat dan Ketentuan ini.</Text>
          <Text style={styles.desc}>2. Syarat dan Ketentuan ini dapat berubah sewaktu-waktu tanpa pemberitahuan sebelumnya. Perubahan berlaku efektif sejak dipublikasikan pada halaman ini.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16 },
  backBtn: { width: 44, height: 44, backgroundColor: '#F7F7F7', borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#1A1A1A' },
  versionBadge: { backgroundColor: '#1A1A1A', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  versionText: { color: '#FFF', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  content: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 60 },

  docTitle: { fontSize: 16, fontWeight: '900', color: '#1A1A1A', textAlign: 'left', lineHeight: 24, marginBottom: 16 },
  bold: { fontWeight: '800', color: '#1A1A1A' },

  intro: { fontSize: 13.5, color: '#333333', lineHeight: 22, marginBottom: 26, fontWeight: '500', textAlign: 'left' },

  pasal: { marginBottom: 22, borderTopWidth: 1, borderTopColor: '#EDEDED', paddingTop: 16 },
  pasalTitle: { fontSize: 15, fontWeight: '900', color: '#1A1A1A', marginBottom: 8, textAlign: 'left' },
  desc: { fontSize: 13.5, color: '#333333', lineHeight: 21, fontWeight: '500', marginBottom: 6, textAlign: 'left' },
  descIndent: { fontSize: 13.5, color: '#1A1A1A', lineHeight: 20, fontWeight: '600', marginBottom: 4, paddingLeft: 14, textAlign: 'left' },
});