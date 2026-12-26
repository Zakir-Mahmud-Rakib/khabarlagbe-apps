import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from './ui';
import { colors } from './theme';
import { useT } from './i18n';
import PrivacyLine from './PrivacyLine';

// Shown on Orders / Profile when the visitor has not logged in.
export default function Guest({ icon = 'person-circle-outline', title, text }) {
  const router = useRouter();
  const t = useT();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, backgroundColor: colors.page }}>
      <Ionicons name={icon} size={64} color={colors.muted} />
      <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text, marginTop: 12 }}>{title}</Text>
      <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 6, marginBottom: 22 }}>{text}</Text>
      <Button title={t('Log in')} onPress={() => router.push('/login')} style={{ alignSelf: 'stretch' }} />
      <Button title={t('Create account')} variant="outline" onPress={() => router.push('/register')} style={{ alignSelf: 'stretch', marginTop: 10 }} />
      <PrivacyLine />
    </View>
  );
}
