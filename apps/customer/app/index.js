import { useEffect } from 'react';
import { ActivityIndicator, Image, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/store';
import { colors } from '../src/theme';

// Splash while the saved session loads, then everyone (guest or not) lands on Home.
export default function Splash() {
  const ready = useAuth((s) => s.ready);
  const router = useRouter();

  useEffect(() => {
    if (ready) router.replace('/home');
  }, [ready]);

  return (
    <View style={{ flex: 1, backgroundColor: '#F9FAF4', alignItems: 'center', justifyContent: 'center' }}>
      <Image source={require('../assets/logo.png')} style={{ width: 280, height: 234 }} resizeMode="contain" />
      <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} />
    </View>
  );
}
