import { Alert, Linking, ScrollView, Text, View } from 'react-native';
import { api } from '../../src/api';
import { useAuth } from '../../src/store';
import { useJobs } from '../../src/jobs';
import { colors } from '../../src/theme';
import { Button, Card } from '../../src/ui';
import { startRing, stopRing } from '../../src/sound';

export default function Profile() {
  const { user, logout } = useAuth();
  const setOnline = useJobs((s) => s.setOnline);
  const testRing = () => { startRing('new_order'); setTimeout(() => stopRing('new_order'), 3000); };
  const out = () => { setOnline(false); logout(); };
  const deleteAccount = () => {
    const run = async (pw) => {
      try { await api.post('/auth/me/delete', { password: pw }); setOnline(false); logout(); }
      catch (e) { Alert.alert('Could not delete', e.message); }
    };
    if (Alert.prompt) Alert.prompt('Delete account', 'Enter your password to permanently delete your account.', run, 'secure-text');
    else Linking.openURL('https://khabarlagbe.com/delete-account');
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56 }}>
      <Text style={{ fontSize: 26, fontWeight: '800', marginBottom: 14 }}>Profile</Text>
      <Card>
        {[['Name', user?.name], ['Phone', user?.phone], ['Email', user?.email]].map(([k, v]) => (
          <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 }}>
            <Text style={{ color: colors.muted }}>{k}</Text>
            <Text style={{ fontWeight: '700' }}>{v || '-'}</Text>
          </View>
        ))}
      </Card>
      <Button title="Test the new-order ring" variant="outline" onPress={testRing} />
      <Button title="Log out" variant="danger" onPress={out} style={{ marginTop: 12 }} />
      <Button title="Privacy policy" variant="outline" onPress={() => Linking.openURL('https://khabarlagbe.com/privacy')} style={{ marginTop: 12 }} />
      <Button title="Delete account" variant="danger" onPress={deleteAccount} style={{ marginTop: 12 }} />
    </ScrollView>
  );
}
