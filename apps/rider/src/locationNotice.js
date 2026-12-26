import { Alert } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// Prominent disclosure shown once, BEFORE the system location prompt (Google Play policy).
// Resolves true when the person taps Continue (or already did before).
export async function ensureLocationNotice(text) {
  try { if ((await SecureStore.getItemAsync('locNoticeSeen')) === '1') return true; } catch {}
  return new Promise((resolve) => {
    Alert.alert(
      'Location use',
      text,
      [
        { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Continue', onPress: async () => { try { await SecureStore.setItemAsync('locNoticeSeen', '1'); } catch {} resolve(true); } },
      ],
      { cancelable: false }
    );
  });
}
