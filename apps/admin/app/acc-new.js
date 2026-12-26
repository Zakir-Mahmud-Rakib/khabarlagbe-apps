import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import SubScreen from '../src/SubScreen';
import { api } from '../src/api';
import { useAuth } from '../src/store';
import { Button, Card, ErrorText, Input } from '../src/ui';
import DatePick from '../src/DatePick';
import { colors, taka } from '../src/theme';
import { AccountPick, Label, PartyPick, dmhm, today } from '../src/acc';

const TYPES = [
  ['expense', 'Expense', 'Rent, salary, hosting, anything we spent'],
  ['direct_income', 'Direct income', 'Joining fee, subscription, service charge'],
  ['other_income', 'Other income', 'Money that is not an order or an ad'],
  ['from_restaurant', 'Received from a restaurant', 'Reduces what they owe us'],
  ['paid_restaurant', 'Paid a restaurant', 'Reduces what we owe that restaurant'],
  ['paid_rider', 'Paid a rider', 'Delivery fee or incentive paid out'],
  ['rider_cash', 'Rider handed in cash', 'Reduces the cash the rider holds'],
  ['driver_commission', 'Driver paid commission', 'Ride commission paid by a driver'],
  ['fix', 'Fix a mistake', 'Correct a shop, rider or driver balance'],
];
const CATS = { expense: ['Rent', 'Salary', 'Hosting', 'Marketing', 'Transport', 'Office', 'Internet', 'Other'], direct_income: ['Joining fee', 'Subscription', 'Service charge', 'Registration fee'], other_income: ['Other income', 'Interest', 'Refund'] };

