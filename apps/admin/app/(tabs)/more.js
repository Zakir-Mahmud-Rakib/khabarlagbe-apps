import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../../src/Screen';
import useLoad from '../../src/useLoad';
import { useAuth } from '../../src/store';
import { Card } from '../../src/ui';
import { colors } from '../../src/theme';

function Item({ icon, label, badge, onPress, danger, tint, bg }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
      <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: danger ? '#FCEBEB' : bg, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={22} color={danger ? colors.danger : tint} />
      </View>
      <Text style={{ flex: 1, fontWeight: '700', fontSize: 16, color: danger ? colors.danger : colors.text }}>{label}</Text>
      {badge ? <View style={{ backgroundColor: colors.brand, borderRadius: 999, minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{badge}</Text></View> : null}
      {!danger ? <Ionicons name="chevron-forward" size={18} color={colors.muted} /> : null}
    </Pressable>
  );
}

export default function More() {
  const router = useRouter();
  const logout = useAuth((s) => s.logout);
  const user = useAuth((s) => s.user);
  const kyc = useLoad('/admin/kyc', 30000);
  const chat = useLoad('/admin/support/unread', 15000);
  const waiting = (kyc.data?.riders?.length || 0) + (kyc.data?.restaurants?.length || 0);
  return (
    <Screen title="More" sub="Admin">
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>{(user?.name || 'A').trim().charAt(0).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>{user?.name || 'Admin'}</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>Administrator</Text>
        </View>
      </Card>
      <Card>
        <Item icon="chatbubbles" tint={colors.primary} bg={colors.primarySoft} label="Messages" badge={chat.data?.unread} onPress={() => router.push('/messages')} />
        <Item icon="shield-checkmark" tint={colors.brand} bg="#FBEAF0" label="KYC review" badge={waiting} onPress={() => router.push('/kyc')} />
        <Item icon="storefront" tint={colors.primary} bg={colors.primarySoft} label="Restaurants" onPress={() => router.push('/restaurants')} />
        <Item icon="people" tint="#185FA5" bg="#E6F1FB" label="Users" onPress={() => router.push('/users')} />
      </Card>
      <Card>
        <Item icon="log-out" danger label="Log out" onPress={logout} />
      </Card>
      <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 4 }}>Ads, offers and payments are in the web panel for now.</Text>
    </Screen>
  );
}
