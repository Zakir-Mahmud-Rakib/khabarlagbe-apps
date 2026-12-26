import { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/store';
import { colors, taka } from '../../src/theme';
import { Button, Empty, ErrorText } from '../../src/ui';
import { activeJobs, todayStats, useJobs } from '../../src/jobs';
import { useMe, kycOf, isCycle } from '../../src/me';

const card = { backgroundColor: '#fff', borderRadius: 20, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border };
const km = (n) => (n == null ? '–' : `${n} km`);

function Dist({ a, b }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
      {[['You → shop', a], ['Shop → customer', b]].map(([l, v]) => (
        <View key={l} style={{ flex: 1, backgroundColor: colors.field, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 10 }}>
          <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700' }}>{l}</Text>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '800' }}>{km(v)}</Text>
        </View>
      ))}
    </View>
  );
}

function GoDial({ online, approved, onPress }) {
  const bg = !approved ? '#C9C3B3' : online ? colors.success : colors.accent;
  const fg = !approved ? '#6B665A' : online ? '#fff' : colors.primary;
  return (
    <View style={{ alignItems: 'center', paddingVertical: 14 }}>
      <View style={{ width: 168, height: 168, borderRadius: 84, backgroundColor: approved ? (online ? '#CFEBDC' : '#FBE7B8') : '#E7E2D4', alignItems: 'center', justifyContent: 'center' }}>
        <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={online ? 'Go offline' : 'Go online'} style={{ width: 134, height: 134, borderRadius: 67, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
          {!approved ? <Ionicons name="lock-closed" size={42} color={fg} /> : <Text style={{ fontSize: online ? 22 : 38, fontWeight: '800', color: fg }}>{online ? 'Online' : 'GO'}</Text>}
        </Pressable>
      </View>
      <Text style={{ fontWeight: '800', fontSize: 18, color: colors.text, marginTop: 12 }}>{!approved ? 'You cannot go online yet' : online ? 'You are online' : 'You are offline'}</Text>
      <Text style={{ color: colors.muted, marginTop: 4, textAlign: 'center', paddingHorizontal: 20 }}>{!approved ? 'GO unlocks after admin approves your documents' : online ? 'Orders appear here the moment a shop starts preparing one' : 'Tap GO to start getting orders'}</Text>
    </View>
  );
}

export default function Home() {
  const router = useRouter();
  const user = useAuth((s) => s.user);
  const { me, load: loadMe } = useMe();
  const { online, setOnline, mine, available, carrying, full, rules, claim, load, error } = useJobs();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const jobs = activeJobs(mine);
  const st = todayStats(mine);
  const kyc = kycOf(me);
  const approved = kyc === 'approved';
  const cycle = isCycle(me);
  const maxN = rules?.maxOrders || 2;
  useFocusEffect(useCallback(() => { loadMe(); }, []));
  // Never stay online without approval.
  useEffect(() => { if (me && !approved && online) setOnline(false); }, [me, approved, online]);

  const accept = async (o) => {
    setBusy(o._id); setErr('');
    try { await claim(o._id); router.push(`/job/${o._id}`); }
    catch (e) { setErr(e.message); load(); } finally { setBusy(''); }
  };
  const stageOf = (j) => (j.status === 'preparing' ? (j.restaurant?.kind && j.restaurant.kind !== 'restaurant' ? 'Being packed' : 'Being cooked') : j.status === 'ready' ? 'Go pick up' : 'Out for delivery');
  const vname = me ? (cycle ? 'Cycle' : 'Bike') : '';

  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <View style={{ backgroundColor: colors.primary, paddingTop: 48, paddingBottom: 14, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center' }}>
        <Pressable onPress={() => router.push('/profile')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.page, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {user?.avatar ? <Image source={{ uri: user.avatar }} style={{ width: 44, height: 44 }} /> : <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 18 }}>{(user?.name || 'R')[0].toUpperCase()}</Text>}
        </Pressable>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }} numberOfLines={1}>{user?.name}</Text>
          <Text style={{ color: online ? '#9FE0B8' : '#B5D3DB', fontSize: 12, fontWeight: '700' }}>{online ? 'Online' : 'Offline'}{vname ? ` · ${vname}` : ''}</Text>
        </View>
        <View style={{ backgroundColor: '#1B4652', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>{taka(st.earned)} today</Text></View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }} refreshControl={<RefreshControl refreshing={false} onRefresh={() => { load(); loadMe(); }} />}>
        {kyc === 'pending' ? (
          <View style={[card, { backgroundColor: '#FFF3D6', borderColor: '#F2D48A' }]}>
            <Text style={{ fontWeight: '800', color: '#5A4300' }}>Documents sent. Waiting for approval.</Text>
            <Text style={{ color: '#5A4300', marginTop: 2 }}>You are offline until admin approves your documents.</Text>
          </View>
        ) : !approved && me ? (
          <Pressable onPress={() => router.push(me?.rider?.vehicleType ? '/setup' : '/setup')} style={[card, { flexDirection: 'row', alignItems: 'center' }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: colors.text }}>{kyc === 'rejected' ? 'Documents rejected' : 'Complete your documents'}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{kyc === 'rejected' && me?.rider?.kyc?.note ? me.rider.kyc.note : 'You need approval before you can go online'}</Text>
            </View>
            <Text style={{ color: '#1F6F8B', fontWeight: '800' }}>Open ›</Text>
          </Pressable>
        ) : null}

        <GoDial online={online} approved={approved} onPress={() => (approved ? setOnline(!online) : Alert.alert('You cannot go online yet', 'GO unlocks after admin approves your documents.'))} />
        <ErrorText>{error || err}</ErrorText>

        {jobs.map((job) => (
          <View key={job._id} style={{ backgroundColor: colors.primary, borderRadius: 24, padding: 18, marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ backgroundColor: 'rgba(255,255,255,0.16)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}><Text style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>{stageOf(job)}</Text></View>
              <Text style={{ color: colors.accent, fontWeight: '800' }}>You earn {taka((job.deliveryFee || 0) + (job.tip || 0))}</Text>
            </View>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 19, marginTop: 12 }}>{job.status === 'picked_up' ? `Deliver to ${job.customer?.name || 'customer'}` : `Go to ${job.restaurant?.name}`}</Text>
            <Text style={{ color: '#B5D3DB', marginTop: 2 }}>#{job.orderNo}{jobs.length > 1 ? ` · order ${jobs.indexOf(job) + 1} of ${jobs.length}` : ''}</Text>
            <Pressable onPress={() => router.push(`/job/${job._id}`)} style={{ marginTop: 14, height: 50, borderRadius: 25, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: colors.primary, fontWeight: '800', fontSize: 16 }}>Open this job</Text></Pressable>
          </View>
        ))}

        {online && approved && (
          <>
            <Text style={{ fontWeight: '800', fontSize: 16, marginVertical: 6, color: colors.text }}>{carrying ? 'Add a nearby order' : 'Orders waiting for a rider'}</Text>
            {cycle ? <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>Cycle: short orders only, up to {rules?.cycleKm || 3} km on both legs.</Text> : null}
            {full ? <View style={[card, { backgroundColor: '#FFF3D6', borderColor: '#F2D48A' }]}><Text style={{ color: '#5A4300', fontWeight: '700' }}>You are carrying {maxN} orders. Finish one to take another.</Text></View> : null}
            {!full && available.length === 0 && <Empty icon="🛵" text={carrying ? `No orders close to your current one yet (within ${rules?.nearKm || 1} km).` : 'No orders yet. They show here the moment a shop starts preparing one.'} />}
            {available.map((o) => (
              <View key={o._id} style={card}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, flex: 1 }}>{o.restaurant?.name}</Text>
                  <Text style={{ color: colors.primary, fontWeight: '800' }}>Earn {taka((o.deliveryFee || 0) + (o.tip || 0))}</Text>
                </View>
                {o.pair ? <View style={{ alignSelf: 'flex-start', backgroundColor: '#DDF5E8', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3, marginTop: 6 }}><Text style={{ color: '#0E5A33', fontWeight: '800', fontSize: 12 }}>{o.pair.by === 'shop' ? 'Same shop area' : 'Drop-off near your current order'} · {o.pair.km} km apart</Text></View> : null}
                <Text style={{ color: colors.muted, marginTop: 6 }} numberOfLines={2}>To: {o.deliveryAddress?.line}</Text>
                <Dist a={o.distToShop} b={o.distToCustomer} />
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>{o.paymentMethod === 'cod' ? `Collect ${taka(o.total)}` : 'Paid online'}</Text>
                <Button small title={carrying ? 'Add this order' : 'Accept'} loading={busy === o._id} onPress={() => accept(o)} style={{ marginTop: 10 }} />
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}
