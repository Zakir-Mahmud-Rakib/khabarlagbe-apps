import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/store';
import { colors, taka } from '../../src/theme';
import { Button, Card, Empty, ErrorText } from '../../src/ui';
import { activeJob, todayStats, useJobs } from '../../src/jobs';
import { Ionicons } from '@expo/vector-icons';

const soft = { shadowColor: '#A05010', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 };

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

  const stage = job ? (job.status === 'preparing' ? (job.restaurant?.kind && job.restaurant.kind !== 'restaurant' ? 'Order is being packed' : 'Food is being cooked') : job.status === 'ready' ? 'Go pick up' : 'Out for delivery') : '';

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 30 }} refreshControl={<RefreshControl refreshing={false} onRefresh={load} />}>
      <View style={[{ backgroundColor: '#fff', borderRadius: 20, padding: 14, flexDirection: 'row', alignItems: 'center', marginBottom: 12 }, soft]}>
        <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontWeight: '800', fontSize: 18 }}>{(user?.name || 'R')[0]}</Text>
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>Hello, {user?.name}</Text>
          <Text style={{ color: online ? '#1E7A48' : colors.muted, fontSize: 12, fontWeight: '600' }}>{online ? 'Online, you can receive orders' : 'You are offline'}</Text>
        </View>
        <Switch value={online} onValueChange={setOnline} trackColor={{ true: colors.primary, false: '#D9D0C7' }} thumbColor="#fff" />
      </View>
      <ErrorText>{error || err}</ErrorText>

      {job && (
        <View style={[{ backgroundColor: colors.brand, borderRadius: 24, padding: 18, marginBottom: 12, overflow: 'hidden' }, soft]}>
          <View style={{ position: 'absolute', right: -30, top: -40, width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.12)' }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{stage}</Text>
            </View>
            <Text style={{ color: '#fff', fontWeight: '800' }}>You earn {taka((job.deliveryFee || 0) + (job.tip || 0))}</Text>
          </View>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 20, marginTop: 12 }}>{job.status === 'ready' || job.status === 'preparing' ? `Go to ${job.restaurant?.name}` : `Deliver to ${job.customer?.name || 'customer'}`}</Text>
          <Text style={{ color: '#fff', opacity: 0.9, marginTop: 2 }}>#{job.orderNo}</Text>
          <Pressable onPress={() => router.push(`/job/${job._id}`)} style={{ marginTop: 14, height: 52, borderRadius: 26, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.primary, fontWeight: '800', fontSize: 16 }}>Open this job</Text></Pressable>
        </View>
      )}

      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
        <View style={[{ flex: 1, backgroundColor: '#fff', borderRadius: 18, padding: 14 }, soft]}>
          <View style={{ width: 32, height: 32, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="bicycle" size={18} color={colors.primary} /></View>
          <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700', marginTop: 8 }}>Trips today</Text>
          <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>{st.trips}</Text>
        </View>
        <View style={[{ flex: 1, backgroundColor: '#fff', borderRadius: 18, padding: 14 }, soft]}>
          <View style={{ width: 32, height: 32, borderRadius: 11, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="cash" size={18} color={colors.primary} /></View>
          <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700', marginTop: 8 }}>Earned today</Text>
          <Text style={{ fontSize: 24, fontWeight: '800', color: colors.text }}>{taka(st.earned)}</Text>
        </View>
      </View>

      {!online && !job && (
        <Card style={{ alignItems: 'center', paddingVertical: 30 }}>
          <Ionicons name="moon" size={40} color={colors.primary} />
          <Text style={{ fontWeight: '800', fontSize: 17, marginTop: 10, color: colors.text }}>Go online to get new jobs</Text>
          <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 4 }}>Switch on Online. A loud ring tells you the moment an order is ready.</Text>
        </Card>
      )}

      {online && !job && (
        <>
          <View style={[{ backgroundColor: '#fff', borderRadius: 18, padding: 14, flexDirection: 'row', alignItems: 'center', marginBottom: 12 }, soft]}>
            <Ionicons name="volume-high" size={20} color={colors.primary} />
            <Text style={{ marginLeft: 10, color: colors.text, fontWeight: '700', flex: 1 }}>Waiting for the next order</Text>
            <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>Ring is on</Text>
          </View>
          <Text style={{ fontWeight: '800', fontSize: 16, marginVertical: 8, color: colors.text }}>Orders waiting for a rider</Text>
          {available.length === 0 && <Empty icon="🛵" text="No orders yet. They show here the moment a shop starts preparing one." />}
          {available.map((o) => (
            <Card key={o._id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{o.restaurant?.name}</Text>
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
