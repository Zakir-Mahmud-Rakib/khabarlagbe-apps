import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import Screen from '../../src/Screen';
import useLoad from '../../src/useLoad';
import { Card, Empty, ErrorText } from '../../src/ui';
import { colors, taka } from '../../src/theme';

const SAND = '#F3C99A';

function Tile({ icon, tint, bg, label, value, sub, onPress }) {
  return (
    <Pressable onPress={onPress} style={{ width: '48%', marginBottom: 12 }} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`}>
      <Card style={{ marginBottom: 0, padding: 14 }}>
        <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
          <Ionicons name={icon} size={20} color={tint} />
        </View>
        <Text style={{ color: colors.muted, fontSize: 12 }}>{label}</Text>
        <Text style={{ fontSize: 28, fontWeight: '800', color: colors.text }}>{value}</Text>
        {sub ? <Text style={{ color: colors.muted, fontSize: 12 }}>{sub}</Text> : null}
      </Card>
    </Pressable>
  );
}

function Donut({ parts, total, centerTop, centerBottom }) {
  // parts: [{n, color}] drawn clockwise from the top; r = 100/(2*pi) so the ring is exactly 100 long
  let before = 0;
  return (
    <View style={{ width: 132, height: 132 }}>
      <Svg width={132} height={132} viewBox="0 0 42 42">
        <Circle cx="21" cy="21" r="15.9155" fill="none" stroke={colors.field} strokeWidth="6" />
        {total > 0 && parts.map((p, i) => {
          const pc = (p.n / total) * 100;
          const el = <Circle key={i} cx="21" cy="21" r="15.9155" fill="none" stroke={p.color} strokeWidth="6" strokeDasharray={`${pc} ${100 - pc}`} strokeDashoffset={25 - before} />;
          before += pc;
          return el;
        })}
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 28, fontWeight: '800', color: colors.text }}>{centerTop}</Text>
        <Text style={{ fontSize: 12, color: colors.muted }}>{centerBottom}</Text>
      </View>
    </View>
  );
}

function Legend({ color, label, n, pc }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6, gap: 8 }}>
      <View style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: color }} />
      <Text style={{ flex: 1, color: colors.text }}>{label}</Text>
      <Text style={{ fontWeight: '800', color: colors.text }}>{n}</Text>
      <Text style={{ width: 44, textAlign: 'right', color: colors.muted }}>{pc}%</Text>
    </View>
  );
}

export default function Home() {
  const router = useRouter();
  const { data: s, error, refreshing, refresh } = useLoad('/admin/stats', 15000);
  const days = s?.last7 || [];
  const o = s?.outcomes7 || { completed: 0, cancelled: 0, active: 0, total: 0 };
  const rests = s?.byRestaurant || [];
  const pc = (n) => (o.total ? Math.round((n / o.total) * 100) : 0);
  const max = Math.max(1, ...days.map((d) => d.count));
  const dn = (k) => ['S', 'M', 'T', 'W', 'T', 'F', 'S'][new Date(k + 'T12:00:00').getDay()];
  const go = (pathname, params) => router.push({ pathname, params });
  return (
    <Screen title="Home" sub="Khabar Lagbe" refreshing={refreshing} onRefresh={refresh}>
      <ErrorText>{error}</ErrorText>
      {!s && !error && <Empty icon="⏳" text="Loading…" />}
      {s && (
        <>
          <View style={{ backgroundColor: colors.primary, borderRadius: 24, padding: 20, marginBottom: 16, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', right: -40, top: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.12)' }} />
            <View style={{ position: 'absolute', right: 50, bottom: -60, width: 110, height: 110, borderRadius: 55, backgroundColor: 'rgba(255,255,255,0.08)' }} />
            <Text style={{ color: colors.primarySoft, fontSize: 12 }}>Sales (delivered)</Text>
            <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800', marginVertical: 4 }}>{taka(s.revenue)}</Text>
            <Text style={{ color: colors.primarySoft, fontSize: 14 }}>{s.deliveredOrders} delivered · {s.activeOrders} active now</Text>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <Tile icon="receipt" tint={colors.primary} bg={colors.primarySoft} label="Orders today" value={s.ordersToday} sub={`${s.activeOrders} active now`} onPress={() => go('/orders', { f: 'all' })} />
            <Tile icon="bicycle" tint="#0F6E56" bg="#E1F5EE" label="Riders online" value={s.onlineRiders ?? 0} sub={`of ${s.riders}`} onPress={() => go('/riders', { on: '1' })} />
            <Tile icon="checkmark-done" tint="#185FA5" bg="#E6F1FB" label="Delivered" value={s.deliveredOrders} sub="all time" onPress={() => go('/orders', { f: 'delivered' })} />
            <Tile icon="storefront" tint={colors.brand} bg="#FBEAF0" label="Restaurants" value={s.restaurants} sub={s.pendingRestaurants ? `${s.pendingRestaurants} waiting approval` : 'All approved'} onPress={() => router.push('/restaurants')} />
          </View>

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 12 }}>
              <Text style={{ flex: 1, fontWeight: '800', fontSize: 16, color: colors.text }}>Order results</Text>
              <Text style={{ fontSize: 12, color: colors.muted }}>Last 7 days · {o.total} orders</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <Donut total={o.total} centerTop={`${pc(o.completed)}%`} centerBottom="completed" parts={[{ n: o.completed, color: colors.primary }, { n: o.cancelled, color: colors.brand }, { n: o.active, color: SAND }]} />
              <View style={{ flex: 1 }}>
                <Legend color={colors.primary} label="Completed" n={o.completed} pc={pc(o.completed)} />
                <Legend color={colors.brand} label="Cancelled" n={o.cancelled} pc={pc(o.cancelled)} />
                <Legend color={SAND} label="In progress" n={o.active} pc={pc(o.active)} />
              </View>
            </View>
          </Card>

          <Card>
            <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>Completion by restaurant</Text>
            {!rests.length && <Text style={{ color: colors.muted, marginTop: 8 }}>No orders in the last 7 days.</Text>}
            {rests.map((r) => {
              const d = r.total ? Math.round((r.completed / r.total) * 100) : 0;
              const c = r.total ? Math.round((r.cancelled / r.total) * 100) : 0;
              return (
                <View key={r.name} style={{ marginTop: 14 }}>
                  <View style={{ flexDirection: 'row' }}>
                    <Text style={{ flex: 1, color: colors.text }} numberOfLines={1}>{r.name}</Text>
                    <Text style={{ fontWeight: '800', color: colors.text }}>{d}% done</Text>
                  </View>
                  <View style={{ flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.field, marginTop: 6 }}>
                    <View style={{ width: `${d}%`, backgroundColor: colors.primary }} />
                    <View style={{ width: `${c}%`, backgroundColor: colors.brand }} />
                  </View>
                  <Text style={{ fontSize: 12, color: colors.muted, marginTop: 4 }}>{c}% cancelled · {r.total} orders</Text>
                </View>
              );
            })}
          </Card>

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginBottom: 12 }}>
              <Text style={{ flex: 1, fontWeight: '800', fontSize: 16, color: colors.text }}>Orders this week</Text>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: colors.primary }} /><Text style={{ fontSize: 12, color: colors.muted }}>Completed</Text></View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: colors.brand }} /><Text style={{ fontSize: 12, color: colors.muted }}>Cancelled</Text></View>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 110, gap: 8 }}>
              {days.map((d) => {
                const h = Math.max(4, (d.count / max) * 80);
                const done = d.done || 0;
                const can = d.cancelled || 0;
                const rest = Math.max(0, d.count - done - can);
                return (
                  <View key={d.date} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                    <Text style={{ fontSize: 12, color: colors.muted }}>{d.count}</Text>
                    <View style={{ width: '100%', height: h, borderRadius: 8, overflow: 'hidden', backgroundColor: SAND, flexDirection: 'column-reverse' }}>
                      {done > 0 && <View style={{ flex: done, backgroundColor: colors.primary }} />}
                      {rest > 0 && <View style={{ flex: rest, backgroundColor: SAND }} />}
                      {can > 0 && <View style={{ flex: can, backgroundColor: colors.brand }} />}
                    </View>
                  </View>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              {days.map((d) => <Text key={d.date} style={{ flex: 1, textAlign: 'center', fontSize: 12, color: colors.muted }}>{dn(d.date)}</Text>)}
            </View>
          </Card>

          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>Customers</Text>
                <Text style={{ color: colors.muted }}>{s.customers} registered</Text>
              </View>
              <Ionicons name="people" size={24} color={colors.primary} />
            </View>
          </Card>
        </>
      )}
    </Screen>
  );
}
