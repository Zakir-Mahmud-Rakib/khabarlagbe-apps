import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, taka } from '../src/theme';
import { Button, Card } from '../src/ui';
import { todayStats, useJobs } from '../src/jobs';
import { useAuth } from '../src/store';

export default function Done() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const mine = useJobs((s) => s.mine);
  const name = useAuth((s) => s.user?.name);
  const o = (mine || []).find((x) => x._id === id);
  const st = todayStats(mine);
  const row = (k, v) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: colors.muted }}>{k}</Text><Text style={{ fontWeight: '800' }}>{v}</Text></View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: colors.page, padding: 16, justifyContent: 'center' }}>
      <View style={{ alignItems: 'center', marginBottom: 28 }}>
        <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: '#2F7D16', alignItems: 'center', justifyContent: 'center', borderWidth: 12, borderColor: '#E4F1E1' }}>
          <Ionicons name="checkmark" size={52} color="#fff" />
        </View>
        <Text style={{ fontSize: 34, fontWeight: '800', marginTop: 20 }}>Delivered!</Text>
        <Text style={{ color: colors.muted, marginTop: 4, fontSize: 16 }}>Nice work{name ? `, ${name}` : ''}.{o ? ` Order #${o.orderNo}` : ''}</Text>
      </View>
      {o && (
        <Card style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: colors.muted }}>You earned</Text><Text style={{ fontSize: 32, fontWeight: '800', color: colors.primary }}>{taka((o.deliveryFee || 0) + (o.tip || 0))}</Text></View>
          <View style={{ height: 1, backgroundColor: colors.border }} />
          {row('Cash collected', taka(o.paymentMethod === 'cod' ? o.total : 0))}
          {row('Today so far', `${st.trips} trips · ${taka(st.earned)}`)}
        </Card>
      )}
      <Button title="Back to online" onPress={() => router.replace('/')} style={{ marginTop: 16 }} />
    </View>
  );
}
