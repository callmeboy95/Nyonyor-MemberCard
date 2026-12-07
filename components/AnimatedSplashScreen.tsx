import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef } from 'react';
import { Animated, Dimensions, PanResponder, StyleSheet } from 'react-native';

// Dipanggil di scope modul (bukan di dalam komponen/hook) sesuai rekomendasi expo-splash-screen.
SplashScreen.preventAutoHideAsync();

const { width, height } = Dimensions.get('window');
const JUMLAH_CABAI = 18;
const CHILI_SIZE = 28;
const TOUCH_RADIUS = 100;
const TOUCH_MAX_PUSH = 55;

const GRADIENT_COLORS = ['#B33F2C', '#7A2A18', '#5C3A21'] as const;

interface AnimatedSplashScreenProps {
  onAnimationComplete: () => void;
}

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

export default function AnimatedSplashScreen({ onAnimationComplete }: AnimatedSplashScreenProps) {
  const screenOpacity = useRef(new Animated.Value(1)).current;
  const logoScale = useRef(new Animated.Value(0)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const subTextOpacity = useRef(new Animated.Value(0)).current;

  const chilies = useRef(
    Array.from({ length: JUMLAH_CABAI }).map(() => ({
      x: randomBetween(0, Math.max(width - CHILI_SIZE, 0)),
      fallDuration: randomBetween(2200, 3400),
      fallDelay: randomBetween(0, 1200),
      rotateDeg: randomBetween(120, 260) * (Math.random() < 0.5 ? -1 : 1),
      translateY: new Animated.Value(-CHILI_SIZE * 2),
      rotate: new Animated.Value(0),
      // Offset tambahan akibat sentuhan jari, terpisah dari animasi jatuh utama.
      pushX: new Animated.Value(0),
      pushY: new Animated.Value(0),
      // Posisi Y terkini (dibaca dari listener), dipakai untuk hit-test sentuhan.
      currentY: { value: -CHILI_SIZE * 2 },
    }))
  ).current;

  // Menyimpan indeks cabai yang sedang "didorong" supaya bisa dikembalikan
  // ke posisi normal begitu jari menjauh dari cabai tsb.
  const pushedIndices = useRef(new Set<number>()).current;

  function springPushTo(index: number, x: number, y: number) {
    const chili = chilies[index];
    Animated.spring(chili.pushX, { toValue: x, friction: 5, useNativeDriver: true }).start();
    Animated.spring(chili.pushY, { toValue: y, friction: 5, useNativeDriver: true }).start();
  }

  function resetAllPush() {
    pushedIndices.forEach((index) => springPushTo(index, 0, 0));
    pushedIndices.clear();
  }

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_evt, gesture) => {
        const touchX = gesture.moveX;
        const touchY = gesture.moveY;

        chilies.forEach((chili, index) => {
          const chiliX = chili.x + CHILI_SIZE / 2;
          const chiliY = chili.currentY.value + CHILI_SIZE / 2;
          const dx = chiliX - touchX;
          const dy = chiliY - touchY;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < TOUCH_RADIUS) {
            const strength = (1 - dist / TOUCH_RADIUS) * TOUCH_MAX_PUSH;
            const safeDist = dist < 1 ? 1 : dist;
            pushedIndices.add(index);
            springPushTo(index, (dx / safeDist) * strength, (dy / safeDist) * strength);
          } else if (pushedIndices.has(index)) {
            pushedIndices.delete(index);
            springPushTo(index, 0, 0);
          }
        });
      },
      onPanResponderRelease: resetAllPush,
      onPanResponderTerminate: resetAllPush,
    })
  ).current;

  useEffect(() => {
    // Native splash sudah tidak dibutuhkan lagi, ganti dengan splash animasi JS ini.
    SplashScreen.hideAsync();

    // Lacak posisi Y terkini tiap cabai (dibutuhkan buat hit-test sentuhan,
    // karena translateY terus dianimasikan lewat native driver).
    const listenerIds = chilies.map((chili) =>
      chili.translateY.addListener(({ value }) => {
        chili.currentY.value = value;
      })
    );

    const chiliLoops = chilies.map((chili) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(chili.fallDelay),
          Animated.parallel([
            Animated.timing(chili.translateY, {
              toValue: height + CHILI_SIZE * 2,
              duration: chili.fallDuration,
              useNativeDriver: true,
            }),
            Animated.timing(chili.rotate, {
              toValue: 1,
              duration: chili.fallDuration,
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(chili.translateY, { toValue: -CHILI_SIZE * 2, duration: 0, useNativeDriver: true }),
          Animated.timing(chili.rotate, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      )
    );
    chiliLoops.forEach((loop) => loop.start());

    // Logo: fade in + scale dari 0, spring memberi efek zoom overshoot lalu settle.
    Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 4,
        tension: 45,
        useNativeDriver: true,
      }),
    ]).start();

    // Teks brand fade in setelah animasi logo kelar.
    const textTimer = setTimeout(() => {
      Animated.timing(textOpacity, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }, 800);

    // Teks "@since 2020" menyusul sedikit setelah teks brand mulai muncul.
    const subTextTimer = setTimeout(() => {
      Animated.timing(subTextOpacity, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }).start();
    }, 950);

    // Fade out semua konten, baru pindah ke Login setelah selesai (total ~2.8 detik).
    const fadeOutTimer = setTimeout(() => {
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 450,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) onAnimationComplete();
      });
    }, 2350);

    return () => {
      chiliLoops.forEach((loop) => loop.stop());
      chilies.forEach((chili, i) => chili.translateY.removeListener(listenerIds[i]));
      clearTimeout(textTimer);
      clearTimeout(subTextTimer);
      clearTimeout(fadeOutTimer);
    };
  }, [chilies, logoOpacity, logoScale, onAnimationComplete, screenOpacity, subTextOpacity, textOpacity]);

  return (
    <Animated.View style={[styles.container, { opacity: screenOpacity }]} {...panResponder.panHandlers}>
      <LinearGradient
        colors={GRADIENT_COLORS}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {chilies.map((chili, i) => {
        const spin = chili.rotate.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', `${chili.rotateDeg}deg`],
        });
        const opacity = chili.translateY.interpolate({
          inputRange: [height * 0.6, height + CHILI_SIZE * 2],
          outputRange: [1, 0],
          extrapolate: 'clamp',
        });
        return (
          <Animated.Text
            key={i}
            style={[
              styles.chili,
              {
                left: chili.x,
                opacity,
                transform: [
                  { translateX: chili.pushX },
                  { translateY: Animated.add(chili.translateY, chili.pushY) },
                  { rotate: spin },
                ],
              },
            ]}
          >
            🌶️
          </Animated.Text>
        );
      })}

      <Animated.Image
        source={require('../assets/images/logo.png')}
        style={[
          styles.logo,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
          },
        ]}
        resizeMode="contain"
      />

      <Animated.Text style={[styles.brandText, { opacity: textOpacity }]}>Seblak Nyo-nyor</Animated.Text>
      <Animated.Text style={[styles.subBrandText, { opacity: subTextOpacity }]}>@since 2020</Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logo: {
    width: 200,
    height: 160,
    zIndex: 10,
  },
  brandText: {
    marginTop: 16,
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.25)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    zIndex: 10,
  },
  subBrandText: {
    marginTop: 4,
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.75)',
    letterSpacing: 0.5,
    zIndex: 10,
  },
  chili: {
    position: 'absolute',
    top: 0,
    fontSize: CHILI_SIZE,
    zIndex: 1,
  },
});
