import { View, Text, StyleSheet, Pressable, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { X, Info, FileText, ShieldCheck, MessageCircle, Phone, Star, Trash2, ChevronRight } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ModalScreen() {
  const router = useRouter();

  const menuItems = [
    { id: 'tentang', title: 'Tentang Kami', icon: Info, route: '/tentang-kami' },
    { id: 'syarat', title: 'Syarat & Ketentuan', icon: FileText, route: '/syarat-ketentuan' },
    { id: 'privasi', title: 'Kebijakan Privasi', icon: ShieldCheck, route: '/kebijakan-privasi' },
    { id: 'bantuan', title: 'Pusat Bantuan', icon: MessageCircle, route: '/pusat-bantuan' },
    { id: 'hubungi', title: 'Hubungi Kami', icon: Phone, route: '/hubungi-kami' },
    { id: 'rating', title: 'Beri Rating', icon: Star, route: 'rating', isRating: true },
    { id: 'hapus', title: 'Hapus Akun', icon: Trash2, route: '/hapus-akun', isDanger: true },
  ];

  return (
    <SafeAreaView style={styles.container}>
      
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Menu Utama</Text>
        <Pressable 
          style={({pressed}) => [styles.closeBtn, pressed && {opacity: 0.7}]} 
          onPress={() => router.back()}
        >
          <X size={24} color="#3D1A0E" strokeWidth={2.5} />
        </Pressable>
      </View>

      {/* LIST MENU */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {menuItems.map((item, index) => {
          const IconComponent = item.icon;
          const colorIcon = item.isDanger ? '#B33F2C' : '#8A5A45';
          const colorText = item.isDanger ? '#B33F2C' : '#3D1A0E';

          return (
            <View key={item.id}>
              <Pressable
                style={({ pressed }) => [styles.menuItem, pressed && styles.menuItemPressed]}
                onPress={() => {
                  if (item.route === 'rating') {
                    Alert.alert('Terima Kasih!', 'Fitur rating akan mengarahkan ke Play Store/App Store.');
                  } else {
                    // FIX ERROR MERAH: Tambahin "as any" biar TypeScript gak bawel!
                    router.push(item.route as any);
                  }
                }}
              >
                <View style={styles.menuLeft}>
                  <IconComponent size={22} color={colorIcon} strokeWidth={2} />
                  <Text style={[styles.menuTitle, { color: colorText }]}>
                    {item.title}
                  </Text>
                  {item.isRating && <Star size={18} color="#FFD700" fill="#FFD700" style={styles.ratingStar} />}
                </View>
                <ChevronRight size={20} color="#D5C5B5" strokeWidth={2.5} />
              </Pressable>
              
              {index < menuItems.length - 1 && <View style={styles.divider} />}
            </View>
          );
        })}
      </ScrollView>

      {/* FOOTER */}
      <View style={styles.footer}>
        <Text style={styles.versionText}>App Version v1.0.0</Text>
      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingTop: 10, paddingBottom: 20 },
  headerTitle: { fontSize: 26, fontWeight: '900', color: '#3D1A0E', letterSpacing: -0.5 },
  closeBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FAF4EA', justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 40 },
  menuItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 18 },
  menuItemPressed: { opacity: 0.5 },
  menuLeft: { flexDirection: 'row', alignItems: 'center' },
  menuTitle: { fontSize: 16, fontWeight: '800', marginLeft: 16, letterSpacing: 0.2 },
  ratingStar: { marginLeft: 8, marginTop: -2 },
  divider: { height: 1, backgroundColor: '#F2E8DF' },
  footer: { paddingVertical: 24, alignItems: 'center', borderTopWidth: 1, borderColor: '#F2E8DF' },
  versionText: { fontSize: 13, color: '#A89280', fontWeight: '600' },
});