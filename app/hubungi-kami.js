import { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, Headset, Gift, ShieldCheck, Trophy, Phone, RotateCcw, MessageCircle } from 'lucide-react-native';
import { useRouter } from 'expo-router';

import { supabase } from '../lib/supabase';
import { FAQS, CATEGORIES } from '../lib/faq';

const MENU_ITEMS = [
  { key: 'poin', label: 'Poin & Hadiah', icon: Gift, color: '#E56041' },
  { key: 'akun', label: 'Akun & Keamanan', icon: ShieldCheck, color: '#2E8B57' },
  { key: 'tier', label: 'Tier & Klaim', icon: Trophy, color: '#B8860B' }, 
  { key: 'cs', label: 'Hubungi CS', icon: Phone, color: '#3D6EB2' },
];

function toWhatsappNumber(noHp) {
  const digits = (noHp ?? '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return `62${digits}`;
}

function formatTime(date) {
  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

export default function HubungiKami() {
  const router = useRouter();
  const scrollRef = useRef(null);

  const [adminNoHp, setAdminNoHp] = useState(null);
  const [messages, setMessages] = useState([]);
  const [stage, setStage] = useState('menu');
  const [activeCategory, setActiveCategory] = useState(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      let firstName = 'Sobat';
      if (user) {
        const { data } = await supabase.from('profiles').select('nama').eq('id', user.id).single();
        if (data?.nama) firstName = data.nama.split(' ')[0];
      }
      const { data: admin } = await supabase.from('profiles').select('no_hp').eq('role', 'kasir').limit(1).maybeSingle();
      setAdminNoHp(admin?.no_hp ?? null);
      setMessages([
        // Sapaan Nyo-Bot udah di-upgrade ke branding baru!
        { id: 'greet', from: 'bot', kind: 'text', text: `Halo ${firstName}! \u{1F44B} Aku Nyo-Bot, asisten digital Seblak Nyonyor Since 2020. Ada yang bisa aku bantu?`, time: new Date() },
      ]);
    })();
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages, stage]);

  function pushMessage(from, kind, text) {
    setMessages((prev) => [...prev, { id: `${from}-${prev.length}-${Date.now()}`, from, kind, text, time: new Date() }]);
  }

  function handleMenuPress(item) {
    pushMessage('user', 'text', item.label);

    if (item.key === 'cs') {
      const waNumber = toWhatsappNumber(adminNoHp);
      setTimeout(() => {
        pushMessage('bot', 'cs', waNumber ? `+${waNumber}` : 'Nomor CS belum tersedia saat ini.');
      }, 300);
      setStage('answered');
      return;
    }

    setTimeout(() => {
      pushMessage('bot', 'text', `Baik, ini beberapa pertanyaan seputar "${item.label}". Silakan pilih salah satu di bawah ini:`);
    }, 300);
    setActiveCategory(item.key);
    setStage('questions');
  }

  function handleQuestionPress(faq) {
    pushMessage('user', 'text', faq.q);
    setTimeout(() => {
      pushMessage('bot', 'text', faq.a);
    }, 300);
    setStage('answered');
  }

  function handleReset() {
    setActiveCategory(null);
    setStage('menu');
    pushMessage('bot', 'text', 'Oke, silakan pilih topik lain yang ingin kamu tanyakan \u{1F60A}');
  }

  function handleOpenWhatsapp() {
    const waNumber = toWhatsappNumber(adminNoHp);
    if (!waNumber) return;
    Linking.openURL(`https://wa.me/${waNumber}`);
  }

  const activeCategoryLabel = CATEGORIES.find((c) => c.key === activeCategory)?.label;
  const questionsForCategory = FAQS.filter((f) => f.category === activeCategory);

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ChevronLeft size={24} color="#3D1A0E" strokeWidth={2.5} />
        </Pressable>
        <View style={styles.headerBotWrap}>
          <View style={styles.headerBotAvatar}><Headset size={20} color="#FFF" /></View>
          <View>
            <Text style={styles.headerTitle}>Nyo-Bot</Text>
            <Text style={styles.headerSubtitle}>Asisten digital • Online</Text>
          </View>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView ref={scrollRef} style={styles.chatArea} contentContainerStyle={styles.chatContent} showsVerticalScrollIndicator={false}>
        {messages.map((msg) => (
          <ChatBubble key={msg.id} message={msg} onOpenWhatsapp={handleOpenWhatsapp} />
        ))}
      </ScrollView>

      <View style={styles.panel}>
        {stage === 'menu' && (
          <View style={styles.menuGrid}>
            {MENU_ITEMS.map((item) => (
              <Pressable key={item.key} style={({ pressed }) => [styles.menuCard, pressed && { opacity: 0.7 }]} onPress={() => handleMenuPress(item)}>
                <View style={[styles.menuIconWrap, { backgroundColor: item.color }]}>
                  <item.icon size={26} color="#FFF" strokeWidth={2} />
                </View>
                <Text style={styles.menuLabel}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
        )}

        {stage === 'questions' && (
          <View>
            <Text style={styles.panelTitle}>{activeCategoryLabel}</Text>
            <ScrollView style={{ maxHeight: 220 }} showsVerticalScrollIndicator={false}>
              {questionsForCategory.map((faq, index) => (
                <Pressable key={index} style={styles.questionRow} onPress={() => handleQuestionPress(faq)}>
                  <Text style={styles.questionText}>{faq.q}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {stage !== 'menu' && (
          <Pressable style={({ pressed }) => [styles.resetBtn, pressed && { opacity: 0.7 }]} onPress={handleReset}>
            <RotateCcw size={16} color="#B23A1F" strokeWidth={2.5} />
            <Text style={styles.resetBtnText}>Ganti Pertanyaan</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

function ChatBubble({ message, onOpenWhatsapp }) {
  const isUser = message.from === 'user';

  if (message.kind === 'cs') {
    return (
      <View style={[styles.bubbleRow, styles.bubbleRowLeft]}>
        <View style={styles.botAvatarSmall}><Headset size={16} color="#FFF" /></View>
        <View>
          <View style={[styles.bubble, styles.bubbleBot, styles.csBubble]}>
            <Text style={styles.bubbleTextBot}>Silakan hubungi CS kami melalui WhatsApp berikut:</Text>
            <Text style={styles.csNumber}>{message.text}</Text>
            <Pressable style={({ pressed }) => [styles.waBtn, pressed && { opacity: 0.8 }]} onPress={onOpenWhatsapp}>
              <MessageCircle size={16} color="#FFF" />
              <Text style={styles.waBtnText}>Buka WhatsApp</Text>
            </Pressable>
          </View>
          <Text style={[styles.timeText, styles.timeTextLeft]}>{formatTime(message.time)}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.bubbleRow, isUser ? styles.bubbleRowRight : styles.bubbleRowLeft]}>
      {!isUser && <View style={styles.botAvatarSmall}><Headset size={16} color="#FFF" /></View>}
      <View>
        <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleBot]}>
          <Text style={isUser ? styles.bubbleTextUser : styles.bubbleTextBot}>{message.text}</Text>
        </View>
        <Text style={[styles.timeText, isUser ? styles.timeTextRight : styles.timeTextLeft]}>{formatTime(message.time)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F0EDE8' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#EADCD0' },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerBotWrap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerBotAvatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#B23A1F', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '900', color: '#3D1A0E' },
  headerSubtitle: { fontSize: 11, fontWeight: '600', color: '#2E8B57', marginTop: 1 },

  chatArea: { flex: 1 },
  chatContent: { padding: 16, paddingBottom: 24 },

  bubbleRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 16, gap: 8 },
  bubbleRowLeft: { justifyContent: 'flex-start' },
  bubbleRowRight: { justifyContent: 'flex-end', alignSelf: 'flex-end' },
  botAvatarSmall: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#B23A1F', alignItems: 'center', justifyContent: 'center' },

  bubble: { maxWidth: 260, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12 },
  bubbleBot: { backgroundColor: '#FFF', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#EADCD0' },
  bubbleUser: { backgroundColor: '#B23A1F', borderBottomRightRadius: 4 },
  bubbleTextBot: { fontSize: 14, color: '#3D1A0E', lineHeight: 21, fontWeight: '500' },
  bubbleTextUser: { fontSize: 14, color: '#FFF', lineHeight: 21, fontWeight: '600' },

  csBubble: { maxWidth: 260 },
  csNumber: { fontSize: 16, fontWeight: '900', color: '#B23A1F', marginTop: 8 },
  waBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#25D366', borderRadius: 12, paddingVertical: 10, marginTop: 12 },
  waBtnText: { color: '#FFF', fontSize: 13, fontWeight: '800' },

  timeText: { fontSize: 10, color: '#A8795F', fontWeight: '600', marginTop: 4 },
  timeTextLeft: { textAlign: 'left', paddingLeft: 4 },
  timeTextRight: { textAlign: 'right', paddingRight: 4 },

  panel: { backgroundColor: '#FFF', borderTopWidth: 1, borderTopColor: '#EADCD0', padding: 16, paddingBottom: 24 },
  panelTitle: { fontSize: 13, fontWeight: '900', color: '#8A5A45', marginBottom: 10, letterSpacing: 0.3 },

  menuGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  menuCard: { width: '48%', backgroundColor: '#FFF8F1', borderRadius: 16, alignItems: 'center', paddingVertical: 16, borderWidth: 1, borderColor: '#F2D7C2' },
  menuIconWrap: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  menuLabel: { fontSize: 13, fontWeight: '800', color: '#3D1A0E', textAlign: 'center' },

  questionRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F2D7C2' },
  questionText: { fontSize: 14, fontWeight: '700', color: '#B23A1F', textDecorationLine: 'underline' },

  resetBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 14, paddingVertical: 12, borderRadius: 14, backgroundColor: '#FFF1E6', borderWidth: 1.5, borderColor: '#F2D7C2' },
  resetBtnText: { fontSize: 13, fontWeight: '800', color: '#B23A1F' },
});