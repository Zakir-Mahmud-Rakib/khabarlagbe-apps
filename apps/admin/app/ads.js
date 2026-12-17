import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Switch, Text, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Button, Card, Chips, Empty, ErrorText, Input, Pill, when } from '../src/ui';
import { colors, taka } from '../src/theme';

const TYPE = { banner: 'Home banner', popup: 'Popup ad', boost: 'Boost' };
const PLACE = { banner: 'home', popup: 'popup', tracking: 'tracking' };
const PAY = { online: 'Online (EPS)', offline: 'Offline', deduct: 'Deduct from earnings' };
const PSTAT = { pending: 'Not paid', paid: 'Paid', refund_due: 'Refund due', refunded: 'Refunded', deducted: 'Deducted' };

function Requests() {
  const [status, setStatus] = useState('pending');
  const [note, setNote] = useState('');
  const { data, error, reload } = useLoad(`/admin/promos/requests${status ? `?status=${status}` : ''}`, 30000);
  const [err, setErr] = useState('');
  const act = async (r, what) => {
    setErr('');
    try {
      await api.patch(`/admin/promos/requests/${r._id}/${what}`, what === 'reject' ? { note } : {});
      reload();
    } catch (e) {
      setErr(e.message);
    }
  };
  const list = data?.requests;
  return (
    <>
      <Chips items={[['pending', 'Waiting'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['', 'All']]} value={status} onChange={setStatus} />
      <Input label="Reason (sent to the shop when you reject)" value={note} onChangeText={setNote} />
      <ErrorText>{error || err}</ErrorText>
      {!list && !error && <Empty icon="⏳" text="Loading…" />}
      {list && !list.length && <Empty icon="📢" text="No requests" />}
      {list?.map((r) => (
        <Card key={r._id}>
          <Text style={{ fontWeight: '800', color: colors.text, fontSize: 16 }}>{r.restaurant?.name}</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{when(r.createdAt)}</Text>
          <Text style={{ color: colors.text, marginTop: 6, fontWeight: '700' }}>{TYPE[r.type]}{r.type === 'popup' ? ` · ${r.template}` : ''} · {r.days} days · {taka(r.amount)}</Text>
          <Text style={{ color: colors.muted, marginTop: 2 }}>{r.target === 'combo' ? `Combo: ${r.combo?.name} (${taka(r.combo?.price)})` : r.target === 'food' ? `Dish: ${r.food?.name || ''}` : 'Whole shop'}</Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            <Pill text={PAY[r.payMethod]} color={colors.muted} bg={colors.field} />
            <Pill text={PSTAT[r.payStatus]} color={r.payStatus === 'paid' || r.payStatus === 'deducted' ? '#085041' : '#7A4100'} bg={r.payStatus === 'paid' || r.payStatus === 'deducted' ? '#E1F5EE' : '#FDE9D4'} />
            {r.status !== 'pending' ? <Pill text={r.status} color={r.status === 'approved' ? '#085041' : '#791F1F'} bg={r.status === 'approved' ? '#E1F5EE' : '#FCEBEB'} /> : null}
          </View>
          {r.adminNote ? <Text style={{ color: colors.muted, marginTop: 6 }}>{r.adminNote}</Text> : null}
          {r.status === 'pending' && (
            <View style={{ marginTop: 12, gap: 8 }}>
              {r.payMethod === 'offline' && r.payStatus !== 'paid' && <Button small variant="outline" title="Money received (mark paid)" onPress={() => act(r, 'paid')} />}
              <Button small title="Approve" onPress={() => act(r, 'approve')} />
              <Button small variant="danger" title="Reject" onPress={() => act(r, 'reject')} />
            </View>
          )}
          {r.payStatus === 'refund_due' && <Button small variant="outline" title="I returned the money" onPress={() => act(r, 'refunded')} style={{ marginTop: 10 }} />}
        </Card>
      ))}
    </>
  );
}

function Pricing() {
  const { data, error } = useLoad('/admin/promos/pricing');
  const [p, setP] = useState(null);
  const [msg, setMsg] = useState('');
  const cur = p || data?.pricing;
  if (!cur) return <Empty icon="⏳" text={error || 'Loading…'} />;
  const upd = (t, fn) => setP({ ...cur, [t]: fn(cur[t]) });
  const save = async () => {
    setMsg('');
    try {
      const d = await api.put('/admin/promos/pricing', { pricing: cur });
      setP(d.pricing);
      setMsg('Saved');
    } catch (e) {
      setMsg(e.message);
    }
  };
  return (
    <>
      <Text style={{ color: colors.muted, marginBottom: 12 }}>What a shop pays for each kind of ad. Shops see this chart in their app.</Text>
      {Object.keys(TYPE).map((t) => (
        <Card key={t}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, fontWeight: '800', fontSize: 16, color: colors.text }}>{TYPE[t]}</Text>
            <Switch value={cur[t].enabled !== false} onValueChange={(v) => upd(t, (x) => ({ ...x, enabled: v }))} trackColor={{ true: colors.primary }} />
          </View>
          {cur[t].prices.map((r, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 8 }}>
              <Input style={{ width: 80, height: 46 }} value={String(r.days)} keyboardType="numeric" onChangeText={(v) => upd(t, (x) => ({ ...x, prices: x.prices.map((y, j) => (j === i ? { ...y, days: v } : y)) }))} />
              <Text style={{ color: colors.muted, marginBottom: 14 }}>days</Text>
              <Input style={{ width: 110, height: 46 }} value={String(r.price)} keyboardType="numeric" onChangeText={(v) => upd(t, (x) => ({ ...x, prices: x.prices.map((y, j) => (j === i ? { ...y, price: v } : y)) }))} />
              <Text style={{ color: colors.muted, marginBottom: 14 }}>৳</Text>
              <Text onPress={() => upd(t, (x) => ({ ...x, prices: x.prices.filter((_, j) => j !== i) }))} style={{ color: colors.danger, fontWeight: '800', marginBottom: 14 }}>Remove</Text>
            </View>
          ))}
          <Text onPress={() => upd(t, (x) => ({ ...x, prices: [...x.prices, { days: 1, price: 0 }] }))} style={{ color: colors.primary, fontWeight: '800', marginTop: 8 }}>+ Add duration</Text>
        </Card>
      ))}
      {msg ? <Text style={{ color: msg === 'Saved' ? colors.success : colors.danger, marginBottom: 8, fontWeight: '700' }}>{msg}</Text> : null}
      <Button title="Save prices" onPress={save} />
    </>
  );
}

