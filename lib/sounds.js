import { Audio } from 'expo-av';

const SOUND_FILES = {
  poin_masuk: require('../assets/sounds/poin_masuk.mp3'),
  klaim_rewards: require('../assets/sounds/klaim_rewards.mp3'),
  levelUp_Tier: require('../assets/sounds/levelUp_Tier.mp3'),
  notifikasi: require('../assets/sounds/notifikasi_pemberitahuan.mp3'),
};

const soundCache = {};

async function getSound(type) {
  if (soundCache[type]) return soundCache[type];
  const file = SOUND_FILES[type];
  if (!file) return null;
  const { sound } = await Audio.Sound.createAsync(file);
  soundCache[type] = sound;
  return sound;
}

export async function playSound(type) {
  try {
    const sound = await getSound(type);
    if (!sound) return;
    await sound.setPositionAsync(0);
    await sound.playAsync();
  } catch (_error) {
    // Silent catch — suara gagal tidak boleh mengganggu alur transaksi/klaim.
  }
}
