import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../../src/Screen';
import useLoad from '../../src/useLoad';
import { useAuth } from '../../src/store';
import { colors } from '../../src/theme';

function Item({ icon, label, badge, onPress, danger }) {
  return (
    <Pressable onPress={onPress} style={{ width: '48%', marginBottom: 12, minHeight: 64, backgroundColor: '#fff', borderRadius: 20, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.border }}>
      <Ionicons name={icon} size={24} color={danger ? colors.danger : colors.primary} />
      <Text style={{ flex: 1, fontWeight: '700', color: danger ? colors.danger : colors.text }}>{label}</Text>
      {badge ? <View style={{ backgroundColor: colors.brand, borderRadius: 999, minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{badge}</Text></View> : null}
    </Pressable>
  );
}

export default function More() {
  const router = useRouter();
  const logout = useAuth((s) => s.logout);
  const user = useAuth((s) => s.user);
  const kyc = useLoad('/admin/kyc', 30000);
  const waiting = (kyc.data?.riders?.length || 0) + (kyc.data?.restaurants?.length || 0);
  return (
    <Screen title="More" sub={user?.name || 'Admin'}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <Item icon="shield-checkmark" label="KYC review" badge={waiting} onPress={() => router.push('/kyc')} />
        <Item icon="storefront" label="Restaurants" onPress={() => router.push('/restaurants')} />
        <Item icon="people" label="Users" onPress={() => router.push('/users')} />
        <Item icon="log-out" label="Log out" danger onPress={logout} />
      </View>
      <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 8 }}>Ads, offers and payments are in the web panel for now.</Text>
    </Screen>
  );
}
