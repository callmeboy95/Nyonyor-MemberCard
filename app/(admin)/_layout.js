import { Tabs } from 'expo-router';
import { Home, Megaphone, Radio, Activity } from 'lucide-react-native';
import { View, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context'; 

function CustomTabBarIcon({ children, focused }) {
  return (
    <View style={[styles.iconContainer, focused && styles.iconContainerFocused]}>
      {children}
    </View>
  );
}

export default function AdminLayout() {
  const insets = useSafeAreaInsets(); 

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: '#E56041',
        tabBarInactiveTintColor: '#A8795F',
        tabBarStyle: [styles.tabBar, { bottom: insets.bottom + 5 }], 
        tabBarLabelStyle: styles.tabBarLabel,
        sceneContainerStyle: { backgroundColor: '#FFF5F0' } 
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, focused }) => {
            return (
              <CustomTabBarIcon focused={focused}>
                <Home size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
              </CustomTabBarIcon>
            );
          },
        }}
      />
      
      <Tabs.Screen
        name="live-monitoring"
        options={{
          title: 'Monitoring',
          tabBarIcon: ({ color, focused }) => {
            return (
              <CustomTabBarIcon focused={focused}>
                <Activity size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
              </CustomTabBarIcon>
            );
          },
        }}
      />
      
      <Tabs.Screen
        name="kirim-notif"
        options={{
          title: 'Kirim Notif',
          tabBarIcon: ({ color, focused }) => {
            return (
              <CustomTabBarIcon focused={focused}>
                <Megaphone size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
              </CustomTabBarIcon>
            );
          },
        }}
      />

      <Tabs.Screen
        name="kelola-broadcast"
        options={{
          title: 'Broadcast',
          tabBarIcon: ({ color, focused }) => {
            return (
              <CustomTabBarIcon focused={focused}>
                <Radio size={22} color={color} strokeWidth={focused ? 2.5 : 2} />
              </CustomTabBarIcon>
            );
          },
        }}
      />
      
      {/* --- MANTRA PENYEMBUNYI HALAMAN DARI NAVBAR --- */}
      <Tabs.Screen name="tambah-user" options={{ href: null, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="spin-history-pelanggan" options={{ href: null, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="index" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: Platform.OS === 'ios' ? 85 : 70,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F2D7C2',
    elevation: 15,
    shadowColor: '#5C3A21',
    shadowOpacity: 0.08,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: -5 },
    paddingBottom: Platform.OS === 'ios' ? 25 : 8,
    paddingTop: 8,
  },
  tabBarLabel: { fontSize: 11, fontWeight: '700', marginTop: 4 },
  iconContainer: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 16 },
  iconContainerFocused: { backgroundColor: '#FFF1E6' },
});