function Running({ kind }) {
  const router = useRouter();
  const { data, error, reload } = useLoad(kind === 'boost' ? '/admin/promos/boosts' : '/admin/promos/banners');
  const [err, setErr] = useState('');
  const list = kind === 'boost' ? data?.boosts : data?.banners?.filter((b) => (b.placement || 'home') === PLACE[kind]);
  const path = kind === 'boost' ? 'boosts' : 'banners';
  const toggle = async (x) => { try { await api.put(`/admin/promos/${path}/${x._id}`, { isActive: !x.isActive }); reload(); } catch (e) { setErr(e.message); } };
  const del = async (x) => { try { await api.del(`/admin/promos/${path}/${x._id}`); reload(); } catch (e) { setErr(e.message); } };
  const live = (x) => x.isActive && new Date(x.startAt) <= new Date() && new Date(x.endAt) >= new Date();
  return (
    <>
      {kind !== 'boost' ? <Button small title={`+ New ${kind === 'banner' ? 'home banner' : kind === 'popup' ? 'popup ad' : 'order-map ad'}`} onPress={() => router.push({ pathname: '/ad-new', params: { placement: PLACE[kind] } })} style={{ marginBottom: 12 }} /> : null}
      <ErrorText>{error || err}</ErrorText>
      {!list && !error && <Empty icon="⏳" text="Loading…" />}
      {list && !list.length && <Empty icon="📢" text="Nothing here yet" />}
      {list?.map((x) => (
        <Card key={x._id}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: colors.text }}>{kind === 'boost' ? x.food?.name || x.restaurant?.name : x.title}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{x.restaurant?.name || (x.advertiser ? `Company: ${x.advertiser}` : '')}{x.food && kind !== 'boost' ? ` · ${x.food.name}` : ''}</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{when(x.startAt)} to {when(x.endAt)} · {taka(x.amountPaid)}</Text>
              <View style={{ marginTop: 6 }}><Pill text={live(x) ? 'Running' : x.isActive ? 'Not running now' : 'Paused'} color={live(x) ? '#085041' : colors.muted} bg={live(x) ? '#E1F5EE' : colors.field} /></View>
            </View>
            <Switch value={!!x.isActive} onValueChange={() => toggle(x)} trackColor={{ true: colors.primary }} />
          </View>
          <Text onPress={() => del(x)} style={{ color: colors.danger, fontWeight: '700', marginTop: 10 }}>Delete</Text>
        </Card>
      ))}
    </>
  );
}

export default function Ads() {
  const [tab, setTab] = useState('requests');
  return (
    <SubScreen title="Ads">
      <Chips items={[['requests', 'Requests'], ['pricing', 'Price chart'], ['banner', 'Banners'], ['popup', 'Popups'], ['tracking', 'Order-map'], ['boost', 'Boosts']]} value={tab} onChange={setTab} />
      {tab === 'requests' && <Requests />}
      {tab === 'pricing' && <Pricing />}
      {['banner', 'popup', 'tracking', 'boost'].includes(tab) && <Running kind={tab} key={tab} />}
    </SubScreen>
  );
}
