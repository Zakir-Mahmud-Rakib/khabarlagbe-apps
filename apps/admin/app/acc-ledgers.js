import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import SubScreen from '../src/SubScreen';
import { api } from '../src/api';
import { Button, Card, Chips, Empty, ErrorText, Input } from '../src/ui';
import { colors, taka } from '../src/theme';
import { Search } from '../src/acc';
import { lvl, usePerms } from '../src/perms';

const TITLE = { shops: 'Shop ledger', riders: 'Rider ledger', drivers: 'Ride driver ledger', customers: 'Customer ledger' };
const PERM = { shops: 'acc_shop', riders: 'acc_rider', drivers: 'acc_driver', customers: 'acc_customer' };

export default function AccLedgers() {
  const { kind = 'shops' } = useLocalSearchParams();
  const router = useRouter();
  const ps = usePerms();
  const [q, setQ] = useState('');
  const [sk, setSk] = useState('');
  const [type, setType] = useState('');
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [limit, setLimit] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    setD(null); setErr('');
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (kind === 'shops' && sk) p.set('kind', sk);
    if (kind === 'drivers' && type) p.set('type', type);
    const t = setTimeout(() => api.get(`/admin/books/ledger/${kind}?${p}`).then((r) => { setD(r); setLimit(String(r.limit ?? '')); }).catch((e) => setErr(e.message)), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [kind, q, sk, type]);
  const list = d ? d[kind] || d.shops || [] : [];
  const open = (x) => router.push({ pathname: '/acc-party', params: { kind, id: x._id, name: x.name } });
  const saveLimit = async () => { try { const r = await api.put('/admin/books/driver-limit', { limit: Number(limit) || 0 }); setMsg(`Saved. Drivers who owe more than ${taka(r.limit)} cannot go online.`); } catch (e) { setMsg(e.message); } };
  const sub = (x) => (kind === 'shops' ? `${x.kind}${x.approved === false ? ' · not approved' : ''}` : kind === 'drivers' ? [x.type, x.plate, x.phone].filter(Boolean).join(' · ') : x.phone || '');
  const amount = (x) => (kind === 'shops' ? `${x.balance < 0 ? 'Owes us' : 'We owe'} ${taka(Math.abs(x.balance))}` : kind === 'riders' ? `Cash ${taka(Math.max(0, x.cashOwed))} · Earn ${taka(Math.max(0, x.earningsOwed))}` : kind === 'drivers' ? `Due ${taka(x.due)}` : `Total ${taka(x.total)} · Unpaid ${taka(x.unpaid)}`);
  return (
    <SubScreen title={TITLE[kind] || 'Ledger'}>
      <Search value={q} onChange={setQ} placeholder={kind === 'shops' ? 'Type a shop name' : 'Type a name or phone'} />
      {kind === 'shops' ? <Chips items={[['', 'All'], ['restaurant', 'Restaurant'], ['grocery', 'Grocery'], ['pharmacy', 'Pharmacy']]} value={sk} onChange={setSk} /> : null}
      {kind === 'drivers' && d?.types ? <Chips items={[['', 'All types'], ...d.types.map((t) => [t.name, t.name])]} value={type} onChange={setType} /> : null}
      <ErrorText>{err}</ErrorText>
      {!d && !err && <Empty icon="⏳" text="Loading…" />}
      {d && !list.length && <Empty icon="📒" text="Nothing found" />}
      {list.map((x) => (
        <Pressable key={x._id} onPress={() => open(x)}>
          <Card style={{ padding: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: colors.text }}>{x.name}</Text><Text style={{ color: colors.muted, fontSize: 12 }}>{sub(x)}</Text></View>
              <Text style={{ fontWeight: '800', color: x.balance < 0 || (kind === 'drivers' && d.limit && x.due > d.limit) ? colors.danger : colors.text, fontSize: 12, textAlign: 'right', maxWidth: 150 }}>{amount(x)}</Text>
            </View>
          </Card>
        </Pressable>
      ))}
      {kind === 'drivers' && d ? (
        <Card>
          <Text style={{ fontWeight: '800', color: colors.text }}>Due limit</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>A driver who owes more commission than this cannot go online until he pays. Use 0 for no limit.</Text>
          <Input value={limit} onChangeText={(v) => setLimit(v.replace(/\D/g, ''))} keyboardType="number-pad" editable={lvl(ps, PERM[kind], 'full')} />
          {lvl(ps, PERM[kind], 'full') ? <Button small title="Save limit" onPress={saveLimit} /> : null}
          {msg ? <Text style={{ color: colors.muted, marginTop: 6 }}>{msg}</Text> : null}
        </Card>
      ) : null}
    </SubScreen>
  );
}
