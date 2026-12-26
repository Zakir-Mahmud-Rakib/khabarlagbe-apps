import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import SubScreen from '../src/SubScreen';
import { api } from '../src/api';
import { Button, Card, Chips, Empty, ErrorText, Input } from '../src/ui';
import DatePick from '../src/DatePick';
import { colors, taka } from '../src/theme';
import { AccountPick, Label, Range, Stat, Stats, dmhm, dmy, monthStart, shareText, today } from '../src/acc';
import { canPrint, lvl, usePerms } from '../src/perms';

// One readable text line per statement row, whatever the party kind.
function stmtLines(kind, d) {
  const n = (v) => `৳${Math.round(Math.abs(Number(v) || 0)).toLocaleString('en-US')}`;
  if (kind === 'drivers') {
    return [
      `Rides ${d.summary?.rides ?? 0} | Fare ${n(d.summary?.fare)} | Commission ${n(d.summary?.commission)} | Paid ${n(d.summary?.paid)} | Due ${n(d.due)}`,
      ...(d.lines || []).map((l) => (l.kind === 'ride'
        ? `${dmhm(l.date)} Ride ${l.rideNo || ''} fare ${n(l.fare)} commission ${n(l.commission)} balance ${n(l.balance)}`
        : `${dmhm(l.date)} Payment (${l.type}) ${n(l.paid)} balance ${n(l.balance)}`)),
    ];
  }
  if (kind === 'customers') {
    return (d.lines || []).map((l) => `${dmhm(l.date)} #${l.orderNo} ${l.shop || ''} total ${n(l.total)} ${l.payment || ''}`);
  }
  return (d.entries || []).map((e) => `${dmhm(e.createdAt || e.date)} ${e.type || ''} ${e.amount < 0 ? '-' : ''}${n(e.amount)} balance ${n(e.balance)}`);
}

