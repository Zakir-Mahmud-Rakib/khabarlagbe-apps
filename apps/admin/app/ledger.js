import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Button, Card, Chips, Empty, ErrorText, Input } from '../src/ui';
import { colors, taka } from '../src/theme';

const RED = '#B3282D';
const GREEN = '#0A6B37';
const KIND = { restaurant: 'Restaurant', grocery: 'Grocery', pharmacy: 'Pharmacy' };
const ymd = (d) => new Date(d.getTime() + 6 * 3600 * 1000).toISOString().slice(0, 10);
const RANGES = [['today', 'Today'], ['week', '7 days'], ['month', 'This month'], ['all', 'All time']];
const rangeOf = (k) => {
  const now = new Date();
  if (k === 'today') return [ymd(now), ymd(now)];
  if (k === 'week') return [ymd(new Date(now.getTime() - 6 * 864e5)), ymd(now)];
  if (k === 'month') return [ymd(now).slice(0, 8) + '01', ymd(now)];
  return ['', ''];
};
const sign = (n) => `${n < 0 ? '−' : '+'}${taka(Math.abs(n))}`;

function Tile({ label, value, color, hl }) {
  return (
    <View style={{ width: '48%', backgroundColor: hl ? colors.primarySoft : '#fff', borderRadius: 16, padding: 12, shadowColor: '#A05010', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}>
      <Text style={{ fontSize: 11, color: colors.muted }}>{label}</Text>
      <Text style={{ fontSize: 20, fontWeight: '800', marginTop: 2, color: color || (hl ? colors.primary : colors.text) }}>{value}</Text>
    </View>
  );
}

function Items({ list, showCommission }) {
  if (!list?.length) return null;
  return (
    <View style={{ backgroundColor: colors.primarySoft, borderRadius: 10, padding: 8, marginTop: 6 }}>
      {list.map((it, i) => (
        <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 }}>
          <Text style={{ flex: 1, fontSize: 12, color: colors.text }}>{it.name} ×{it.qty}{it.unit ? ` (${it.unit})` : ''}</Text>
          <Text style={{ fontSize: 12, color: colors.text }}>{taka(it.price)}{showCommission && it.commission != null ? <Text style={{ color: colors.primary, fontWeight: '800' }}>  · {taka(it.commission)}</Text> : null}</Text>
        </View>
      ))}
      {showCommission ? <Text style={{ fontSize: 10, color: colors.muted, marginTop: 4 }}>Item price · our commission</Text> : null}
    </View>
  );
}

function Entry({ e, party }) {
  const shop = party === 'restaurant';
  const title = e.type === 'order' ? `Order #${e.order?.orderNo || ''}` : e.type === 'settlement' ? (shop ? 'Paid to shop' : e.amount < 0 ? 'Cash handed in' : 'Paid to rider') : e.type === 'ride' ? 'Ride' : 'Adjustment';
  const when = new Date(e.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dhaka' });
  let line = [e.method, e.note].filter(Boolean).join(' · ');
  if (e.type === 'order' && shop) line = `Food ${taka(e.gross)} − commission ${taka(e.commission)}`;
  if (e.type === 'order' && !shop) line = e.gross ? `Cash collected ${taka(e.gross)} · delivery fee ${taka(e.deliveryFee)}${e.tip ? ` · tip ${taka(e.tip)}` : ''}` : `Online order · delivery fee ${taka(e.deliveryFee)}${e.tip ? ` · tip ${taka(e.tip)}` : ''}`;
  return (
    <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 12, marginBottom: 8, shadowColor: '#A05010', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={{ fontWeight: '800', color: colors.text }}>{title}</Text>
          <Text style={{ fontSize: 11, color: colors.muted }}>{when}{e.shop?.name && !shop ? ` · ${e.shop.name}` : ''}</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: e.amount < 0 ? RED : GREEN }}>{sign(e.amount)}</Text>
          {shop && e.type === 'order' ? <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>Commission {taka(e.commission)}</Text> : null}
        </View>
      </View>
      {e.items ? <Items list={e.items} showCommission={shop && e.type === 'order'} /> : null}
      {line ? <Text style={{ fontSize: 11, color: colors.muted, marginTop: 6 }}>{line}</Text> : null}
      <Text style={{ fontSize: 11, color: colors.muted, marginTop: 2 }}>Balance {taka(e.balance)}</Text>
    </View>
  );
}

