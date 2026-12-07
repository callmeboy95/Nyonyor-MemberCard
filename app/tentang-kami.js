import { useRouter } from "expo-router";
import {
  ChevronLeft,
  Heart,
  MapPin,
  Sparkles,
  Star,
} from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function TentangKami() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ChevronLeft size={26} color="#3D1A0E" strokeWidth={2.5} />
        </Pressable>
        <Text style={styles.headerTitle}>Tentang Kami</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroSection}>
          <Text style={styles.heroTitle}>Seblak Nyonyor Since 2020</Text>
          <Text style={styles.heroSubtitle}>
            Berdiri sejak 2020 — lebih dari sekadar pedas, ini soal selera dan
            kualitas.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Heart size={20} color="#E56041" />
            <Text style={styles.cardTitle}>Cerita Kami</Text>
          </View>
          <Text style={styles.desc}>
            Berdiri sejak tahun 2020, Seblak Nyonyor Since 2020 berawal dari kecintaan
            kami terhadap kuliner nusantara yang kaya rempah, hadir untuk
            mendefinisikan ulang standar rasa seblak. Kami percaya bahwa rasa
            pedas harus selalu diimbangi dengan kaldu gurih dan isian premium
            yang 100% fresh setiap harinya.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <MapPin size={20} color="#B23A1F" />
            <Text style={styles.cardTitle}>Alamat Warung</Text>
          </View>
          <Text style={styles.desc}>
            Belakang Pasar, Jl. Kebun Pisang, Jalan Pasar Ikan, Ps. Baru, Kec.
            Kedondong, Kabupaten Pesawaran, Lampung 35368
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Star size={20} color="#E2B13C" />
            <Text style={styles.cardTitle}>Komitmen Kualitas</Text>
          </View>
          {/* FIX: Tanda kutip diganti pakai &quot; biar ESLint nggak ngamuk! */}
          <Text style={styles.desc}>
            Setiap porsi Seblak Nyonyor Since 2020 diracik secara presisi. Dari kerupuk
            pilihan, makaroni, hingga aneka *topping* laut dan daging, semuanya
            melewati proses *Quality Control* yang ketat. Kami memastikan setiap
            suapan memberikan sensasi &quot;Nyo-Nyor&quot; yang bikin ketagihan.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Sparkles size={20} color="#E56041" />
            <Text style={styles.cardTitle}>Aplikasi Nyo-Nyor App</Text>
          </View>
          <Text style={styles.desc}>
            Aplikasi ini dibangun khusus untuk Sahabat Nyo-Nyor. Dapatkan
            kemudahan memesan langsung dari genggaman, kumpulkan Poin Loyalitas
            di setiap transaksi, Dan jadikanlah dirimu sebagai sahabat nyonyor
            sejati dengan menjadi member VVIP.
          </Text>
        </View>

        <Text style={styles.footerText}>© Seblak Nyonyor Since 2020</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#FFF8F1" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  backBtn: {
    width: 44,
    height: 44,
    backgroundColor: "#FFF",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#3D1A0E",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  headerTitle: { fontSize: 20, fontWeight: "900", color: "#3D1A0E" },
  content: { padding: 24, paddingBottom: 40 },
  heroSection: { marginBottom: 30, alignItems: "center" },
  heroTitle: {
    fontSize: 32,
    fontWeight: "900",
    color: "#E56041",
    marginBottom: 8,
    textAlign: "center"
  },
  heroSubtitle: {
    fontSize: 16,
    color: "#8A5A45",
    textAlign: "center",
    fontWeight: "500",
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#F2D7C2",
    shadowColor: "#5A2A1A",
    shadowOpacity: 0.03,
    shadowRadius: 10,
    elevation: 2,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  cardTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#3D1A0E",
    marginLeft: 10,
  },
  desc: { fontSize: 15, color: "#8A5A45", lineHeight: 24, fontWeight: "500" },
  footerText: {
    textAlign: "center",
    marginTop: 30,
    fontSize: 13,
    color: "#A8795F",
    fontWeight: "600",
  },
});