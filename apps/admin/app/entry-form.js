import DatePick from '../src/DatePick';
import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Button, Chips, ErrorText, Segment } from '../src/ui';
import { colors, taka } from '../src/theme';

const METHODS = [['cash', 'Cash'], ['bkash', 'bKash'], ['nagad', 'Nagad'], ['bank', 'Bank'], ['other', 'Other']];
const CATS = ['Rent', 'Salary', 'Marketing', 'Hosting', 'Other'];
const dhakaDay = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);

function Field({ label, children }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={{ fontSize: 12, fontWeight: '700', color: colors.muted, marginBottom: 8 }}>{label}</Text>
      {children}
    </View>
  );
}

const box = { height: 52, borderRadius: 20, borderWidth: 2, borderColor: colors.border, backgroundColor: '#fff', paddingHorizontal: 16, fontSize: 16, color: colors.text };

// One form for every kind of entry: restaurant | collect | payout | expense | income
export default function EntryForm() {
  const p = useLocalSearchParams();
  const router = useRouter();
  const [kind, setKind] = useState(String(p.kind || 'restaurant'));
  const isParty = kind === 'restaurant' || kind === 'collect' || kind === 'payout';
  const isRider = kind === 'collect' || kind === 'payout';
  const isMoney = kind === 'expense' || kind === 'income';
  // Shop and rider payments are booked through the Accounts flow (money account, entry number, shop/rider rules), so both paths give the same books.
  useEffect(() => {
    if (!isParty) return;
    const type = kind === 'restaurant' ? 'paid_restaurant' : kind === 'collect' ? 'rider_cash' : 'paid_rider';
    const amt = kind === 'restaurant' ? p.owe : kind === 'collect' ? p.cash : p.due;
    router.replace({ pathname: '/acc-new', params: { type, ...(p.id ? (kind === 'restaurant' ? { restaurant: String(p.id) } : { rider: String(p.id) }) : {}), ...(amt && Number(amt) > 0 ? { amount: String(amt) } : {}) } });
  }, []);
  const [party, setParty] = useState(p.id ? { id: String(p.id), name: String(p.name || '') } : null);
  const edit = (() => { try { return p.edit ? JSON.parse(String(p.edit)) : null; } catch { return null; } })();
  const [amount, setAmount] = useState(edit ? String(edit.amount) : kind === 'payout' && p.due ? String(p.due) : kind === 'collect' && p.cash ? String(p.cash) : '');
  const [method, setMethod] = useState(edit?.method || 'cash');
  const [note, setNote] = useState(edit?.note || '');
  const [category, setCategory] = useState(edit?.category || '');
  const [date, setDate] = useState(edit?.date || dhakaDay());
  const [paidTo, setPaidTo] = useState(edit?.paidTo || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const list = useLoad(isParty && !party ? (kind === 'restaurant' ? '/admin/accounts/restaurants' : '/admin/accounts/riders') : '/admin/stats');
  const choices = isParty && !party ? (kind === 'restaurant' ? list.data?.restaurants : list.data?.riders) || [] : [];

  const owe = kind === 'restaurant' ? Number(p.owe || 0) : 0;
  const title = kind === 'restaurant' ? `Pay ${party?.name || 'a restaurant'}` : kind === 'collect' ? `${party?.name || 'Rider'}: cash in` : kind === 'payout' ? `${party?.name || 'Rider'}: monthly pay` : kind === 'income' ? (edit ? 'Edit income' : 'New income') : edit ? 'Edit expense' : 'New expense';

  const save = async () => {
    setError('');
    const n = Number(amount);
    if (!(n > 0)) return setError('Enter an amount more than 0');
    if (isParty && !party) return setError(kind === 'restaurant' ? 'Choose a restaurant' : 'Choose a rider');
    if (isMoney && !category.trim()) return setError('Choose or type a category');
    if (isMoney && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError('Date must look like 2026-12-31');
    setBusy(true);
    try {
      if (isParty) {
        await api.post('/admin/accounts/settlements', { [kind === 'restaurant' ? 'restaurant' : 'rider']: party.id, kind: isRider ? kind : undefined, amount: n, method, note: note.trim() || undefined });
      } else {
        const body = { kind, amount: n, category: category.trim(), date, method, paidTo: paidTo.trim() || undefined, note: note.trim() || undefined };
        if (edit) await api.put(`/admin/accounts/expenses/${edit._id}`, body); else await api.post('/admin/accounts/expenses', body);
      }
      const left = kind === 'restaurant' && owe ? Math.max(0, owe - n) : null;
      const line =
        kind === 'restaurant' ? `${taka(n)} paid to ${party.name}` : kind === 'collect' ? `${taka(n)} cash from ${party.name}` : kind === 'payout' ? `${taka(n)} paid to ${party.name}` : kind === 'income' ? `${taka(n)} income: ${category.trim()}` : `${taka(n)} expense: ${category.trim()}`;
      router.replace({ pathname: '/recorded', params: { line, method, left: left == null ? '' : String(left), who: party?.name || '' } });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };

  return (
    <SubScreen title={title}>
      {isRider && (
        <View style={{ marginBottom: 16 }}>
          <Segment items={[{ key: 'collect', label: 'Cash handed in' }, { key: 'payout', label: 'We paid rider' }]} value={kind} onChange={(k) => { setKind(k); setAmount(k === 'payout' ? String(p.due || '') : String(p.cash || '')); }} />
        </View>
      )}
      {isMoney && (
        <View style={{ marginBottom: 16 }}>
          <Segment items={[{ key: 'expense', label: 'Expense' }, { key: 'income', label: 'Income' }]} value={kind} onChange={setKind} />
        </View>
      )}

      {isParty && !party && (
        <Field label={kind === 'restaurant' ? 'Choose restaurant' : 'Choose rider'}>
          {!list.data && !list.error && <Text style={{ color: colors.muted }}>Loading…</Text>}
          <ErrorText>{list.error}</ErrorText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {choices.map((c) => (
              <Pressable key={c._id} onPress={() => setParty({ id: c._id, name: c.name })} style={{ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border }}>
                <Text style={{ fontWeight: '700', color: colors.text }}>{c.name}</Text>
              </Pressable>
            ))}
          </View>
        </Field>
      )}

      {isParty && party && (
        <View style={{ backgroundColor: colors.primarySoft, borderRadius: 20, padding: 16, marginBottom: 16 }}>
          <Text style={{ color: '#7A4100' }}>
            {kind === 'restaurant'
              ? `We owe ${party.name} ${taka(owe)}. Recording a payment lowers this amount.`
              : `${party.name}\nCash held ${taka(Number(p.cash || 0))} · Earnings to pay ${taka(Number(p.earn || 0))}. Tips on cash orders stay with the rider.`}
          </Text>
          {!p.id && (
            <Text onPress={() => setParty(null)} style={{ color: colors.primary, fontWeight: '800', marginTop: 8 }}>Change</Text>
          )}
        </View>
      )}

      <Field label="Amount (৳)">
        <TextInput value={amount} onChangeText={(t) => setAmount(t.replace(/[^\d.]/g, ''))} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={colors.muted} style={{ ...box, height: 64, fontSize: 28, fontWeight: '800' }} />
        {kind === 'restaurant' && owe > 0 && (
          <Pressable onPress={() => setAmount(String(owe))} style={{ alignSelf: 'flex-start', marginTop: 8, backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ color: colors.primary, fontWeight: '800' }}>Pay full {taka(owe)}</Text>
          </Pressable>
        )}
      </Field>

      {isMoney && (
        <>
          <Field label="Category">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
              {CATS.map((c) => (
                <Pressable key={c} onPress={() => setCategory(c)} style={{ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: category === c ? colors.primary : '#fff', borderWidth: 1, borderColor: category === c ? colors.primary : colors.border }}>
                  <Text style={{ fontWeight: '700', color: category === c ? '#fff' : colors.text }}>{c}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput value={category} onChangeText={setCategory} placeholder="Or type your own" placeholderTextColor={colors.muted} style={box} />
          </Field>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}><Field label="Date"><DatePick value={date} onChange={(v) => setDate(v || date)} clearable={false} /></Field></View>
            <View style={{ flex: 1 }}><Field label={kind === 'income' ? 'Received from' : 'Paid to'}><TextInput value={paidTo} onChangeText={setPaidTo} style={box} /></Field></View>
          </View>
        </>
      )}

      <Field label="Method">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {METHODS.map(([k, l]) => (
            <Pressable key={k} onPress={() => setMethod(k)} style={{ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: method === k ? colors.primary : '#fff', borderWidth: 1, borderColor: method === k ? colors.primary : colors.border }}>
              <Text style={{ fontWeight: '700', color: method === k ? '#fff' : colors.text }}>{l}</Text>
            </Pressable>
          ))}
        </View>
      </Field>

      <Field label="Note (optional)">
        <TextInput value={note} onChangeText={setNote} placeholder="e.g. bKash transaction ID" placeholderTextColor={colors.muted} style={box} />
      </Field>

      <ErrorText>{error}</ErrorText>
      <Button title={kind === 'restaurant' ? 'Record payment' : kind === 'collect' ? 'Record cash in' : kind === 'payout' ? 'Record payout' : kind === 'income' ? 'Save income' : 'Save expense'} onPress={save} loading={busy} />
    </SubScreen>
  );
}