function Fix({ party, id, onDone }) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [minus, setMinus] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    setErr('');
    try {
      const n = Number(amount);
      await api.post('/admin/accounts/adjustments', { [party]: id, amount: minus ? -Math.abs(n) : Math.abs(n), note });
      onDone();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  };
  return (
    <Card>
      <Text style={{ fontWeight: '800', color: colors.text, marginBottom: 8 }}>Fix a mistake</Text>
      <Chips items={[['plus', '+ Add to balance'], ['minus', '− Take off balance']]} value={minus ? 'minus' : 'plus'} onChange={(v) => setMinus(v === 'minus')} />
      <Input label="Amount (৳)" value={amount} onChangeText={setAmount} keyboardType="numeric" />
      <Input label="Why? (required)" value={note} onChangeText={setNote} />
      <ErrorText>{err}</ErrorText>
      <Button small title="Save adjustment" onPress={save} loading={busy} />
    </Card>
  );
}

export default function Ledger() {
  const p = useLocalSearchParams();
  const party = p.party === 'rider' ? 'rider' : 'restaurant';
  const [r, setR] = useState('month');
  const [fix, setFix] = useState(false);
  const [from, to] = rangeOf(r);
  const qs = [`${party}=${p.id}`, from && `from=${from}`, to && `to=${to}`].filter(Boolean).join('&');
  const { data, error, refreshing, refresh, reload } = useLoad(`/admin/accounts/ledger?${qs}`);
  const shop = party === 'restaurant';
  const rows = data ? [...data.entries].reverse() : null;
  return (
    <SubScreen title={`${shop ? (KIND[data?.party?.kind] || 'Shop') : 'Rider'} ledger`} refreshing={refreshing} onRefresh={refresh}>
      <Text style={{ fontSize: 22, fontWeight: '800', color: colors.text, marginBottom: 8 }}>{p.name || data?.party?.name}</Text>
      <Chips items={RANGES} value={r} onChange={setR} />
      <ErrorText>{error}</ErrorText>
      {!data && !error && <Empty icon="⏳" text="Loading…" />}
      {data && (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10, marginBottom: 12 }}>
            {shop ? (
              <>
                <Tile label="Sales" value={taka(data.sales)} />
                <Tile hl label={`Our commission${data.party?.commissionPct != null ? ` (${data.party.commissionPct}%)` : ''}`} value={taka(data.commission)} />
                <Tile label="Paid out (−)" value={taka(data.totalOut)} />
                <Tile label="We owe now" value={taka(data.closing)} color={colors.text} />
              </>
            ) : (
              <>
                <Tile label="Opening balance" value={taka(data.opening)} />
                <Tile label="Cash to us (+)" value={taka(data.totalIn)} color={GREEN} />
                <Tile label="Handed in / paid (−)" value={taka(data.totalOut)} />
                <Tile hl label="Closing balance" value={taka(data.closing)} />
              </>
            )}
          </View>
          {data.truncated ? <ErrorText>Showing the first 2000 rows. Narrow the dates.</ErrorText> : null}
          {!rows.length && <Empty icon="📒" text="No entries in this period" />}
          {rows.map((e) => <Entry key={e._id} e={e} party={party} />)}
          <View style={{ height: 8 }} />
          {fix ? <Fix party={party} id={p.id} onDone={() => { setFix(false); reload(); }} /> : <Button small variant="outline" title="Fix a mistake" onPress={() => setFix(true)} />}
        </>
      )}
    </SubScreen>
  );
}