function Quick({ spec, accounts, onClose, onSaved }) {
  const [amount, setAmount] = useState(spec.amount ? String(spec.amount) : '');
  const [account, setAccount] = useState('');
  const [note, setNote] = useState('');
  const [trx, setTrx] = useState('');
  const [date, setDate] = useState(today());
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const acc = accounts.find((a) => a._id === account);
  const save = async () => {
    if (accounts.length && !account) return setErr('Choose which money account');
    setBusy(true); setErr('');
    try { await api.post('/admin/books/entries', { type: spec.type, [spec.field]: spec.id, amount: Number(amount), account: account || undefined, note: note || undefined, trxId: trx || undefined, date }); onSaved(); } catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.page, paddingTop: 48 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 }}><Text style={{ flex: 1, fontSize: 20, fontWeight: '800', color: colors.text }}>{spec.title}</Text><Pressable onPress={onClose} style={{ padding: 10 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Close</Text></Pressable></View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
          <Text style={{ color: colors.muted, marginBottom: 12 }}>{spec.hint}</Text>
          <Input label="Amount (৳)" value={amount} onChangeText={(v) => setAmount(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" />
          <Label>Date</Label><DatePick value={date} onChange={(v) => setDate(v || today())} clearable={false} /><View style={{ height: 14 }} />
          <Label>Which money account?</Label><AccountPick accounts={accounts} value={account} onChange={setAccount} />
          {acc && acc.kind !== 'cash' ? <Input label="Transaction ID" value={trx} onChangeText={setTrx} /> : null}
          <Input label="Note (optional)" value={note} onChangeText={setNote} />
          <ErrorText>{err}</ErrorText>
          <Button title="Record" onPress={save} loading={busy} disabled={!Number(amount)} />
        </ScrollView>
      </View>
    </Modal>
  );
}

// One shop, rider, ride driver or customer statement
export default function AccParty() {
  const { kind, id, name } = useLocalSearchParams();
  const ps = usePerms();
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(today());
  const [type, setType] = useState('');
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [accounts, setAccounts] = useState([]);
  const [quick, setQuick] = useState(null);
  const [tick, setTick] = useState(0);
  const url = kind === 'shops' ? 'shops' : kind === 'riders' ? 'riders' : kind;
  useEffect(() => { api.get('/admin/books/accounts').then((r) => setAccounts(r.accounts.filter((a) => a.isActive))).catch(() => {}); }, []);
  useEffect(() => {
    setErr('');
    const p = new URLSearchParams();
    if (from) p.set('from', from);
    if (to) p.set('to', to);
    if (kind === 'drivers' && type) p.set('type', type);
    api.get(`/admin/books/ledger/${url}/${id}?${p}`).then(setD).catch((e) => { setErr(e.message); setD(null); });
  }, [id, from, to, type, tick]);
  const reload = () => setTick((x) => x + 1);
  const add = lvl(ps, 'acc_entry', 'add');
  const [comm, setComm] = useState(null);
  const commission = () => setComm(String(d.party.commissionPct ?? ''));
  const saveComm = async () => { try { await api.patch(`/admin/accounts/restaurants/${id}/commission`, { commissionPct: comm.trim() === '' ? null : Number(comm) }); setComm(null); reload(); } catch (e) { Alert.alert('Could not save', e.message); } };
  const title = d?.party?.name || name || 'Ledger';
  return (
    <SubScreen title={title}>
      <Modal visible={comm !== null} transparent animationType="fade" onRequestClose={() => setComm(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 18 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 4 }}>Commission %</Text>
            <Text style={{ color: colors.muted, marginBottom: 12 }}>For {d?.party?.name}. Leave empty for the default.</Text>
            <Input value={comm || ''} onChangeText={(v) => setComm(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" />
            <Button title="Save" onPress={saveComm} />
            <Button variant="outline" title="Cancel" onPress={() => setComm(null)} style={{ marginTop: 8 }} />
          </View>
        </View>
      </Modal>
      <Range from={from} to={to} setFrom={setFrom} setTo={setTo} />
      {kind === 'drivers' && d?.byType ? <Chips items={[['', 'All types'], ...d.byType.map((t) => [t.type, t.type])]} value={type} onChange={setType} /> : null}
      <ErrorText>{err}</ErrorText>
      {!d && !err && <Empty icon="⏳" text="Loading…" />}
      {d && (kind === 'shops' || kind === 'riders') && (
        <>
          <Stats>
            <Stat label="Opening" value={taka(d.opening)} />
            <Stat label={kind === 'shops' ? 'Earned (+)' : 'Cash to us (+)'} value={taka(d.totalIn)} />
            <Stat label={kind === 'shops' ? 'Paid out (−)' : 'Handed in / paid (−)'} value={taka(d.totalOut)} />
            <Stat tone="hero" label="Closing" value={taka(d.closing)} sub={kind === 'shops' ? (d.closing > 0 ? 'we owe the shop' : d.closing < 0 ? 'the shop owes us' : '') : undefined} />
            {kind === 'shops' ? <Stat label="Sales" value={taka(d.sales)} /> : null}
            {kind === 'shops' ? <Stat label="Our commission" value={taka(d.commission)} sub={`${d.party.commissionPct}%`} /> : null}
          </Stats>
          {add ? (
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
              {kind === 'shops' ? <>
                <Button small title="Pay shop" onPress={() => setQuick({ type: 'paid_restaurant', field: 'restaurant', id, title: `Pay ${d.party.name}`, hint: d.closing > 0 ? `We owe ${taka(d.closing)}.` : 'Reduces what we owe.', amount: d.closing > 0 ? Math.round(d.closing) : '' })} style={{ flex: 1 }} />
                <Button small variant="outline" title="Take from shop" onPress={() => setQuick({ type: 'from_restaurant', field: 'restaurant', id, title: `Received from ${d.party.name}`, hint: 'Reduces what the shop owes us.', amount: d.closing < 0 ? Math.round(-d.closing) : '' })} style={{ flex: 1 }} />
              </> : <>
                <Button small title="Cash handed in" onPress={() => setQuick({ type: 'rider_cash', field: 'rider', id, title: `${d.party.name} handed in cash`, hint: 'Reduces the cash the rider holds.' })} style={{ flex: 1 }} />
                <Button small variant="outline" title="Pay rider" onPress={() => setQuick({ type: 'paid_rider', field: 'rider', id, title: `Pay ${d.party.name}`, hint: 'Delivery fee or incentive paid out.' })} style={{ flex: 1 }} />
              </>}
            </View>
          ) : null}
          {kind === 'shops' && lvl(ps, 'acc_entry', 'full') ? <Pressable onPress={commission} style={{ marginBottom: 10 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Commission {d.party.commissionPct}% (change)</Text></Pressable> : null}
          {[...d.entries].reverse().map((e) => (
            <Card key={e._id} style={{ padding: 12 }}>
              <View style={{ flexDirection: 'row' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: colors.text }}>{e.type === 'order' ? `Order #${e.order?.orderNo || ''}` : e.type === 'settlement' ? (kind === 'shops' ? 'Paid to shop' : e.amount < 0 ? 'Cash handed in' : 'Paid to rider') : 'Adjustment'}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{dmhm(e.createdAt)}{e.type === 'order' && kind === 'shops' ? ` · food ${taka(e.gross)} − commission ${taka(e.commission)}` : e.type === 'order' ? ` · cash ${taka(e.gross)} − fee ${taka(e.deliveryFee)}` : e.note ? ` · ${e.note}` : ''}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}><Text style={{ fontWeight: '800', color: colors.text }}>{e.amount < 0 ? '−' : '+'}{taka(Math.abs(e.amount))}</Text><Text style={{ color: colors.muted, fontSize: 12 }}>{taka(e.balance)}</Text></View>
              </View>
            </Card>
          ))}
          {!d.entries.length && <Empty icon="📒" text="Nothing in this period" />}
        </>
      )}
      {d && kind === 'drivers' && (
        <>
          {d.limit > 0 && d.due > d.limit ? <Text style={{ color: colors.danger, marginBottom: 10 }}>Over the limit of {taka(d.limit)}. This driver cannot go online until the commission is paid.</Text> : null}
          <Stats>
            <Stat label="Rides" value={String(d.summary.rides)} />
            <Stat label="Total fare" value={taka(d.summary.fare)} sub="cash collected by driver" />
            <Stat label="Commission earned" value={taka(d.summary.commission)} />
            <Stat label="Paid so far" value={taka(d.summary.paid)} sub={`${d.summary.payments} payments`} />
            <Stat tone={d.limit > 0 && d.due > d.limit ? 'bad' : 'hero'} label="Due from driver" value={taka(d.due)} sub={d.limit > 0 ? `limit ${taka(d.limit)}` : 'no limit'} />
          </Stats>
          {add ? <Button small title="Record payment from driver" onPress={() => setQuick({ type: 'driver_commission', field: 'driver', id, title: `Payment from ${d.party.name}`, hint: `Commission due ${taka(d.due)}.`, amount: d.due > 0 ? Math.round(d.due) : '' })} style={{ marginBottom: 12 }} /> : null}
          {[...d.lines].reverse().map((l) => (
            <Card key={l._id} style={{ padding: 12 }}>
              <View style={{ flexDirection: 'row' }}>
                <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: colors.text }}>{l.kind === 'ride' ? `${l.type} · ${l.rideNo || ''}` : `Payment (${l.type})`}</Text><Text style={{ color: colors.muted, fontSize: 12 }}>{dmhm(l.date)}{l.route ? ` · ${l.route}` : ''}</Text></View>
                <View style={{ alignItems: 'flex-end' }}><Text style={{ fontWeight: '800', color: colors.text }}>{l.kind === 'ride' ? `fare ${taka(l.fare)}` : `paid ${taka(l.paid)}`}</Text><Text style={{ color: colors.muted, fontSize: 12 }}>{l.kind === 'ride' ? `comm ${taka(l.commission)} · ` : ''}bal {taka(l.balance)}</Text></View>
              </View>
            </Card>
          ))}
        </>
      )}
      {d && kind === 'customers' && (
        <>
          <Stats><Stat label="Delivered orders" value={String(d.summary.orders)} /><Stat label="Total" value={taka(d.summary.total)} /><Stat label="Not paid" value={taka(d.summary.unpaid)} /><Stat label="Wallet balance" value={taka(d.wallet)} /></Stats>
          {[...d.lines].reverse().map((l) => (
            <Card key={l._id} style={{ padding: 12 }}>
              <View style={{ flexDirection: 'row' }}><View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: colors.text }}>#{l.orderNo} · {l.shop}</Text><Text style={{ color: colors.muted, fontSize: 12 }}>{dmhm(l.date)} · {l.method === 'eps' ? 'Online' : 'Cash'} · {l.payment}{l.discount ? ` · discount ${taka(l.discount)}` : ''}</Text></View><Text style={{ fontWeight: '800', color: colors.text }}>{taka(l.total)}</Text></View>
            </Card>
          ))}
        </>
      )}
      {d && canPrint(ps) ? <Pressable onPress={() => shareText(`${title} statement`, [`${dmy(from)} to ${dmy(to)}`, ...stmtLines(kind, d)])} style={{ alignSelf: 'center', padding: 12 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Share or print statement</Text></Pressable> : null}
      {quick && <Quick spec={quick} accounts={accounts} onClose={() => setQuick(null)} onSaved={() => { setQuick(null); reload(); }} />}
    </SubScreen>
  );
}
