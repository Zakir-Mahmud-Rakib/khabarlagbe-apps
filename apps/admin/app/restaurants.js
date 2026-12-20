import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Switch, Text, TextInput, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Button, Card, Chips, Empty, ErrorText, Input } from '../src/ui';
import { colors } from '../src/theme';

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

export default function Restaurants() {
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
      <Button small title="+ New restaurant" onPress={() => router.push('/restaurant-new')} style={{ marginBottom: 12 }} />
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
            <Switch value={!!r.isApproved} onValueChange={() => toggle(r)} trackColor={{ true: colors.primary }} />
          </View>
          <Text onPress={() => setOpen(open === r._id ? null : r._id)} style={{ color: colors.primary, fontWeight: '800', marginTop: 10 }}>{open === r._id ? 'Close' : 'Commission and type'}</Text>
          {open === r._id && <Pricing r={r} onDone={() => { setOpen(null); reload(); }} />}
        </Card>
      ))}
    </SubScreen>
  );
}
