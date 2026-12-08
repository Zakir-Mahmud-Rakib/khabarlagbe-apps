import { useState } from 'react';
import { RefreshControl, ScrollView, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/store';
import { colors, taka } from '../../src/theme';
import { Button, Card, Empty, ErrorText, Pill } from '../../src/ui';
import { activeJob, todayStats, useJobs } from '../../src/jobs';
import { Ionicons } from '@expo/vector-icons';

export default function Home() {
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const { online, setOnline, mine, available, declined, claim, load, error } = useJobs();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const job = activeJob(mine);
  const st = todayStats(mine);

  const accept = async (o) => {
    setBusy(o._id);
    setErr('');
    try {
      await claim(o._id);
      router.push(`/job/${o._id}`);
    } catch (e) {
      setErr(e.message);
      load();
    } finally {
      setBusy('');
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontWeight: '800', fontSize: 18 }}>{(user?.name || 'R')[0]}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 16 }}>Hello, {user?.name}</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{online ? 'You can receive orders' : 'You are offline'}</Text>
        </View>
        <Text style={{ color: online ? '#2F7D16' : colors.muted, fontWeight: '800' }}>{online ? 'Online' : 'Offline'}</Text>
        <Switch value={online} onValueChange={setOnline} trackColor={{ true: colors.primary, false: '#D9D0C7' }} thumbColor="#fff" />
      </Card>
      <ErrorText>{error || err}</ErrorText>

      {job && (
        <Card style={{ backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: '#FAD3A8' }}>
          <Pill text={job.status === 'preparing' ? 'Food is being cooked' : job.status === 'ready' ? 'Go pick up' : 'Out for delivery'} />
          <Text style={{ fontWeight: '800', fontSize: 20, marginTop: 8 }}>{job.status === 'ready' || job.status === 'preparing' ? `Go to ${job.restaurant?.name}` : `Deliver to ${job.customer?.name || 'customer'}`}</Text>
          <Text style={{ color: colors.muted, marginTop: 2 }}>#{job.orderNo} · You earn {taka((job.deliveryFee || 0) + (job.tip || 0))}</Text>
          <Button title="Open this job" onPress={() => router.push(`/job/${job._id}`)} style={{ marginTop: 12 }} />
        </Card>
      )}

      {!online && !job && (
        <Card style={{ alignItems: 'center', paddingVertical: 30 }}>
          <Ionicons name="bicycle" size={44} color={colors.muted} />
          <Text style={{ fontWeight: '800', fontSize: 18, marginTop: 10 }}>You are offline</Text>
          <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 4 }}>Switch on Online to start receiving delivery orders. A loud ring will tell you when one comes in.</Text>
        </Card>
      )}

      {online && !job && (
        <Card>
          <Text style={{ fontWeight: '800', fontSize: 20 }}>You are online</Text>
          <Text style={{ color: colors.muted, marginTop: 4, lineHeight: 20 }}>Waiting for the next order. Keep the app open to hear the new-order ring.</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
            <Ionicons name="volume-high" size={16} color={colors.primary} />
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>New-order ring is on</Text>
          </View>
        </Card>
      )}

      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
        <Card style={{ flex: 1, padding: 12, marginBottom: 0 }}><Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>Trips today</Text><Text style={{ fontSize: 22, fontWeight: '800' }}>{st.trips}</Text></Card>
        <Card style={{ flex: 1, padding: 12, marginBottom: 0 }}><Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>Earned today</Text><Text style={{ fontSize: 22, fontWeight: '800' }}>{taka(st.earned)}</Text></Card>
      </View>

      {online && !job && (
        <>
          <Text style={{ fontWeight: '800', fontSize: 16, marginVertical: 8 }}>Orders waiting for a rider</Text>
          {available.length === 0 && <Empty icon="🛵" text="No orders yet. They show here the moment a restaurant starts cooking." />}
          {available.map((o) => (
            <Card key={o._id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: '800', fontSize: 16 }}>{o.restaurant?.name}</Text>
                <Text style={{ color: colors.primary, fontWeight: '800' }}>Earn {taka((o.deliveryFee || 0) + (o.tip || 0))}</Text>
              </View>
              <Text style={{ color: colors.muted, marginTop: 2 }}>To: {o.deliveryAddress?.line}</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{o.distanceKm ? `${o.distanceKm} km · ` : ''}{o.paymentMethod === 'cod' ? `Collect ${taka(o.total)}` : 'Paid online'}</Text>
              <Button small title="Accept" loading={busy === o._id} onPress={() => accept(o)} style={{ marginTop: 10 }} />
            </Card>
          ))}
        </>
      )}
    </ScrollView>
  );
}
