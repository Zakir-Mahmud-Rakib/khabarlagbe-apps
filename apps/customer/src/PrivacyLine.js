import { Linking, Text } from 'react-native';
import { colors } from './theme';

// "By continuing you agree to ..." line with real links, shown on sign-up, log-in and the guest profile.
export default function PrivacyLine({ style }) {
  const link = { color: colors.primary, fontWeight: '800' };
  return (
    <Text style={[{ textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 14, paddingHorizontal: 24 }, style]}>
      By continuing you agree to our{' '}
      <Text style={link} accessibilityRole="link" onPress={() => Linking.openURL('https://khabarlagbe.com/terms')}>Terms</Text>
      {' '}and{' '}
      <Text style={link} accessibilityRole="link" onPress={() => Linking.openURL('https://khabarlagbe.com/privacy')}>Privacy Policy</Text>.
    </Text>
  );
}
