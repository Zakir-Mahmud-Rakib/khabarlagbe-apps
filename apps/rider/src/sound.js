import { Audio } from 'expo-av';

// chime = soft two-note ding (customer updates). new_order = loud ring (restaurant / rider).
const FILES = {
  chime: require('../assets/sounds/chime.wav'),
  new_order: require('../assets/sounds/new_order.wav'),
};
const players = {};
let ready = false;

async function init() {
  if (ready) return;
  ready = true;
  try {
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: true, shouldDuckAndroid: false });
  } catch {}
}

async function player(name) {
  await init();
  if (!players[name]) {
    const { sound } = await Audio.Sound.createAsync(FILES[name]);
    players[name] = sound;
  }
  return players[name];
}

// Play once.
const lastPlayed = {};
export async function play(name = 'chime') {
  // The server can send the same update twice (order room + user room): play it once.
  const now = Date.now();
  if (now - (lastPlayed[name] || 0) < 1200) return;
  lastPlayed[name] = now;
  try {
    const s = await player(name);
    await s.setIsLoopingAsync(false);
    await s.setPositionAsync(0);
    await s.playAsync();
  } catch {}
}

// Ring again and again until stopRing() (used while an order waits for the restaurant / a rider).
export async function startRing(name = 'new_order') {
  try {
    const s = await player(name);
    const st = await s.getStatusAsync();
    if (st.isLoaded && st.isPlaying && st.isLooping) return;
    await s.setIsLoopingAsync(true);
    await s.setPositionAsync(0);
    await s.playAsync();
  } catch {}
}

export async function stopRing(name = 'new_order') {
  try {
    const s = players[name];
    if (s) {
      await s.setIsLoopingAsync(false);
      await s.stopAsync();
    }
  } catch {}
}
