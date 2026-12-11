import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, taka } from '../../src/theme';
import { Empty, ErrorText, when } from '../../src/ui';
import { useJobs } from '../../src/jobs';

const soft = { shadowColor: '#A05010', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 };

export default function History() {
  const { mine, load, error } = useJobs();
  const list = (mine || []).filter((o) => ['delivered', 'cancelled', 'rejected'].includes(o.status));
  const done = list.filter((o) => o.status === 'delivered');
  const total = done.reduce((s, o) => s + (o.deliveryFee || 0) + (o.tip || 0), 0);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 30 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
      <Text style={{ fontSize: 26, fontWeight: '800', marginBottom: 14, color: colors.text }}>My trips</Text>
      <ErrorText>{error}</ErrorText>
      {done.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
          <View style={[{ flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 12 }, soft]}>
            <Text style={{ color: colors.muted, fontSize: 12 }}>Delivered</Text>
            <Text style={{ fontWeight: '800', fontSize: 20, color: colors.text }}>{done.length}</Text>
          </View>
          <View style={[{ flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 12 }, soft]}>
            <Text style={{ color: colors.muted, fontSize: 12 }}>You earned</Text>
            <Text style={{ fontWeight: '800', fontSize: 20, color: '#1E7A48' }}>{taka(total)}</Text>
          </View>
        </View>
      )}
      {mine && list.length === 0 && <Empty icon="🧾" text="Finished trips show here." />}
      {list.map((o) => {
        const ok = o.status === 'delivered';
        return (
          <View key={o._id} style={[{ backgroundColor: '#fff', borderRadius: 20, padding: 14, marginBottom: 10 }, soft]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: ok ? '#E6F7EE' : colors.field, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={ok ? 'checkmark' : 'close'} size={20} color={ok ? '#1E7A48' : colors.muted} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ fontWeight: '800', color: colors.text }} numberOfLines={1}>{o.restaurant?.name}</Text>
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 1 }}>#{o.orderNo} · {when(o.deliveredAt || o.createdAt)}{o.distanceKm ? ` · ${o.distanceKm} km` : ''}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontWeight: '800', color: ok ? colors.primary : colors.muted }}>{ok ? `+${taka((o.deliveryFee || 0) + (o.tip || 0))}` : 'Cancelled'}</Text>
                {ok && o.tip ? <Text style={{ color: colors.muted, fontSize: 11 }}>incl. tip {taka(o.tip)}</Text> : null}
              </View>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}
