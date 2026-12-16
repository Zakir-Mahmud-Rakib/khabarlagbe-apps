import { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { useAuth } from '../../src/store';
import { colors } from '../../src/theme';
import { Button, Card } from '../../src/ui';
import { startRing, stopRing } from '../../src/sound';

export default function RestaurantTab() {
  const { user, logout } = useAuth();
  const [r, setR] = useState(null);
  const router = useRouter();
  const [unread, setUnread] = useState(0);
  useFocusEffect(useCallback(() => { api.get('/support/unread').then((d) => setUnread(d.unread)).catch(() => {}); }, []));
  useFocusEffect(useCallback(() => { api.get('/restaurants/me/profile').then((d) => setR(d.restaurant)).catch(() => {}); }, []));
  const testBell = () => { startRing('new_order'); setTimeout(() => stopRing('new_order'), 3000); };
  const Row = ({ k, v }) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 }}>
      <Text style={{ color: colors.muted }}>{k}</Text>
      <Text style={{ fontWeight: '700', color: colors.text, flex: 1, textAlign: 'right', marginLeft: 16 }}>{v || '-'}</Text>
    </View>
  );
  const deleteAccount = () => {
    const run = async (pw) => {
      try { await api.post('/auth/me/delete', { password: pw }); logout(); }
      catch (e) { Alert.alert('Could not delete', e.message); }
    };
    if (Alert.prompt) Alert.prompt('Delete account', 'Enter your password to permanently delete your account.', run, 'secure-text');
    else Linking.openURL('https://khabarlagbe.com/delete-account');
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56 }}>
      <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text, marginBottom: 14 }}>Restaurant</Text>
      <Card>
        <Row k="Name" v={r?.name} />
        <Row k="Address" v={r?.address} />
        <Row k="Phone" v={r?.phone} />
        <Row k="Owner" v={user?.name} />
        <Row k="Login" v={user?.phone} />
      </Card>
      <Text style={{ color: colors.muted, marginBottom: 12 }}>To change the address, map pin or opening hours, use the web panel (panel.khabarlagbe.com).</Text>
      <Pressable onPress={() => router.push('/support')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="chatbubbles" size={24} color={colors.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>Chat with admin</Text>
          <Text style={{ fontSize: 12, color: colors.muted }}>Ask about payments, menu or approval</Text>
        </View>
        {unread > 0 && <View style={{ backgroundColor: colors.brand, borderRadius: 999, minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{unread}</Text></View>}
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Pressable>
      <Button title="Test the new-order bell" variant="outline" onPress={testBell} />
      <Button title="Log out" variant="danger" onPress={logout} style={{ marginTop: 12 }} />
      <Button title="Privacy policy" variant="outline" onPress={() => Linking.openURL('https://khabarlagbe.com/privacy')} style={{ marginTop: 12 }} />
      <Button title="Delete account" variant="danger" onPress={deleteAccount} style={{ marginTop: 12 }} />
    </ScrollView>
  );
}
