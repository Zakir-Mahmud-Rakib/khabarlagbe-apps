import { useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Button, Card, Chips, Empty, ErrorText, Input, Pill } from '../src/ui';
import { colors, taka } from '../src/theme';

const KINDS = [['percent', 'Percent off'], ['flat', 'Taka off'], ['freedelivery', 'Free delivery'], ['cashback', 'Cashback']];
const AUD = [['customers', 'Customers'], ['riders', 'Riders'], ['restaurants', 'Shops'], ['all', 'Everyone']];
const num = (v) => (v === '' || v == null ? undefined : Number(v));

function NewCoupon({ onDone }) {
  const [f, setF] = useState({ code: '', title: '', kind: 'percent', value: '', minOrder: '', maxDiscount: '', usageLimit: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const save = async () => {
    setBusy(true);
    setErr('');
    try {
      await api.post('/admin/coupons', { code: f.code.trim().toUpperCase(), title: f.title.trim() || undefined, kind: f.kind, value: num(f.value), minOrder: num(f.minOrder), maxDiscount: num(f.maxDiscount), usageLimit: num(f.usageLimit), isPublic: true, isActive: true });
      onDone();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  };
  return (
    <Card>
      <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, marginBottom: 10 }}>New coupon</Text>
      <Input label="Code (3-16 letters or numbers)" value={f.code} onChangeText={(v) => set('code', v)} autoCapitalize="characters" />
      <Input label="Title (shown to customers)" value={f.title} onChangeText={(v) => set('title', v)} />
      <Chips items={KINDS} value={f.kind} onChange={(v) => set('kind', v)} />
      {f.kind !== 'freedelivery' && <Input label={f.kind === 'percent' ? 'Percent (1-100)' : 'Amount (৳)'} value={f.value} onChangeText={(v) => set('value', v)} keyboardType="numeric" />}
      <Input label="Minimum order (৳, optional)" value={f.minOrder} onChangeText={(v) => set('minOrder', v)} keyboardType="numeric" />
      {f.kind === 'percent' && <Input label="Highest discount (৳, optional)" value={f.maxDiscount} onChangeText={(v) => set('maxDiscount', v)} keyboardType="numeric" />}
      <Input label="Total uses allowed (optional)" value={f.usageLimit} onChangeText={(v) => set('usageLimit', v)} keyboardType="numeric" />
      <ErrorText>{err}</ErrorText>
      <Button title="Create coupon" onPress={save} loading={busy} />
    </Card>
  );
}

function Coupons() {
  const { data, error, reload } = useLoad('/admin/coupons');
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState('');
  const toggle = async (c) => { try { await api.put(`/admin/coupons/${c._id}`, { isActive: !c.isActive }); reload(); } catch (e) { setErr(e.message); } };
  const del = async (c) => { try { await api.del(`/admin/coupons/${c._id}`); reload(); } catch (e) { setErr(e.message); } };
  const list = data?.coupons;
  const what = (c) => (c.kind === 'percent' ? `${c.value}% off` : c.kind === 'flat' ? `${taka(c.value)} off` : c.kind === 'cashback' ? `${taka(c.value)} cashback` : 'Free delivery');
  return (
    <>
      {adding ? <NewCoupon onDone={() => { setAdding(false); reload(); }} /> : <Button title="+ New coupon" onPress={() => setAdding(true)} style={{ marginBottom: 12 }} />}
      <ErrorText>{error || err}</ErrorText>
      {!list && !error && <Empty icon="⏳" text="Loading…" />}
      {list && !list.length && <Empty icon="🏷️" text="No coupons yet" />}
      {list?.map((c) => (
        <Card key={c._id}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: colors.text, fontSize: 16 }}>{c.code}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{c.title || ''} {c.restaurant?.name ? `· ${c.restaurant.name}` : ''}</Text>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                <Pill text={what(c)} />
                <Pill text={`Used ${c.used || 0}${c.usageLimit ? ` / ${c.usageLimit}` : ''}`} color={colors.muted} bg={colors.field} />
              </View>
            </View>
            <Switch value={!!c.isActive} onValueChange={() => toggle(c)} trackColor={{ true: colors.primary }} />
          </View>
          <Text onPress={() => del(c)} style={{ color: colors.danger, fontWeight: '700', marginTop: 10 }}>Delete</Text>
        </Card>
      ))}
    </>
  );
}

function Broadcast() {
  const [f, setF] = useState({ title: '', body: '', audience: 'customers' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    setErr('');
    setMsg('');
    try {
      const ok = await new Promise((res) => Alert.alert('Send to everyone?', `"${f.title}" goes to all chosen customers now. This cannot be undone.`, [{ text: 'Cancel', style: 'cancel', onPress: () => res(false) }, { text: 'Send', onPress: () => res(true) }]));
      if (!ok) { setBusy(false); return; }
      const r = await api.post('/admin/coupons/broadcast/send', f);
      setMsg(`Sent${r.sent != null ? ` to ${r.sent}` : ''}`);
      setF({ ...f, title: '', body: '' });
    } catch (e) {
      setErr(e.message);
    }
    setBusy(false);
  };
  return (
    <Card>
      <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, marginBottom: 10 }}>Send a notification</Text>
      <Chips items={AUD} value={f.audience} onChange={(v) => setF({ ...f, audience: v })} />
      <Input label="Title" value={f.title} onChangeText={(v) => setF({ ...f, title: v })} maxLength={60} />
      <Input label="Message" value={f.body} onChangeText={(v) => setF({ ...f, body: v })} multiline maxLength={180} style={{ height: 100, textAlignVertical: 'top', paddingTop: 12 }} />
      <ErrorText>{err}</ErrorText>
      {msg ? <Text style={{ color: colors.success, fontWeight: '700', marginBottom: 10 }}>{msg}</Text> : null}
      <Button title="Send now" onPress={send} loading={busy} disabled={!f.title.trim() || !f.body.trim()} />
    </Card>
  );
}

export default function Offers() {
  const [tab, setTab] = useState('coupons');
  return (
    <SubScreen title="Offers">
      <Chips items={[['coupons', 'Coupons'], ['broadcast', 'Send notification']]} value={tab} onChange={setTab} />
      {tab === 'coupons' ? <Coupons /> : <Broadcast />}
    </SubScreen>
  );
}
