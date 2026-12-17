import { Audio } from 'expo-av';
import { Vibration } from 'react-native';

// chime = soft two-note ding (customer updates). new_order = loud ring (restaurant / rider).
const FILES = {
  chime: require('../assets/sounds/chime.wav'),
  new_order: require('../assets/sounds/new_order.wav'),
};
const players = {};
let ready = false;
export let lastSoundError = '';

async function init() {
  if (ready) return;
  try {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
      shouldDuckAndroid: false,
      playThroughEarpieceAndroid: false,
      allowsRecordingIOS: false,
      interruptionModeAndroid: 1, // do not mix: take the audio focus
      interruptionModeIOS: 1,
    });
    ready = true;
  } catch (e) {
    lastSoundError = String(e.message || e);
  }
}

async function player(name) {
  await init();
  if (!players[name]) {
    const { sound } = await Audio.Sound.createAsync(FILES[name], { volume: 1.0, shouldPlay: false });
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
    await s.setVolumeAsync(1.0);
    await s.setIsLoopingAsync(false);
    await s.setPositionAsync(0);
    await s.playAsync();
  } catch (e) {
    lastSoundError = String(e.message || e);
  }
}

// Ring again and again until stopRing() (used while an order waits for the restaurant / a rider).
// Returns '' when it started, or the error text, so a test button can show why it is silent.
export async function startRing(name = 'new_order') {
  try {
    const s = await player(name);
    const st = await s.getStatusAsync();
    if (st.isLoaded && st.isPlaying && st.isLooping) return '';
    await s.setVolumeAsync(1.0);
    await s.setIsLoopingAsync(true);
    await s.setPositionAsync(0);
    await s.playAsync();
    Vibration.vibrate([0, 600, 300, 600], true);
    return '';
  } catch (e) {
    lastSoundError = String(e.message || e);
    Vibration.vibrate([0, 600, 300, 600], true);
    return lastSoundError;
  }
}

export async function stopRing(name = 'new_order') {
  Vibration.cancel();
  try {
    const s = players[name];
    if (s) {
      await s.setIsLoopingAsync(false);
      await s.stopAsync();
    }
  } catch {}
}
