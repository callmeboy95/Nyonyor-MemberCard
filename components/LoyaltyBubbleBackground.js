// LoyaltyBubbleBackground.js
// Animasi background identik dengan halaman Home
// Pakai Math.random() langsung (bukan seed) agar pergerakan sama persis

import { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SCREEN_HEIGHT = Dimensions.get('window').height;

// ---------- LAPIS 1: GELEMBUNG POIN ----------
const BUBBLE_LABELS = ['★', '+10', '♥', '+5', '🔥', '+20', '✦', '+1', '💥', '×2', '⚡', '+50'];
const BUBBLE_COLORS = [
  { bg: 'rgba(255, 60, 60, 0.15)', border: 'rgba(255, 80, 80, 0.5)', text: 'rgba(255, 120, 120, 0.9)' },
  { bg: 'rgba(255, 140, 0, 0.15)', border: 'rgba(255, 160, 40, 0.5)', text: 'rgba(255, 180, 60, 0.9)' },
  { bg: 'rgba(255, 215, 0, 0.15)', border: 'rgba(255, 215, 0, 0.5)', text: 'rgba(255, 230, 80, 0.9)' },
  { bg: 'rgba(200, 0, 0, 0.12)', border: 'rgba(220, 30, 30, 0.4)', text: 'rgba(255, 80, 80, 0.8)' },
  { bg: 'rgba(255, 255, 255, 0.05)', border: 'rgba(255, 255, 255, 0.2)', text: 'rgba(255, 255, 255, 0.6)' },
];

const FloatingBubble = () => {
  const translateY = useRef(new Animated.Value(SCREEN_HEIGHT + 80)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.3)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const label = BUBBLE_LABELS[Math.floor(Math.random() * BUBBLE_LABELS.length)];
  const color = BUBBLE_COLORS[Math.floor(Math.random() * BUBBLE_COLORS.length)];
  const size = Math.random() * 36 + 22;
  const startX = Math.random() * SCREEN_WIDTH;
  const duration = Math.random() * 12000 + 8000;
  const delay = Math.random() * 16000;
  const drift = (Math.random() - 0.5) * 260;

  useEffect(() => {
    // FIX: Dibungkus dalam variabel biar bisa di-stop saat halaman ditinggalkan
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(translateY, { toValue: -100, duration, easing: Easing.linear, useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(translateX, { toValue: drift * 0.4, duration: duration * 0.25, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(translateX, { toValue: drift, duration: duration * 0.5, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(translateX, { toValue: drift * 0.6, duration: duration * 0.25, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(scale, { toValue: 1, duration: duration * 0.12, easing: Easing.out(Easing.back(2)), useNativeDriver: true }),
            Animated.timing(scale, { toValue: 0.9, duration: duration * 0.76, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(scale, { toValue: 0.2, duration: duration * 0.12, useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(opacity, { toValue: Math.random() * 0.45 + 0.4, duration: duration * 0.12, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: Math.random() * 0.4 + 0.35, duration: duration * 0.76, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0, duration: duration * 0.12, useNativeDriver: true }),
          ]),
        ]),
        Animated.parallel([
          Animated.timing(translateY, { toValue: SCREEN_HEIGHT + 80, duration: 0, useNativeDriver: true }),
          Animated.timing(translateX, { toValue: 0, duration: 0, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 0.3, duration: 0, useNativeDriver: true }),
        ]),
      ])
    );
    
    animation.start();
    
    // Cleanup function buat cegah memory leak!
    return () => animation.stop();
  }, [delay, duration, drift, opacity, scale, translateX, translateY]);

  return (
    <Animated.View style={{
      position: 'absolute',
      left: startX - size / 2,
      opacity,
      transform: [{ translateY }, { translateX }, { scale }],
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: color.bg, borderWidth: 1.5, borderColor: color.border,
      justifyContent: 'center', alignItems: 'center',
    }}>
      <Text style={{ fontSize: size * 0.36, fontWeight: '900', color: color.text, lineHeight: size * 0.42 }}>
        {label}
      </Text>
    </Animated.View>
  );
};

// ---------- LAPIS 2: PARTIKEL KECIL ----------
const PARTICLE_COLORS = [
  'rgba(255,80,80,0.7)', 'rgba(255,160,40,0.7)',
  'rgba(255,215,0,0.7)', 'rgba(255,255,255,0.5)',
];

const TinyParticle = () => {
  const translateY = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const size = Math.random() * 5 + 2;
  const startX = Math.random() * SCREEN_WIDTH;
  const startY = Math.random() * SCREEN_HEIGHT;
  const targetX = (Math.random() - 0.5) * 180;
  const targetY = -(Math.random() * 250 + 80);
  const duration = Math.random() * 6000 + 4000;
  const delay = Math.random() * 12000;
  const particleColor = PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)];

  useEffect(() => {
    // FIX: Dibungkus dan di-cleanup
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(translateY, { toValue: targetY, duration, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(translateX, { toValue: targetX, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(opacity, { toValue: Math.random() * 0.5 + 0.4, duration: duration * 0.2, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: Math.random() * 0.4 + 0.3, duration: duration * 0.6, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0, duration: duration * 0.2, useNativeDriver: true }),
          ]),
        ]),
        Animated.parallel([
          Animated.timing(translateY, { toValue: 0, duration: 0, useNativeDriver: true }),
          Animated.timing(translateX, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      ])
    );
    
    animation.start();
    return () => animation.stop();
  }, [delay, duration, opacity, targetX, targetY, translateX, translateY]);

  return (
    <Animated.View style={{
      position: 'absolute',
      left: startX, top: startY,
      opacity,
      transform: [{ translateY }, { translateX }],
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: particleColor,
    }} />
  );
};

// ---------- LAPIS 3: KILATAN SPARKLE ----------
const SPARKLE_COLORS = ['rgba(255,215,0,0.9)', 'rgba(255,255,180,0.8)', 'rgba(255,100,100,0.8)', 'rgba(255,180,60,0.8)'];

const SparkleFlash = () => {
  const scale = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;

  const posX = Math.random() * SCREEN_WIDTH;
  const posY = Math.random() * SCREEN_HEIGHT;
  const size = Math.random() * 18 + 8;
  const delay = Math.random() * 10000;
  const duration = Math.random() * 800 + 400;
  const interval = Math.random() * 4000 + 2000;
  const sparkleColor = SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)];
  const spin = rotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

  useEffect(() => {
    // FIX: Dibungkus dan di-cleanup
    const animation = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.sequence([
            Animated.timing(scale, { toValue: 1, duration: duration * 0.4, easing: Easing.out(Easing.back(2)), useNativeDriver: true }),
            Animated.timing(scale, { toValue: 0, duration: duration * 0.6, easing: Easing.in(Easing.quad), useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(opacity, { toValue: 1, duration: duration * 0.3, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0, duration: duration * 0.7, useNativeDriver: true }),
          ]),
          Animated.timing(rotate, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }),
        ]),
        Animated.delay(interval),
        Animated.timing(rotate, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    
    animation.start();
    return () => animation.stop();
  }, [delay, duration, interval, opacity, rotate, scale]);

  return (
    <Animated.Text style={{
      position: 'absolute',
      left: posX, top: posY,
      opacity, fontSize: size,
      transform: [{ scale }, { rotate: spin }],
      color: sparkleColor,
    }}>✦</Animated.Text>
  );
};

// ---------- KOMPONEN UTAMA ----------
export default function LoyaltyBubbleBackground({ bubbleCount = 60, particleCount = 40, sparkleCount = 25 }) {
  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      <LinearGradient
        colors={['#1A0000', '#3D0000', '#1A0000']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      {Array.from({ length: sparkleCount }).map((_, i) => <SparkleFlash key={`spark-${i}`} />)}
      {Array.from({ length: particleCount }).map((_, i) => <TinyParticle key={`particle-${i}`} />)}
      {Array.from({ length: bubbleCount }).map((_, i) => <FloatingBubble key={`bubble-${i}`} />)}
    </View>
  );
}