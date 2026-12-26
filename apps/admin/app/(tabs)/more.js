import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '../../src/Icon';
import Screen from '../../src/Screen';
import useLoad from '../../src/useLoad';
import { useAuth } from '../../src/store';
import { can, lvl, usePerms } from '../../src/perms';
import { ACC_SUB } from '../accounts';
import { Card } from '../../src/ui';
import { colors } from '../../src/theme';

function Tile({ icon, label, badge, onPress, tint = colors.primary, bg = colors.primarySoft }) {
  return (
    <Pressable onPress={onPress} style={{ width: '31%', backgroundColor: '#fff', borderRadius: 18, paddingVertical: 16, alignItems: 'center', shadowColor: '#A05010', shadowOpacity: 0.1, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 }}>
      <View style={{ width: 46, height: 46, borderRadius: 15, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={24} color={tint} />
        {badge ? <View style={{ position: 'absolute', top: -6, right: -8, backgroundColor: colors.brand, borderRadius: 999, minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 11 }}>{badge}</Text></View> : null}
      </View>
      <Text style={{ marginTop: 8, fontSize: 12, fontWeight: '700', color: colors.text, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}

export default function More() {
  const router = useRouter();
  const logout = useAuth((s) => s.logout);
  const user = useAuth((s) => s.user);
  const ps = usePerms();
  const kyc = useLoad(can(ps, 'kyc') ? '/admin/kyc' : '/admin/me', 30000);
  const chat = useLoad(can(ps, 'messages') ? '/admin/support/unread' : '/admin/me', 15000);
  const rides = useLoad(can(ps, 'rides') ? '/admin/rides/summary' : '/admin/me', 30000);
  const rideWait = rides.data?.pendingDrivers || 0;
  const waiting = (kyc.data?.riders?.length || 0) + (kyc.data?.restaurants?.length || 0);
  const go = (p) => () => router.push(p);
  const tiles = [
    ['rides', <Tile key="rd" icon="car-sport" label="Rides" badge={rideWait} onPress={go('/rides')} />],
    ['messages', <Tile key="m" icon="chatbubbles" label="Messages" badge={chat.data?.unread} onPress={go('/messages')} />],
    ['kyc', <Tile key="k" icon="shield-checkmark" label="KYC review" badge={waiting} tint={colors.brand} bg="#FBEAF0" onPress={go('/kyc')} />],
    ['kyc', <Tile key="kf" icon="folder" label="KYC folder" tint="#5B3FA0" bg="#EEEAFB" onPress={go('/kyc-folder')} />],
    ['requests', <Tile key="rq" icon="document-text" label="Requests" onPress={go('/requests')} />],
    ['restaurants', <Tile key="cat" icon="folder" label="Categories" tint="#5B3FA0" bg="#EEEAFB" onPress={go('/categories')} />],
    ['restaurants', <Tile key="r" icon="storefront" label="Restaurants" onPress={go('/restaurants')} />],
    ['users', <Tile key="u" icon="people" label="Users" tint="#185FA5" bg="#E6F1FB" onPress={go('/users')} />],
    ['offers', <Tile key="o" icon="pricetag" label="Offers" onPress={go('/offers')} />],
    ['website', <Tile key="w" icon="images" label="Website photos" tint="#185FA5" bg="#E6F1FB" onPress={go('/website')} />],
    ['ads', <Tile key="a" icon="megaphone" label="Ads" tint={colors.brand} bg="#FBEAF0" onPress={go('/ads')} />],
    ['payments', <Tile key="p" icon="card" label="Payments" tint="#185FA5" bg="#E6F1FB" onPress={go('/payments')} />],
  ].filter(([m]) => can(ps, m)).map((x) => x[1]);
  if (ACC_SUB.some((x) => lvl(ps, x[2], 'view'))) tiles.push(<Tile key="acc" icon="wallet" label="Accounts" tint="#B45309" bg="#FFF3E0" onPress={go('/accounts')} />);
  if (ps.isOwner) tiles.push(<Tile key="md" icon="apps" label="App sections" tint="#B45309" bg="#FFF3E0" onPress={go('/modes')} />);
  if (ps.isOwner) tiles.push(<Tile key="s" icon="lock-closed" label="Staff & permissions" tint="#5B3FA0" bg="#EEEAFB" onPress={go('/staff')} />);
  return (
    <Screen title="More" sub={ps.isOwner ? 'Admin' : `Role: ${ps.roleName}`}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>{(user?.name || 'A').trim().charAt(0).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>{user?.name || 'Admin'}</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{ps.isOwner ? 'Administrator' : ps.roleName}</Text>
        </View>
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, marginBottom: 12 }}>{tiles}</View>
      <Card>
        <Pressable onPress={logout} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Ionicons name="log-out" size={22} color={colors.danger} />
          <Text style={{ fontWeight: '700', fontSize: 16, color: colors.danger }}>Log out</Text>
        </Pressable>
      </Card>
    </Screen>
  );
}
