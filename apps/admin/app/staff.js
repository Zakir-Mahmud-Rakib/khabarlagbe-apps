import { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Button, Card, Chips, Empty, ErrorText, Input } from '../src/ui';
import { colors } from '../src/theme';

const LABEL = { dashboard: 'Home / dashboard', orders: 'Orders', restaurants: 'Restaurants', accounts: 'Accounts', ledger: 'Ledger', users: 'Users', ads: 'Ads', offers: 'Offers', messages: 'Messages', payments: 'Payments', kyc: 'KYC review', riders: 'Rider map', pnl: 'Profit and loss', rides: 'Rides' };
const LEVELS = [['', 'None'], ['view', 'View'], ['edit', 'Edit']];

function Form({ item, menus, presets, onDone }) {
  const [f, setF] = useState({ name: item?.name || '', phone: item?.phone || '', password: '', roleName: item?.staff?.roleName || 'Accounts' });
  const [perms, setPerms] = useState(item?.staff?.perms || { ...(presets.Accounts || {}) });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const pick = (r) => { setF((p) => ({ ...p, roleName: r })); if (presets[r]) setPerms({ ...presets[r] }); };
  const setLevel = (m, v) => { const n = { ...perms }; if (v) n[m] = v; else delete n[m]; setPerms(n); setF((p) => ({ ...p, roleName: 'Custom' })); };
  const save = async () => {
    setBusy(true);
    setErr('');
    try {
      const body = { name: f.name, roleName: f.roleName, perms };
      if (item) await api.patch(`/admin/staff/${item._id}`, { ...body, ...(f.password ? { password: f.password } : {}) });
      else await api.post('/admin/staff', { ...body, phone: f.phone, password: f.password });
      onDone();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  };
  return (
    <Card>
      <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, marginBottom: 10 }}>{item ? `Edit ${item.name}` : 'New staff member'}</Text>
      <Input label="Name" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
      {!item && <Input label="Phone (login)" value={f.phone} onChangeText={(v) => setF({ ...f, phone: v })} keyboardType="phone-pad" />}
      <Input label={item ? 'New password (leave empty to keep)' : 'Password (6+ characters)'} value={f.password} onChangeText={(v) => setF({ ...f, password: v })} />
      <Text style={{ fontSize: 13, color: colors.muted, fontWeight: '600', marginBottom: 4 }}>Role</Text>
      <Chips items={[...Object.keys(presets), 'Custom'].map((r) => [r, r])} value={f.roleName} onChange={pick} />
      {menus.map((m) => (
        <View key={m} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.border }}>
          <Text style={{ flex: 1, color: colors.text, fontWeight: '600' }}>{LABEL[m] || m}</Text>
          <View style={{ flexDirection: 'row', backgroundColor: colors.field, borderRadius: 999, padding: 3 }}>
            {LEVELS.map(([v, l]) => {
              const on = (perms[m] || '') === v;
              return (
                <Pressable key={v} onPress={() => setLevel(m, v)} style={{ paddingHorizontal: 11, paddingVertical: 7, borderRadius: 999, backgroundColor: on ? (v ? colors.primary : '#fff') : 'transparent' }}>
                  <Text style={{ fontWeight: '700', fontSize: 12, color: on ? (v ? '#fff' : colors.text) : colors.muted }}>{l}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
      <ErrorText>{err}</ErrorText>
      <View style={{ gap: 8, marginTop: 12 }}>
        <Button title="Save" onPress={save} loading={busy} />
        <Button title="Cancel" variant="outline" onPress={onDone} />
      </View>
    </Card>
  );
}

export default function Staff() {
  const { data, error, refreshing, refresh, reload } = useLoad('/admin/staff');
  const [edit, setEdit] = useState(null); // {item}
  const [err, setErr] = useState('');
  const toggle = async (u) => { try { await api.patch(`/admin/staff/${u._id}`, { isActive: !u.isActive }); reload(); } catch (e) { setErr(e.message); } };
  return (
    <SubScreen title="Staff and roles" refreshing={refreshing} onRefresh={refresh}>
      <Text style={{ color: colors.muted, marginBottom: 12 }}>Give a team member only the menus you choose. They can do nothing outside them.</Text>
      <ErrorText>{error || err}</ErrorText>
      {edit ? (
        <Form item={edit.item} menus={data.menus} presets={data.presets} onDone={() => { setEdit(null); reload(); }} />
      ) : (
        <>
          <Button title="+ New staff" onPress={() => setEdit({ item: null })} disabled={!data} style={{ marginBottom: 12 }} />
          {!data && !error && <Empty icon="⏳" text="Loading…" />}
          {data && !data.staff.length && <Empty icon="🛡️" text="No staff yet" />}
          {data?.staff.map((u) => (
            <Card key={u._id}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: colors.text }}>{u.name} · {u.staff?.roleName}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{u.phone}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{Object.entries(u.staff?.perms || {}).map(([m, l]) => `${LABEL[m] || m} (${l})`).join(', ')}</Text>
                </View>
                <Switch value={u.isActive !== false} onValueChange={() => toggle(u)} trackColor={{ true: colors.primary }} />
              </View>
              <Text onPress={() => setEdit({ item: u })} style={{ color: colors.primary, fontWeight: '800', marginTop: 10 }}>Edit permissions</Text>
            </Card>
          ))}
        </>
      )}
    </SubScreen>
  );
}
