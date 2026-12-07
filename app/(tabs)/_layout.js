import { Tabs } from 'expo-router';
import { Home, Gift, ScanLine, History, User } from 'lucide-react-native';
import { View, StyleSheet, Platform } from 'react-native';
import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { NotifContext } from '../../components/NotifContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context'; 
import * as NavigationBar from 'expo-navigation-bar'; // <-- IMPORT BARU BUAT WARNA NAVIGASI

import { Audio } from 'expo-av';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: true,
  }),
});

function formatWaktu(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  const bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${date.getDate()} ${bulan[date.getMonth()]}, ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function CustomTabBarIcon({ children, focused }) {
  return (
    <View style={[styles.iconContainer, focused && styles.iconContainerFocused]}>
      {children}
    </View>
  );
}

function CenterTabBarIcon({ focused }) {
  return (
    <View style={styles.centerIconWrapper}>
      <View style={[styles.centerIconOval, focused && styles.centerIconOvalFocused]}>
        <ScanLine size={28} color="#FFFFFF" strokeWidth={2.5} />
      </View>
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets(); 
  const [notifications, setNotifications] = useState([]);
  const [profile, setProfile] = useState(null); 
  const [hiddenNotifs, setHiddenNotifs] = useState([]);

  // BIKIN NAVIGASI HP JADI HITAM SOLID BIAR NYATU SAMA BACKGROUND
  useEffect(() => {
    if (Platform.OS === 'android') {
      NavigationBar.setBackgroundColorAsync('#1A0000');
      NavigationBar.setButtonStyleAsync('light');
    }
  }, []);

  const playNotifSound = async () => {
    try {
      const { sound } = await Audio.Sound.createAsync(
        require('../../assets/sounds/notifikasi_pemberitahuan.mp3')
      );
      await sound.playAsync();
    } catch (error) {
      console.log("Gagal muter suara notif:", error);
    }
  };

  useEffect(() => {
    let channelNotif = null;
    let channelProfile = null;

    const setupGlobalData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      if (existingStatus !== 'granted') {
        await Notifications.requestPermissionsAsync();
      }

      const { data: profileData } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (profileData) setProfile(profileData);

      const savedHidden = await AsyncStorage.getItem('hidden_notifs');
      const hiddenArray = savedHidden ? JSON.parse(savedHidden) : [];
      setHiddenNotifs(hiddenArray);

      const { data: notifData } = await supabase
        .from('notifikasi')
        .select('id, title, deskripsi, foto, created_at')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false });

      if (notifData) {
        const filteredNotifs = notifData.filter((n) => !hiddenArray.includes(n.id));
        setNotifications(filteredNotifs.map(n => ({
          id: n.id, title: n.title, desc: n.deskripsi, foto: n.foto, time: formatWaktu(n.created_at)
        })));
      }

      await supabase.removeAllChannels();

      channelNotif = supabase.channel(`realtime_notif_${user.id}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifikasi', filter: `customer_id=eq.${user.id}` }, (payload) => {
          playNotifSound();
          Notifications.scheduleNotificationAsync({
            content: { title: payload.new.title, body: payload.new.deskripsi || 'Ada pemberitahuan baru!', data: { id: payload.new.id } },
            trigger: null,
          });
          setNotifications(prev => [{
            id: payload.new.id, title: payload.new.title, desc: payload.new.deskripsi, foto: payload.new.foto, time: formatWaktu(payload.new.created_at)
          }, ...prev]);
        })
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'notifikasi', filter: `customer_id=eq.${user.id}` }, (payload) => {
          setNotifications(prev => prev.filter(n => n.id !== payload.old.id));
        })
        .subscribe();
        
      channelProfile = supabase.channel(`realtime_profile_${user.id}`)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` }, (payload) => {
          setProfile(payload.new);
        })
        .subscribe();
    };

    setupGlobalData();

    return () => {
      if (channelNotif) supabase.removeChannel(channelNotif);
      if (channelProfile) supabase.removeChannel(channelProfile);
    };
  }, []);

  const deleteNotif = async (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    const newHidden = [...hiddenNotifs, id];
    setHiddenNotifs(newHidden);
    await AsyncStorage.setItem('hidden_notifs', JSON.stringify(newHidden));
  };

  return (
    <NotifContext.Provider value={{ notifications, deleteNotif, profile, setProfile }}>
      <Tabs screenOptions={{ 
        headerShown: false, 
        tabBarShowLabel: true, 
        tabBarActiveTintColor: '#FFD700', 
        tabBarInactiveTintColor: 'rgba(255,200,180,0.6)', 
        tabBarStyle: [styles.tabBar, { bottom: insets.bottom }], // <-- FIX: Pas mepet di atas tombol navigasi
        tabBarLabelStyle: styles.tabBarLabel 
      }}>
        <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color, focused }) => ( <CustomTabBarIcon focused={focused}><Home size={22} color={color} strokeWidth={focused ? 2.5 : 2} /></CustomTabBarIcon> ) }} />
        <Tabs.Screen name="tukar-hadiah" options={{ title: 'Rewards', tabBarIcon: ({ color, focused }) => ( <CustomTabBarIcon focused={focused}><Gift size={22} color={color} strokeWidth={focused ? 2.5 : 2} /></CustomTabBarIcon> ) }} />
        <Tabs.Screen name="qrcode" options={{ title: 'QR Code', tabBarIcon: ({ focused }) => <CenterTabBarIcon focused={focused} />, tabBarLabelStyle: { ...styles.tabBarLabel, color: '#B23A1F', fontWeight: '900', marginTop: 4 } }} />
        <Tabs.Screen name="riwayat" options={{ title: 'History', tabBarIcon: ({ color, focused }) => ( <CustomTabBarIcon focused={focused}><History size={22} color={color} strokeWidth={focused ? 2.5 : 2} /></CustomTabBarIcon> ) }} />
        <Tabs.Screen name="profil" options={{ title: 'Profile', tabBarIcon: ({ color, focused }) => ( <CustomTabBarIcon focused={focused}><User size={22} color={color} strokeWidth={focused ? 2.5 : 2} /></CustomTabBarIcon> ) }} />
        <Tabs.Screen name="klaim-qr" options={{ href: null }} />
        <Tabs.Screen name="edit-profil" options={{ href: null }} />
        <Tabs.Screen name="alamat" options={{ href: null }} />
        <Tabs.Screen name="spin-wheel" options={{ href: null }} />
      </Tabs>
    </NotifContext.Provider>
  );
}

const styles = StyleSheet.create({
  tabBar: { position: 'absolute', left: 0, right: 0, height: Platform.OS === 'ios' ? 85 : 70, backgroundColor: '#1A0000', borderTopWidth: 1, borderTopColor: 'rgba(255,80,80,0.15)', elevation: 15, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 15, shadowOffset: { width: 0, height: -5 }, paddingBottom: Platform.OS === 'ios' ? 25 : 8, paddingTop: 8 },
  tabBarLabel: { fontSize: 11, fontWeight: '700', marginTop: 4 },
  iconContainer: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 16 },
  iconContainerFocused: { backgroundColor: 'rgba(255,215,0,0.12)' },
  centerIconWrapper: { position: 'absolute', top: -22, justifyContent: 'center', alignItems: 'center' },
  centerIconOval: { width: 68, height: 46, borderRadius: 24, backgroundColor: '#B23A1F', justifyContent: 'center', alignItems: 'center', borderWidth: 4, borderColor: '#FFF8F1', shadowColor: '#B23A1F', shadowOpacity: 0.4, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  centerIconOvalFocused: { backgroundColor: '#8E2C16' }
});