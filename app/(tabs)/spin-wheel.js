import { useState, useRef, useEffect, useContext, useCallback } from 'react';
import {
  View, Text, Pressable, StyleSheet, Animated,
  Easing, Platform, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Text as SvgText, G, Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { supabase } from '../../lib/supabase';
import { NotifContext } from '../../components/NotifContext';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';
import { X } from 'lucide-react-native';

// ─────────────────────────────────────────────
//  WHEEL CONFIG
// ─────────────────────────────────────────────
const { width: SW } = Dimensions.get('window');
const WS  = Math.min(SW - 32, 320);
const CX  = WS / 2, CY = WS / 2, R = CX - 8;
const N   = 8, DEG = 360 / N;

const SEGMENTS = [
  { lines: ['Coba',  'Lagi'],   poin: 0,    bg: '#7A0000', fg: '#FFAAAA', rim: '#FF3333', accent: '#C00000' },
  { lines: ['+0.05', 'Poin'],  poin: 0.05, bg: '#B85C00', fg: '#FFFFFF', rim: '#FFD700', accent: '#E07000' },
  { lines: ['Coba',  'Lagi'],   poin: 0,    bg: '#550000', fg: '#FFAAAA', rim: '#CC2222', accent: '#880000' },
  { lines: ['+0.10', 'Poin'],  poin: 0.10, bg: '#A06A00', fg: '#FFFFFF', rim: '#FFE066', accent: '#C88000' },
  { lines: ['Coba',  'Lagi'],   poin: 0,    bg: '#7A0000', fg: '#FFAAAA', rim: '#FF3333', accent: '#C00000' },
  { lines: ['+0.05', 'Poin'],  poin: 0.05, bg: '#B85C00', fg: '#FFFFFF', rim: '#FFD700', accent: '#E07000' },
  { lines: ['Coba',  'Lagi'],   poin: 0,    bg: '#550000', fg: '#FFAAAA', rim: '#CC2222', accent: '#880000' },
  { lines: ['+0.25', 'Poin'],  poin: 0.25, bg: '#8B6A00', fg: '#FFFFFF', rim: '#FFD700', accent: '#B8900A' },
];

// ─────────────────────────────────────────────
//  SVG HELPERS
// ─────────────────────────────────────────────
const toRad = (d) => ((d - 90) * Math.PI) / 180;
const pc    = (r, deg) => ({ x: CX + r * Math.cos(toRad(deg)), y: CY + r * Math.sin(toRad(deg)) });

const arcPath = (i) => {
  const a1 = i * DEG, a2 = (i + 1) * DEG;
  const s = pc(R, a1), e = pc(R, a2);
  return `M${CX} ${CY} L${s.x.toFixed(2)} ${s.y.toFixed(2)} A${R} ${R} 0 0 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}Z`;
};
const labelAt = (i) => pc(R * 0.63, (i + 0.5) * DEG);

// ─────────────────────────────────────────────
//  GAME LOGIC & FIX ROTASI
// ─────────────────────────────────────────────
const getLastReset = () => {
  const now = new Date(), r = new Date(now);
  r.setHours(15, 0, 0, 0);
  if (now >= r) return r;
  r.setDate(r.getDate() - 1); return r;
};

// Mode Production (Customer cuma bisa 1x spin sehari)
 const eligible = (lastAt) => !lastAt || new Date(lastAt) < getLastReset();

const nextResetIn = () => {
  const now = new Date(), r = new Date(now);
  r.setHours(15, 0, 0, 0);
  if (now >= r) r.setDate(r.getDate() + 1);
  const d = r - now;
  return `${Math.floor(d / 3600000)}j ${Math.floor((d % 3600000) / 60000)}m`;
};

const pickSeg = (poin) => {
  if (poin === 0)    return [0, 2, 4, 6][Math.floor(Math.random() * 4)];
  if (poin === 0.05) return Math.random() < 0.5 ? 1 : 5;
  if (poin === 0.10) return 3;
  return 7;
};

const calcTarget = (cur, seg) => {
  const sc = (seg + 0.5) * DEG; 
  const targetMod = 360 - sc;   
  
  const cm = ((cur % 360) + 360) % 360; 
  let d    = (targetMod - cm + 360) % 360; 
  
  if (d < 20) d += 360; 
  return cur + d + 5 * 360; 
};

// ─────────────────────────────────────────────
//  COMPONENT
// ─────────────────────────────────────────────
export default function SpinWheelScreen() {
  const router = useRouter();
  const { profile, setProfile } = useContext(NotifContext) || {};

  const [local, setLocal]   = useState({ count: 0, acc: 0, lastAt: null });
  const [busy, setBusy]     = useState(false);
  const [res, setRes]       = useState(null);
  const [timer, setTimer]   = useState('');

  const anim   = useRef(new Animated.Value(0)).current;
  const rotRef = useRef(0);
  const sndRef = useRef(null);
  const pulse  = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!profile) return;
    setLocal({
      count:  profile.spin_count_cycle || 0,
      acc:    Number(profile.spin_poin_cycle || 0),
      lastAt: profile.last_spin_at || null,
    });
  }, [profile]);

  useEffect(() => {
    if (eligible(local.lastAt)) { setTimer(''); return; }
    setTimer(nextResetIn());
    const id = setInterval(() => setTimer(nextResetIn()), 60000);
    return () => clearInterval(id);
  }, [local.lastAt]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.06, duration: 800, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1.0,  duration: 800, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  useEffect(() => () => { sndRef.current?.unloadAsync(); }, []);

  const playSound = useCallback(async () => {
    try {
      const { sound } = await Audio.Sound.createAsync(require('../../assets/sounds/poin_masuk.mp3'));
      sndRef.current = sound;
      await sound.playAsync();
    } catch (_) {}
  }, []);

  const handleSpin = useCallback(async () => {
    if (busy || !eligible(local.lastAt) || !profile) return;
    setBusy(true); setRes(null);
    playSound();

    const newCount = local.count + 1;
    const isFinal  = newCount >= 20;

    let poinResult;
    if (isFinal) {
      poinResult = Math.round(Math.max(0.01, 1.0 - local.acc) * 100) / 100;
    } else {
      const r = Math.random();
      poinResult = r < 0.60 ? 0 : r < 0.80 ? 0.05 : r < 0.95 ? 0.10 : 0.25;
    }

    const seg   = pickSeg(isFinal ? 0.25 : poinResult);
    const toRot = calcTarget(rotRef.current, seg);

    Animated.timing(anim, {
      toValue: toRot, duration: 4500,
      easing: Easing.out(Easing.cubic), useNativeDriver: true,
    }).start(async ({ finished }) => {
      if (!finished) return;
      rotRef.current = toRot;

      if (Platform.OS !== 'web') {
        if (poinResult > 0) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
      }

      const newAcc = isFinal ? 0 : Math.round((local.acc + poinResult) * 100) / 100;
      const label  = poinResult === 0 ? 'Coba Lagi' : `+${poinResult.toFixed(2)} Poin`;

      const db = {
        spin_count_cycle: isFinal ? 0 : newCount,
        spin_poin_cycle:  newAcc,
        last_spin_at:     new Date().toISOString(),
      };
      if (poinResult > 0) {
        db.poin       = parseFloat((Number(profile.poin       || 0) + poinResult).toFixed(2));
        db.total_poin = parseFloat((Number(profile.total_poin || 0) + poinResult).toFixed(2));
      }

      const { data: up } = await supabase.from('profiles').update(db).eq('id', profile.id).select().single();
      if (up && setProfile) setProfile(up);

      await supabase.from('spin_history').insert({
        user_id:    profile.id,
        spin_num:   newCount,
        poin_dapat: poinResult,
        label:      label,
        is_final:   isFinal,
      });

      setLocal({ count: db.spin_count_cycle, acc: db.spin_poin_cycle, lastAt: db.last_spin_at });
      setRes({ poin: poinResult, isFinal, num: newCount });
      setBusy(false);
    });
  }, [busy, local, profile, setProfile, anim, playSound]);

  const spinRot = anim.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] });
  const ok = eligible(local.lastAt);

  return (
    <View style={s.root}>
      <LinearGradient colors={['#200000', '#4A0000', '#1A0000']} style={StyleSheet.absoluteFillObject} />
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>

        <View style={s.header}>
          <Pressable onPress={() => router.back()} style={s.backBtn}>
            <X size={22} color="#FFD700" strokeWidth={2.5} />
          </Pressable>
          <Text style={s.title}>🎡 Spin Harian</Text>
          <View style={{ width: 44 }} />
        </View>

        <View style={s.taglineBox}>
          <Text style={s.tagline}>✨ Keberuntunganmu menanti hari ini!</Text>
          <Text style={s.taglineSub}>1x spin per hari • Reset jam 15:00</Text>
        </View>

        <View style={s.wheelOuter}>
          <View style={s.glowRing} />
          <View style={s.pointer} />

          <Animated.View style={{ transform: [{ rotate: spinRot }] }}>
            <Svg width={WS} height={WS}>
              <Defs>
                <RadialGradient id="hubGrad" cx="50%" cy="50%" r="50%">
                  <Stop offset="0%" stopColor="#FF8800" />
                  <Stop offset="100%" stopColor="#6B0000" />
                </RadialGradient>
              </Defs>

              <Circle cx={CX} cy={CY} r={R + 7} fill="none" stroke="#FFD700" strokeWidth={2} opacity={0.6} />
              <Circle cx={CX} cy={CY} r={R + 4} fill="none" stroke="#FF8800" strokeWidth={1.5} opacity={0.4} />

              {SEGMENTS.map((seg, i) => {
                const lp  = labelAt(i);
                const rot = (i + 0.5) * DEG;
                const fs1 = WS * 0.046;
                const fs2 = WS * 0.038;
                return (
                  <G key={i}>
                    <Path d={arcPath(i)} fill={seg.bg} stroke={seg.rim} strokeWidth={2} />
                    <Path d={arcPath(i)} fill="none" stroke={seg.accent} strokeWidth={0.5} opacity={0.5} />
                    <SvgText x={lp.x} y={lp.y - 6} fontSize={fs1} fontWeight="900" fill={seg.fg} textAnchor="middle" transform={`rotate(${rot},${lp.x},${lp.y})`}>{seg.lines[0]}</SvgText>
                    <SvgText x={lp.x} y={lp.y + 9} fontSize={fs2} fontWeight="800" fill={seg.fg} textAnchor="middle" transform={`rotate(${rot},${lp.x},${lp.y})`}>{seg.lines[1]}</SvgText>
                  </G>
                );
              })}

              <Circle cx={CX} cy={CY} r={26} fill="url(#hubGrad)" />
              <Circle cx={CX} cy={CY} r={26} fill="none" stroke="#FFD700" strokeWidth={2.5} />
              <SvgText x={CX} y={CY - 5} fontSize={13} fontWeight="900" fill="#FFFFFF" textAnchor="middle">NYO</SvgText>
              <SvgText x={CX} y={CY + 9} fontSize={13} fontWeight="900" fill="#FFD700" textAnchor="middle">NYOR</SvgText>
            </Svg>
          </Animated.View>
        </View>

        <View style={s.btnWrap}>
          {ok ? (
            <Animated.View style={[s.btnAnimWrap, busy ? {} : { transform: [{ scale: pulse }] }]}>
              <Pressable onPress={handleSpin} disabled={busy} style={({ pressed }) => [s.btn, pressed && { opacity: 0.88 }]}>
                <LinearGradient colors={busy ? ['#555', '#333'] : ['#FF6600', '#CC2200', '#8B0000']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.btnGrad}>
                  <Text style={s.btnTxt}>{busy ? '🌀  Spinning...' : '🎰  SPIN!'}</Text>
                </LinearGradient>
              </Pressable>
            </Animated.View>
          ) : (
            <View style={s.lockedBox}>
              <Text style={s.lockedTitle}>⏳ Sudah spin hari ini!</Text>
              <Text style={s.lockedSub}>Spin lagi dalam{'  '}<Text style={{ color: '#FFD700', fontWeight: '900' }}>{timer}</Text></Text>
              <Text style={s.lockedHint}>Reset otomatis jam 15:00 setiap hari</Text>
            </View>
          )}
        </View>

        {/* --- POP-UP OVERLAY DENGAN STYLE BARU --- */}
        {res && (
          <View style={s.overlay}>
            <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setRes(null)} />
            <Animated.View style={s.card}>
              <Text style={s.cardEmoji}>{res.poin > 0 ? (res.isFinal ? '🏆' : '🎉') : '😅'}</Text>
              <Text style={s.cardTitle}>{res.poin > 0 ? (res.isFinal ? 'Jackpot!' : 'Selamat!') : 'Coba Lagi!'}</Text>
              
              {res.poin > 0 ? (
                <>
                  <Text style={s.cardSub}>Kamu dapat <Text style={s.cardPoin}>+{res.poin.toFixed(2)} poin</Text></Text>
                  {res.isFinal && (
                    <View style={s.jackpotBadge}>
                      <Text style={s.jackpotBadgeTxt}>🎯 Reward Spesial Terkumpul!</Text>
                    </View>
                  )}
                </>
              ) : (
                <Text style={s.cardSub}>Belum beruntung, coba lagi besok!</Text>
              )}

              <Pressable onPress={() => setRes(null)} style={s.cardBtn}>
                <LinearGradient colors={['#FF6600', '#CC2200']} style={s.cardBtnGrad}>
                  <Text style={s.cardBtnTxt}>Tutup</Text>
                </LinearGradient>
              </Pressable>
            </Animated.View>
          </View>
        )}

      </SafeAreaView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1A0000' },

  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  backBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,215,0,0.12)', borderWidth: 1, borderColor: 'rgba(255,215,0,0.3)', justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '900', color: '#FFD700', textShadowColor: '#FF8800', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 8 },

  taglineBox: { alignItems: 'center', paddingHorizontal: 24, marginBottom: 8 },
  tagline: { fontSize: 14, color: '#FFD700', fontWeight: '800', marginBottom: 3 },
  taglineSub: { fontSize: 11, color: 'rgba(255,200,150,0.65)', fontWeight: '600' },

  wheelOuter: { alignItems: 'center', justifyContent: 'center', marginVertical: 6, position: 'relative' },
  glowRing: { position: 'absolute', width: WS + 30, height: WS + 30, borderRadius: (WS + 30) / 2, backgroundColor: 'transparent', shadowColor: '#FF8800', shadowOpacity: 0.6, shadowRadius: 24, elevation: 0 },
  pointer: { position: 'absolute', top: -30, zIndex: 10, width: 0, height: 0, borderLeftWidth: 14, borderRightWidth: 14, borderTopWidth: 28, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: '#FFD700', shadowColor: '#FFD700', shadowOpacity: 0.9, shadowRadius: 8 },

  btnWrap: { alignItems: 'center', marginTop: 16, paddingHorizontal: 24 },
  btnAnimWrap: { width: '100%' },
  btn: { width: '100%', borderRadius: 22, overflow: 'hidden', elevation: 8, shadowColor: '#FF4400', shadowOpacity: 0.7, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  btnGrad: { paddingVertical: 20, alignItems: 'center' },
  btnTxt: { fontSize: 22, fontWeight: '900', color: '#FFF', letterSpacing: 2, textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 },

  lockedBox: { alignItems: 'center', backgroundColor: 'rgba(255,80,80,0.08)', padding: 22, borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,80,80,0.25)', width: '100%' },
  lockedTitle: { fontSize: 18, fontWeight: '900', color: '#FFD700', marginBottom: 8 },
  lockedSub: { fontSize: 15, color: '#FFF', fontWeight: '700', marginBottom: 6 },
  lockedHint: { fontSize: 11, color: 'rgba(255,200,150,0.6)', fontWeight: '600' },

  // --- STYLE POP-UP & TOMBOL TUTUP YANG BENAR ---
  overlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.7)', zIndex: 100 },
  card: { width: '85%', backgroundColor: '#FFF8F1', borderRadius: 30, padding: 32, alignItems: 'center', elevation: 12 },
  cardEmoji: { fontSize: 58, marginBottom: 10 },
  cardTitle: { fontSize: 26, fontWeight: '900', color: '#3D1A0E', marginBottom: 8 },
  cardSub: { fontSize: 16, color: '#5A2A1A', fontWeight: '600', textAlign: 'center', marginBottom: 10 },
  cardPoin: { color: '#E56041', fontWeight: '900', fontSize: 20 },
  jackpotBadge: { backgroundColor: '#FFF3CD', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1.5, borderColor: '#FFD700', marginBottom: 8 },
  jackpotBadgeTxt: { fontSize: 13, fontWeight: '800', color: '#8B6000' },
  
  cardBtn: { marginTop: 24, width: '100%', alignSelf: 'stretch', borderRadius: 16, overflow: 'hidden', shadowColor: '#E56041', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  cardBtnGrad: { paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  cardBtnTxt: { color: '#FFF', fontWeight: '900', fontSize: 16, letterSpacing: 1 },
});