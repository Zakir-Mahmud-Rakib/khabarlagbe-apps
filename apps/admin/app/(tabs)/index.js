import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../../src/Screen';
import useLoad from '../../src/useLoad';
import { Card, Empty, ErrorText } from '../../src/ui';
import { colors, taka } from '../../src/theme';

function Tile({ icon, label, value, sub }) {
  return (
    <View style={{ width: '48%', marginBottom: 12 }}>
      <Card style={{ marginBottom: 0 }}>
        <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
          <Ionicons name={icon} size={20} color={colors.primary} />
        </View>
        <Text style={{ color: colors.muted, fontSize: 12 }}>{label}</Text>
        <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>{value}</Text>
        {sub ? <Text style={{ color: colors.muted, fontSize: 11 }}>{sub}</Text> : null}
      </Card>
    </View>
  );
}

export default function Home() {
  const { data: s, error, refreshing, refresh } = useLoad('/admin/stats', 15000);
  const days = s?.last7 || [];
  const max = Math.max(1, ...days.map((d) => d.count));
  const dn = (k) => ['S', 'M', 'T', 'W', 'T', 'F', 'S'][new Date(k + 'T12:00:00').getDay()];
  return (
    <Screen title="Home" sub="Khabar Lagbe" refreshing={refreshing} onRefresh={refresh}>
      <ErrorText>{error}</ErrorText>
      {!s && !error && <Empty icon="⏳" text="Loading…" />}
      {s && (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <Tile icon="receipt" label="Orders today" value={s.ordersToday} sub={`${s.activeOrders} active now`} />
            <Tile icon="cash" label="Sales (delivered)" value={taka(s.revenue)} sub={`${s.deliveredOrders} orders`} />
            <Tile icon="bicycle" label="Riders online" value={s.onlineRiders ?? 0} sub={`of ${s.riders}`} />
            <Tile icon="storefront" label="Restaurants" value={s.restaurants} sub={s.pendingRestaurants ? `${s.pendingRestaurants} waiting approval` : 'All approved'} />
          </View>
          <Card>
            <Text style={{ fontWeight: '800', fontSize: 15, color: colors.text, marginBottom: 12 }}>Orders this week</Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 100, gap: 8 }}>
              {days.map((d, i) => (
                <View key={d.date} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                  <Text style={{ fontSize: 10, color: colors.muted }}>{d.count}</Text>
                  <View style={{ width: '100%', height: Math.max(4, (d.count / max) * 70), borderRadius: 6, backgroundColor: i === days.length - 1 ? colors.primary : '#F3C99A' }} />
                </View>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
              {days.map((d) => <Text key={d.date} style={{ flex: 1, textAlign: 'center', fontSize: 11, color: colors.muted }}>{dn(d.date)}</Text>)}
            </View>
          </Card>
          <Card>
            <Text style={{ fontWeight: '800', fontSize: 15, color: colors.text, marginBottom: 4 }}>Customers</Text>
            <Text style={{ color: colors.muted }}>{s.customers} registered</Text>
          </Card>
        </>
      )}
    </Screen>
  );
}
