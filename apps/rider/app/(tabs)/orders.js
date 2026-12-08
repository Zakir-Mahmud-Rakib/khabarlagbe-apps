import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { colors, taka } from '../../src/theme';
import { Card, Empty, ErrorText, Pill, when } from '../../src/ui';
import { useJobs } from '../../src/jobs';

export default function History() {
  const { mine, load, error } = useJobs();
  const list = (mine || []).filter((o) => ['delivered', 'cancelled', 'rejected'].includes(o.status));
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
      <Text style={{ fontSize: 26, fontWeight: '800', marginBottom: 14 }}>My trips</Text>
      <ErrorText>{error}</ErrorText>
      {mine && list.length === 0 && <Empty icon="🧾" text="Finished trips show here." />}
      {list.map((o) => (
        <Card key={o._id} style={{ padding: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontWeight: '800' }}>{o.restaurant?.name}</Text>
            <Text style={{ fontWeight: '800', color: colors.primary }}>{o.status === 'delivered' ? `+${taka((o.deliveryFee || 0) + (o.tip || 0))}` : ''}</Text>
          </View>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>#{o.orderNo} · {when(o.deliveredAt || o.createdAt)}{o.distanceKm ? ` · ${o.distanceKm} km` : ''}</Text>
          <View style={{ marginTop: 6 }}><Pill text={o.status === 'delivered' ? 'Delivered' : 'Cancelled'} color={o.status === 'delivered' ? '#2F7D16' : colors.muted} bg={o.status === 'delivered' ? '#F1F9EC' : colors.field} /></View>
        </Card>
      ))}
    </ScrollView>
  );
}
