import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Button, Card, Empty, ErrorText, Input } from '../src/ui';
import DatePick from '../src/DatePick';
import { colors, taka } from '../src/theme';
import { AccountPick, KIND_LABEL, Label, Stat, Stats, today } from '../src/acc';
import { lvl, usePerms } from '../src/perms';

const KINDS = ['cash', 'bkash', 'nagad', 'rocket', 'bank'];

function Sheet({ title, children, onClose }) {
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.page, paddingTop: 48 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 8 }}>
          <Text style={{ flex: 1, fontSize: 20, fontWeight: '800', color: colors.text }}>{title}</Text>
          <Pressable onPress={onClose} style={{ padding: 10 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Close</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </View>
    </Modal>
  );
}

function AccountForm({ item, kind0, onClose, onSaved }) {
  const [f, setF] = useState({ kind: item?.kind || kind0 || 'cash', name: item?.name || '', place: item?.place || '', number: item?.number || '', personName: item?.personName || '', personPhone: item?.personPhone || '', openingBalance: '', openingDate: today() });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const save = async () => {
    setBusy(true); setErr('');
    try {
      if (item) await api.patch(`/admin/books/accounts/${item._id}`, f);
      else await api.post('/admin/books/accounts', { ...f, openingBalance: Number(f.openingBalance) || 0 });
      onSaved();
    } catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <Sheet title={item ? `Edit ${item.name}` : 'Add a money account'} onClose={onClose}>
      {!item && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>{KINDS.map((k) => <Pressable key={k} onPress={() => set('kind', k)} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: f.kind === k ? colors.primary : '#fff', borderWidth: 1, borderColor: colors.border }}><Text style={{ fontWeight: '700', color: f.kind === k ? '#fff' : colors.text }}>{KIND_LABEL[k]}</Text></Pressable>)}</View>}
      <Input label={f.kind === 'cash' ? 'Cash point name' : f.kind === 'bank' ? 'Bank name' : `${KIND_LABEL[f.kind]} account name`} value={f.name} onChangeText={(v) => set('name', v)} />
      {f.kind === 'cash' ? (
        <>
          <Input label="Place" value={f.place} onChangeText={(v) => set('place', v)} />
          <Input label="Person in charge" value={f.personName} onChangeText={(v) => set('personName', v)} />
          <Input label="Their phone" value={f.personPhone} onChangeText={(v) => set('personPhone', v)} keyboardType="phone-pad" />
        </>
      ) : <Input label={f.kind === 'bank' ? 'Account number (only the last 4 digits are kept)' : 'Number'} value={f.number} onChangeText={(v) => set('number', v)} keyboardType="phone-pad" />}
      {!item && (
        <>
          <Input label="Opening balance (৳): what is in it today" value={f.openingBalance} onChangeText={(v) => set('openingBalance', v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" />
          <Label>Opening date</Label><DatePick value={f.openingDate} onChange={(v) => set('openingDate', v || today())} clearable={false} /><View style={{ height: 14 }} />
        </>
      )}
      <ErrorText>{err}</ErrorText>
      <Button title="Save account" onPress={save} loading={busy} />
      {item ? <Button variant="outline" title={item.isActive ? 'Turn this account off' : 'Turn this account on'} onPress={async () => { try { await api.patch(`/admin/books/accounts/${item._id}`, { isActive: !item.isActive }); onSaved(); } catch (e) { setErr(e.message); } }} style={{ marginTop: 10 }} /> : null}
    </Sheet>
  );
}