export default function AccNew() {
  const router = useRouter();
  const pre = useLocalSearchParams();
  const user = useAuth((s) => s.user);
  const [accounts, setAccounts] = useState(null);
  const [parties, setParties] = useState({ restaurants: [], riders: [], drivers: [] });
  const [type, setType] = useState(TYPES.some((t) => t[0] === pre.type) ? String(pre.type) : 'expense');
  const [f, setF] = useState({ amount: pre.amount ? String(pre.amount) : '', date: today(), note: '', category: '', paidTo: '', account: '', trxId: '', restaurant: pre.restaurant ? String(pre.restaurant) : '', rider: pre.rider ? String(pre.rider) : '', driver: '', fixParty: 'restaurant', fixSign: '+' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const load = () => {
    api.get('/admin/books/accounts').then((r) => setAccounts(r.accounts.filter((a) => a.isActive))).catch(() => setAccounts([]));
    api.get('/admin/books/parties').then(setParties).catch(() => {});
  };
  useEffect(load, []);
  const acc = (accounts || []).find((a) => a._id === f.account);
  const money = ['expense', 'direct_income', 'other_income'].includes(type);
  const needsAccount = type !== 'fix' && (accounts || []).length > 0;
  const shopInfo = (x) => (x.balance > 0 ? `We owe ${taka(x.balance)}` : x.balance < 0 ? `They owe us ${taka(-x.balance)}` : 'Balance is zero');
  const save = async () => {
    setErr('');
    if (!Number(f.amount)) return setErr('Enter the amount');
    if (needsAccount && !f.account) return setErr('Choose which money account');
    if (type === 'fix' && !f.note.trim()) return setErr('Write why you are fixing it');
    setBusy(true);
    try {
      const amount = type === 'fix' ? Number(f.amount) * (f.fixSign === '-' ? -1 : 1) : Number(f.amount);
      const body = { type, amount, date: f.date, note: f.note.trim() || undefined, account: f.account || undefined, trxId: f.trxId.trim() || undefined, category: f.category.trim() || undefined, paidTo: f.paidTo.trim() || undefined };
      if (type === 'from_restaurant' || type === 'paid_restaurant' || (type === 'fix' && f.fixParty === 'restaurant')) body.restaurant = f.restaurant;
      if (type === 'paid_rider' || type === 'rider_cash' || (type === 'fix' && f.fixParty === 'rider')) body.rider = f.rider;
      if (type === 'driver_commission' || (type === 'fix' && f.fixParty === 'driver')) body.driver = f.driver;
      const r = await api.post('/admin/books/entries', body);
      setDone({ ...r.entry, label: TYPES.find((t) => t[0] === type)[1] });
      setF((p) => ({ ...p, amount: '', note: '', trxId: '', paidTo: '', category: '' }));
      load();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const chips = (items, val, on) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
      {items.map(([k, l]) => <Pressable key={k} onPress={() => on(k)} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: val === k ? colors.primary : '#fff', borderWidth: 1, borderColor: val === k ? colors.primary : colors.border }}><Text style={{ fontWeight: '700', color: val === k ? '#fff' : colors.text }}>{l}</Text></Pressable>)}
    </View>
  );
  return (
    <SubScreen title="New entry">
      {done && (
        <Card style={{ backgroundColor: '#DDF5E8' }}>
          <Text style={{ color: '#0E5A33', fontWeight: '800' }}>Recorded: {done.label}, {taka(done.amount)}{done.account ? ` in ${done.account}` : ''}. Entry {done.entryNo}.</Text>
          <Pressable onPress={() => setDone(null)}><Text style={{ color: colors.primary, fontWeight: '800', marginTop: 6 }}>Add another</Text></Pressable>
        </Card>
      )}
      {accounts && !accounts.length ? <Pressable onPress={() => router.push('/acc-money')}><Text style={{ color: colors.danger, marginBottom: 10 }}>No money account yet. Tap here to add a cash point, bKash, Nagad or bank account.</Text></Pressable> : null}
      <Label>What kind of entry?</Label>
      <View style={{ gap: 8, marginBottom: 14 }}>
        {TYPES.map(([k, l, s]) => (
          <Pressable key={k} onPress={() => { setType(k); setDone(null); setErr(''); }} style={{ padding: 12, borderRadius: 14, borderWidth: type === k ? 2 : 1, borderColor: type === k ? colors.primary : colors.border, backgroundColor: type === k ? colors.primarySoft : '#fff' }}>
            <Text style={{ fontWeight: '800', color: colors.text }}>{l}</Text><Text style={{ color: colors.muted, fontSize: 12 }}>{s}</Text>
          </Pressable>
        ))}
      </View>
      <Card>
        {(type === 'from_restaurant' || type === 'paid_restaurant') && <PartyPick label="Restaurant" list={parties.restaurants} value={f.restaurant} onChange={(v) => set('restaurant', v)} hint={shopInfo} />}
        {(type === 'paid_rider' || type === 'rider_cash') && <PartyPick label="Rider" list={parties.riders} value={f.rider} onChange={(v) => set('rider', v)} hint={(x) => (x.balance > 0 ? `Holds our cash ${taka(x.balance)}` : x.balance < 0 ? `We owe ${taka(-x.balance)}` : 'Balance is zero')} />}
        {type === 'driver_commission' && <PartyPick label="Ride driver" list={parties.drivers} value={f.driver} onChange={(v) => set('driver', v)} hint={(x) => (x.balance > 0 ? `Owes us ${taka(x.balance)}` : 'Nothing due')} />}
        {type === 'fix' && (
          <>
            {chips([['restaurant', 'Restaurant'], ['rider', 'Rider'], ['driver', 'Ride driver']], f.fixParty, (v) => set('fixParty', v))}
            {f.fixParty === 'restaurant' && <PartyPick label="Restaurant" list={parties.restaurants} value={f.restaurant} onChange={(v) => set('restaurant', v)} hint={shopInfo} />}
            {f.fixParty === 'rider' && <PartyPick label="Rider" list={parties.riders} value={f.rider} onChange={(v) => set('rider', v)} />}
            {f.fixParty === 'driver' && <PartyPick label="Ride driver" list={parties.drivers} value={f.driver} onChange={(v) => set('driver', v)} />}
            <Label>Direction (plus: shop is owed more, rider or driver owes us more)</Label>
            {chips([['+', 'Plus (+)'], ['-', 'Minus (−)']], f.fixSign, (v) => set('fixSign', v))}
          </>
        )}
        {money && (
          <>
            <Label>{type === 'direct_income' ? 'What for' : 'Category'}</Label>
            {chips((CATS[type] || []).map((c) => [c, c]), f.category, (v) => set('category', v))}
            <Input value={f.category} onChangeText={(v) => set('category', v)} placeholder="Or type your own" />
            <Input label={type === 'expense' ? 'Paid to (optional)' : 'Received from (optional)'} value={f.paidTo} onChangeText={(v) => set('paidTo', v)} />
          </>
        )}
        <Input label="Amount (৳)" value={f.amount} onChangeText={(v) => set('amount', v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" />
        <Label>Date</Label>
        <DatePick value={f.date} onChange={(v) => set('date', v || today())} clearable={false} />
        <View style={{ height: 14 }} />
        <Input label={type === 'fix' ? 'Note (required: why)' : 'Note (optional)'} value={f.note} onChangeText={(v) => set('note', v)} />
        {type !== 'fix' && <><Label>Which money account?</Label><AccountPick accounts={accounts || []} value={f.account} onChange={(v) => set('account', v)} /></>}
        {acc && acc.kind !== 'cash' ? <Input label="Transaction ID (bank or wallet)" value={f.trxId} onChangeText={(v) => set('trxId', v)} /> : null}
        <View style={{ backgroundColor: colors.field, borderRadius: 12, padding: 10, marginBottom: 12 }}>
          <Text style={{ fontWeight: '800', color: colors.text }}>Entry made by</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{user?.name} · {user?.phone} · {dmhm(new Date())}. Saved with the entry.</Text>
        </View>
        <ErrorText>{err}</ErrorText>
        <Button title="Save entry" onPress={save} loading={busy} />
      </Card>
    </SubScreen>
  );
}
