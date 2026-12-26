import { lvl, usePerms } from '../src/perms';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Switch, Text, TextInput, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Button, Card, Chips, Empty, ErrorText, Input } from '../src/ui';
import { colors } from '../src/theme';
import CatSelect from '../src/CatSelect';

function Pricing({ r, onDone }) {
  const [f, setF] = useState({ kind: r.kind || 'restaurant', commissionPct: r.commissionPct != null ? String(r.commissionPct) : '', markupPct: r.markupPct != null ? String(r.markupPct) : '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    setErr('');
    try {
      await api.patch(`/admin/restaurants/${r._id}/pricing`, { kind: f.kind, commissionPct: f.commissionPct === '' ? null : Number(f.commissionPct), markupPct: f.markupPct === '' ? null : Number(f.markupPct) });
      onDone();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  };
  return (
    <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 }}>
      <Chips items={[['restaurant', 'Restaurant'], ['grocery', 'Grocery'], ['pharmacy', 'Pharmacy']]} value={f.kind} onChange={(v) => setF({ ...f, kind: v })} />
      <Input label="Commission % (empty = default)" value={f.commissionPct} onChangeText={(v) => setF({ ...f, commissionPct: v })} keyboardType="numeric" />
      <Input label="Hidden menu markup % (empty = none)" value={f.markupPct} onChangeText={(v) => setF({ ...f, markupPct: v })} keyboardType="numeric" />
      <ErrorText>{err}</ErrorText>
      <Button small title="Save" onPress={save} loading={busy} />
    </View>
  );
}

function OwnerPassword({ r }) {
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setMsg('');
    setBusy(true);
    try {
      await api.patch(`/admin/users/${r.owner._id}/password`, { password: pw });
      setMsg('Password changed');
      setPw('');
    } catch (e) {
      setMsg(e.message);
    }
    setBusy(false);
  };
  if (!r.owner?._id) return <Text style={{ color: colors.muted, marginTop: 12 }}>No owner account linked</Text>;
  return (
    <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 }}>
      <Text style={{ color: colors.muted, marginBottom: 6 }}>Login: {r.owner.phone}</Text>
      <Input label="New password (6+ characters)" value={pw} onChangeText={setPw} />
      {msg ? <Text style={{ color: msg === 'Password changed' ? colors.success : colors.danger, marginBottom: 8, fontWeight: '700' }}>{msg}</Text> : null}
      <Button small title="Reset password" onPress={save} loading={busy} disabled={pw.length < 6} />
    </View>
  );
}

function Details({ r, onDone }) {
  const [f, setF] = useState({ name: r.name || '', ownerName: r.owner?.name || '', phone: r.phone || '', address: r.address || '', cuisines: r.cuisines || [], openingTime: r.openingTime || '', closingTime: r.closingTime || '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF({ ...f, [k]: v });
  const save = async () => {
    setBusy(true);
    setErr('');
    try {
      await api.patch(`/admin/restaurants/${r._id}/details`, f);
      onDone();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  };
  return (
    <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 }}>
      <Input label="Shop name" value={f.name} onChangeText={set('name')} />
      <Input label="Owner name" value={f.ownerName} onChangeText={set('ownerName')} />
      <Input label="Phone" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
      <Input label="Address" value={f.address} onChangeText={set('address')} />
      <CatSelect label="Category" scope="shop" kind={r.kind || 'restaurant'} multi value={f.cuisines} onChange={set('cuisines')} placeholder="Choose category" />
      <Input label="Opening time (HH:MM)" value={f.openingTime} onChangeText={set('openingTime')} />
      <Input label="Closing time (HH:MM)" value={f.closingTime} onChangeText={set('closingTime')} />
      <ErrorText>{err}</ErrorText>
      <Button small title="Save details" onPress={save} loading={busy} />
    </View>
  );
}

export default function Restaurants() {
  const addOk = lvl(usePerms(), 'restaurants', 'add');
  const fullOk = lvl(usePerms(), 'restaurants', 'full');
  const router = useRouter();
  const { data, error, refreshing, refresh, reload } = useLoad('/admin/restaurants');
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const toggle = async (r) => {
    setErr('');
    try {
      await api.patch(`/admin/restaurants/${r._id}/approve`, { isApproved: !r.isApproved });
      reload();
    } catch (e) {
      setErr(e.message);
    }
  };
  const list = data?.restaurants?.filter((r) => !q.trim() || `${r.name} ${r.phone || ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <SubScreen title="Restaurants" refreshing={refreshing} onRefresh={refresh}>
      {addOk ? <Button small title="+ New restaurant" onPress={() => router.push('/restaurant-new')} style={{ marginBottom: 12 }} /> : null}
      <TextInput value={q} onChangeText={setQ} placeholder="Search by name or phone" placeholderTextColor={colors.muted} style={{ height: 48, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', paddingHorizontal: 14, marginBottom: 12, color: colors.text }} />
      <ErrorText>{error || err}</ErrorText>
      {!list && !error && <Empty icon="⏳" text="Loading…" />}
      {list && !list.length && <Empty icon="🏪" text="No restaurants" />}
      {list?.map((r) => (
        <Card key={r._id}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: colors.text }}>{r.name}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{r.phone || r.address || ''}</Text>
              <Text style={{ color: r.isApproved ? colors.success : colors.danger, fontSize: 12, fontWeight: '700', marginTop: 2 }}>{r.isApproved ? 'Approved' : 'Waiting approval'} · {r.kind === 'grocery' ? 'Grocery' : r.kind === 'pharmacy' ? 'Pharmacy' : 'Restaurant'} · {r.commissionPct != null ? `${r.commissionPct}%` : 'default commission'}</Text>
            </View>
            <Switch disabled={!fullOk} value={!!r.isApproved} onValueChange={() => toggle(r)} trackColor={{ true: colors.primary }} />
          </View>
          <View style={{ flexDirection: 'row', gap: 16, marginTop: 10, flexWrap: 'wrap' }}>
            <Text onPress={() => setOpen(open === r._id + 'p' ? null : r._id + 'p')} style={{ color: colors.primary, fontWeight: '800' }}>{open === r._id + 'p' ? 'Close' : 'Commission and type'}</Text>
            <Text onPress={() => setOpen(open === r._id + 'd' ? null : r._id + 'd')} style={{ color: colors.primary, fontWeight: '800' }}>{open === r._id + 'd' ? 'Close' : 'Edit details'}</Text>
            <Text onPress={() => setOpen(open === r._id + 'w' ? null : r._id + 'w')} style={{ color: colors.primary, fontWeight: '800' }}>{open === r._id + 'w' ? 'Close' : 'Password'}</Text>
          </View>
          {open === r._id + 'p' && <Pricing r={r} onDone={() => { setOpen(null); reload(); }} />}
          {open === r._id + 'w' && <OwnerPassword r={r} />}
          {open === r._id + 'd' && <Details r={r} onDone={() => { setOpen(null); reload(); }} />}
        </Card>
      ))}
    </SubScreen>
  );
}