function Transfer({ accounts, onClose, onSaved }) {
  const [f, setF] = useState({ from: '', to: '', amount: '', date: today(), note: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const save = async () => {
    setBusy(true); setErr('');
    try { await api.post('/admin/books/transfers', { ...f, amount: Number(f.amount) }); onSaved(); } catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <Sheet title="Move money between accounts" onClose={onClose}>
      <Label>From</Label><AccountPick accounts={accounts} value={f.from} onChange={(v) => set('from', v)} />
      <Label>To</Label><AccountPick accounts={accounts.filter((a) => a._id !== f.from)} value={f.to} onChange={(v) => set('to', v)} />
      <Input label="Amount (৳)" value={f.amount} onChangeText={(v) => set('amount', v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" />
      <Label>Date</Label><DatePick value={f.date} onChange={(v) => set('date', v || today())} clearable={false} /><View style={{ height: 14 }} />
      <Input label="Note" value={f.note} onChangeText={(v) => set('note', v)} />
      <ErrorText>{err}</ErrorText>
      <Button title="Record transfer" onPress={save} loading={busy} disabled={!f.from || !f.to || !Number(f.amount)} />
    </Sheet>
  );
}

// Money accounts (cash points, wallets, banks). With ?cash=1 it shows only the cash points.
export default function AccMoney() {
  const router = useRouter();
  const { cash } = useLocalSearchParams();
  const ps = usePerms();
  const q = useLoad('/admin/books/accounts');
  const [form, setForm] = useState(null);
  const [move, setMove] = useState(false);
  const d = q.data;
  const key = cash ? 'acc_cash' : 'acc_money';
  const add = lvl(ps, key, 'add') || lvl(ps, 'acc_money', 'add');
  const edit = lvl(ps, 'acc_money', 'full');
  const active = (d?.accounts || []).filter((a) => a.isActive);
  const done = () => { setForm(null); setMove(false); q.reload(); };
  const groups = cash ? [['Cash points', ['cash'], 'cash']] : [['Cash points', ['cash'], 'cash'], ['Mobile wallets', ['bkash', 'nagad', 'rocket'], 'bkash'], ['Bank accounts', ['bank'], 'bank']];
  return (
    <SubScreen title={cash ? 'Cash points' : 'Money accounts'} refreshing={q.refreshing} onRefresh={q.refresh}>
      <ErrorText>{q.error}</ErrorText>
      {!d && !q.error && <Empty icon="⏳" text="Loading…" />}
      {d && (
        <>
          <Stats><Stat tone="hero" label="Total across all accounts" value={d.total == null ? '—' : taka(d.total)} sub={`${d.counts.cash} cash points, ${d.counts.wallets} wallets, ${d.counts.banks} banks`} /></Stats>
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
            {add ? <Button small title="+ Add account" onPress={() => setForm({ kind0: cash ? 'cash' : undefined })} style={{ flex: 1 }} /> : null}
            {add && active.length > 1 ? <Button small variant="outline" title="Move money" onPress={() => setMove(true)} style={{ flex: 1 }} /> : null}
          </View>
          {groups.map(([title, kinds, k0]) => {
            const rows = d.accounts.filter((a) => kinds.includes(a.kind));
            return (
              <View key={title}>
                <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, marginVertical: 6 }}>{title}</Text>
                {!rows.length && <Text style={{ color: colors.muted, marginBottom: 10 }}>None yet</Text>}
                {rows.map((a) => (
                  <Pressable key={a._id} onPress={() => router.push({ pathname: '/acc-account', params: { id: a._id, name: a.name } })}>
                    <Card style={{ opacity: a.isActive ? 1 : 0.6 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontWeight: '800', color: colors.text }}>{a.name}</Text>
                          <Text style={{ color: colors.muted, fontSize: 12 }}>{a.kind === 'cash' ? `Cash${a.place ? ` · ${a.place}` : ''}` : `${KIND_LABEL[a.kind]}${a.number ? ` · ${a.number}` : ''}`}{a.kind === 'cash' && a.personName ? ` · In charge: ${a.personName}` : ''}{!a.isActive ? ' · turned off' : ''}</Text>
                        </View>
                        <Text style={{ fontWeight: '800', fontSize: 17, color: colors.text }}>{a.balance == null ? '—' : taka(a.balance)}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
                        <Text style={{ color: colors.primary, fontWeight: '800' }}>Ledger ›</Text>
                        {edit ? <Pressable onPress={() => setForm({ item: a })}><Text style={{ color: colors.primary, fontWeight: '800' }}>Edit</Text></Pressable> : null}
                      </View>
                    </Card>
                  </Pressable>
                ))}
              </View>
            );
          })}
        </>
      )}
      {form && <AccountForm item={form.item} kind0={form.kind0} onClose={() => setForm(null)} onSaved={done} />}
      {move && <Transfer accounts={active} onClose={() => setMove(false)} onSaved={done} />}
    </SubScreen>
  );
}
