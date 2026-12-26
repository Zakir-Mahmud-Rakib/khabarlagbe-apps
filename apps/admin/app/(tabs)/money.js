import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { api } from '../../src/api';
import { useRouter } from 'expo-router';
import { Ionicons } from '../../src/Icon';
import Screen from '../../src/Screen';
import FilterBar from '../../src/FilterBar';
import useLoad from '../../src/useLoad';
import { Card, Chips, Empty, ErrorText, when } from '../../src/ui';
import { colors, taka } from '../../src/theme';
import { lvl, usePerms } from '../../src/perms';

const RED = '#B3282D';
const GREEN = '#0A6B37';
const TABS = [['overview', 'Overview'], ['restaurants', 'Restaurants'], ['riders', 'Riders'], ['expenses', 'Expenses'], ['ledger', 'Recent']];
const dhaka = () => new Date(Date.now() + 6 * 3600 * 1000);

function IconLine({ icon, tint, bg, label, value }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border }}>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={20} color={tint} />
      </View>
      <Text style={{ flex: 1, color: colors.text }}>{label}</Text>
      <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>{value}</Text>
    </View>
  );
}

function Bar({ label, value, max }) {
  return (
    <View style={{ marginTop: 12 }}>
      <View style={{ flexDirection: 'row' }}>
        <Text style={{ flex: 1, color: colors.text }}>{label}</Text>
        <Text style={{ fontWeight: '800', color: colors.text }}>{taka(value)}</Text>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.field, marginTop: 6, overflow: 'hidden' }}>
        <View style={{ height: 8, borderRadius: 4, width: `${Math.max(3, Math.min(100, (Math.abs(value) / max) * 100))}%`, backgroundColor: colors.primary }} />
      </View>
    </View>
  );
}

function Mini({ label, value, color }) {
  return (
    <View style={{ flex: 1, backgroundColor: '#fff', borderRadius: 20, padding: 12, shadowColor: '#A05010', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 }}>
      <Text style={{ fontSize: 12, color: colors.muted }}>{label}</Text>
      <Text style={{ fontSize: 16, fontWeight: '800', color: color || colors.text }}>{value}</Text>
    </View>
  );
}

function Btn({ title, onPress, solid }) {
  return (
    <Pressable onPress={onPress} style={{ flex: 1, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: solid ? colors.primary : colors.primarySoft }}>
      <Text style={{ fontWeight: '800', color: solid ? '#fff' : colors.primary }}>{title}</Text>
    </Pressable>
  );
}

function Overview({ sum, rest }) {
  const s = sum.data;
  const rs = (rest.data?.restaurants || []).filter((r) => r.balance > 0).sort((a, b) => b.balance - a.balance).slice(0, 5);
  const mx = Math.max(1, ...rs.map((r) => r.balance));
  if (!s) return <Empty icon="⏳" text="Loading…" />;
  return (
    <>
      <View style={{ backgroundColor: colors.primary, borderRadius: 24, padding: 20, marginBottom: 12, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', right: -40, top: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.12)' }} />
        <Text style={{ color: colors.primarySoft, fontSize: 12 }}>Commission earned</Text>
        <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800', marginVertical: 4 }}>{taka(s.commissionEarned)}</Text>
        <Text style={{ color: colors.primarySoft }}>Platform fees {taka(s.platformFees)} · Food sales {taka(s.salesTotal)}</Text>
      </View>
      <Card>
        <Text style={{ fontWeight: '800', fontSize: 16, marginBottom: 6, color: colors.text }}>Who owes whom</Text>
        <IconLine icon="storefront" tint={colors.primary} bg={colors.primarySoft} label="We owe restaurants" value={taka(s.payableToRestaurants)} />
        <IconLine icon="cash" tint={colors.brand} bg="#FBEAF0" label="Cash held by riders" value={taka(s.riderCashDue)} />
        <IconLine icon="bicycle" tint="#0F6E56" bg="#E1F5EE" label="We owe riders (monthly)" value={taka(s.payableToRiders)} />
      </Card>
      {rs.length > 0 && (
        <Card>
          <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text }}>Restaurants to pay</Text>
          {rs.map((r) => <Bar key={r._id} label={r.name} value={r.balance} max={mx} />)}
        </Card>
      )}
    </>
  );
}

function Restaurants({ rest, go }) {
  const router = useRouter();
  const addOk = lvl(usePerms(), 'acc_entry', 'add');
  const [find, setFind] = useState('');
  const all = rest.data?.restaurants;
  if (!all) return <Empty icon="⏳" text="Loading…" />;
  const owe = all.reduce((t, r) => t + Math.max(0, r.balance), 0);
  const paid = all.reduce((t, r) => t + (r.paid || 0), 0);
  const rs = [...all].filter((r) => !find.trim() || r.name.toLowerCase().includes(find.trim().toLowerCase())).sort((a, b) => b.balance - a.balance);
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
        <Mini label="We owe shops" value={taka(owe)} color={colors.primary} />
        <Mini label="Paid so far" value={taka(paid)} />
      </View>
      <TextInput value={find} onChangeText={setFind} placeholder="Search shop" placeholderTextColor={colors.muted} style={{ height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', paddingHorizontal: 12, marginBottom: 10, color: colors.text }} />
      {rs.map((r) => {
        const due = Math.max(0, r.balance);
        const owes = Math.max(0, -r.balance);
        return (
          <Card key={r._id} style={{ padding: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 15 }}>{(r.name || '?').trim().charAt(0).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', color: colors.text }} numberOfLines={1}>{r.name}</Text>
                <Text style={{ fontSize: 11, color: colors.muted }}>Commission {r.effectivePct}%</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontSize: 10, color: colors.muted }}>{owes ? 'Owes us' : 'We owe'}</Text>
                <Text style={{ fontSize: 16, fontWeight: '800', color: owes ? colors.danger : due ? colors.primary : colors.muted }}>{taka(owes || due)}</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
              {addOk ? (
                <Pressable onPress={owes ? () => router.push({ pathname: '/acc-new', params: { type: 'from_restaurant', restaurant: String(r._id), amount: String(owes) } }) : due ? () => go({ kind: 'restaurant', id: r._id, name: r.name, owe: String(due) }) : undefined} style={{ flex: 1, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: owes || due ? colors.primary : '#F3EEE8' }}>
                  <Text style={{ fontWeight: '800', fontSize: 13, color: owes || due ? '#fff' : '#B5ABA1' }}>{owes ? 'Receive' : 'Pay'}</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={() => router.push({ pathname: '/ledger', params: { party: 'restaurant', id: r._id, name: r.name } })} style={{ flex: 1, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primarySoft }}>
                <Text style={{ fontWeight: '800', fontSize: 13, color: colors.primary }}>Ledger</Text>
              </Pressable>
            </View>
          </Card>
        );
      })}
    </>
  );
}

function Riders({ rid, month, go }) {
  const addOk = lvl(usePerms(), 'acc_entry', 'add');
  const router = useRouter();
  const rs = rid.data?.riders;
  if (!rs) return <Empty icon="⏳" text="Loading…" />;
  const cash = rs.reduce((t, r) => t + Math.max(0, r.cashOwed || 0), 0);
  const owed = rs.reduce((t, r) => t + Math.max(0, r.earningsOwed || 0), 0);
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
        <Mini label="Cash held by riders" value={taka(cash)} color={RED} />
        <Mini label="We owe riders" value={taka(owed)} />
      </View>
      {rs.map((r) => (
        <Card key={r._id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#DDF3E6', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: GREEN, fontWeight: '800', fontSize: 16 }}>{(r.name || '?').trim().charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: colors.text }}>{r.name}</Text>
              <Text style={{ fontSize: 12, color: colors.muted }}>{month} · {r.monthDeliveries || 0} deliveries</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
            <View style={{ flex: 1, backgroundColor: colors.field, borderRadius: 14, padding: 10 }}>
              <Text style={{ fontSize: 12, color: colors.muted }}>Cash held</Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>{taka(Math.max(0, r.cashOwed))}</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: colors.field, borderRadius: 14, padding: 10 }}>
              <Text style={{ fontSize: 12, color: colors.muted }}>Earned (we owe)</Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>{taka(Math.max(0, r.earningsOwed))}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
            <Btn title="Ledger" onPress={() => router.push({ pathname: '/ledger', params: { party: 'rider', id: r._id, name: r.name } })} />
            {addOk ? <Btn title="Cash in" onPress={() => go({ kind: 'collect', id: r._id, name: r.name, cash: String(Math.max(0, r.cashOwed)), earn: String(Math.max(0, r.earningsOwed)), due: String(r.monthDue || 0) })} /> : null}
            {addOk ? <Btn solid title="Pay monthly" onPress={() => go({ kind: 'payout', id: r._id, name: r.name, cash: String(Math.max(0, r.cashOwed)), earn: String(Math.max(0, r.earningsOwed)), due: String(r.monthDue || 0) })} /> : null}
          </View>
        </Card>
      ))}
    </>
  );
}

function Expenses() {
  const fullOk = lvl(usePerms(), 'acc_entry', 'full');
  const router = useRouter();
  const [ym, setYm] = useState(dhaka().toISOString().slice(0, 7));
  const [y, m] = ym.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  const ex = useLoad(`/admin/accounts/expenses?from=${ym}-01&to=${ym}-${String(last).padStart(2, '0')}`);
  const shift = (d) => {
    const x = new Date(Date.UTC(y, m - 1 + d, 1));
    setYm(x.toISOString().slice(0, 7));
  };
  const label = new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const list = ex.data?.entries;
  const inn = (list || []).filter((e) => e.kind === 'income').reduce((t, e) => t + e.amount, 0);
  const out = (list || []).filter((e) => e.kind === 'expense').reduce((t, e) => t + e.amount, 0);
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', borderRadius: 20, padding: 8, marginBottom: 12 }}>
        <Pressable onPress={() => shift(-1)} accessibilityLabel="Previous month" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="chevron-back" size={22} color={colors.muted} /></Pressable>
        <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>{label}</Text>
        <Pressable onPress={() => shift(1)} accessibilityLabel="Next month" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="chevron-forward" size={22} color={colors.muted} /></Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
        <Mini label="Money in" value={taka(inn)} color={GREEN} />
        <Mini label="Money out" value={taka(out)} color={RED} />
        <Mini label="Net" value={taka(inn - out)} />
      </View>
      <ErrorText>{ex.error}</ErrorText>
      {!list && !ex.error && <Empty icon="⏳" text="Loading…" />}
      {list && !list.length && <Empty icon="🧾" text={'Nothing recorded this month.\nTap "New entry" to add rent, salary, marketing or other income.'} />}
      {list && list.length > 0 && (
        <Card style={{ paddingVertical: 4 }}>
          {list.map((e) => {
            const isOut = e.kind === 'expense';
            return (
              <View key={e._id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
                <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: isOut ? '#FCEBEB' : '#DDF3E6', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={isOut ? 'arrow-up' : 'arrow-down'} size={20} color={isOut ? RED : GREEN} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: colors.text }}>{e.category}</Text>
                  <Text style={{ fontSize: 12, color: colors.muted }}>{[e.paidTo, new Date(e.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })].filter(Boolean).join(' · ')}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: isOut ? RED : GREEN }}>{isOut ? '−' : '+'}{taka(e.amount)}</Text>
                  <View style={{ flexDirection: 'row', gap: 14, marginTop: 4 }}>
                    {fullOk ? <Text onPress={() => router.push({ pathname: '/entry-form', params: { kind: e.kind, edit: JSON.stringify({ _id: e._id, amount: e.amount, category: e.category, date: String(e.date).slice(0, 10), method: e.method, paidTo: e.paidTo, note: e.note }) } })} style={{ color: colors.primary, fontWeight: '800', fontSize: 12 }}>Edit</Text> : null}
                    {fullOk ? <Text onPress={() => Alert.alert('Delete this entry?', `${e.category} · ${taka(e.amount)}`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: async () => { try { await api.del(`/admin/accounts/expenses/${e._id}`); ex.refresh && ex.refresh(); } catch (err) { Alert.alert('Could not delete', err.message); } } }])} style={{ color: RED, fontWeight: '800', fontSize: 12 }}>Delete</Text> : null}
                  </View>
                </View>
              </View>
            );
          })}
        </Card>
      )}
    </>
  );
}

const GROUPS = [['all', 'All'], ['restaurant', 'Restaurants'], ['rider', 'Riders'], ['expense', 'Expenses']];
function Ledger({ q, setQ }) {
  const [text, setText] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const word = (text || q || '').trim();
  const okDate = (v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v);
  const query = [word && `q=${encodeURIComponent(word)}`, okDate(from) && from && `from=${from}`, okDate(to) && to && `to=${to}`].filter(Boolean).join('&');
  const rec = useLoad(`/admin/accounts/recent?limit=${query ? 500 : 60}${query ? '&' + query : ''}`);
  const [g, setG] = useState('all');
  const all = rec.data?.items;
  const list = (all || []).filter((i) => g === 'all' || i.group === g);
  const net = list.reduce((s, i) => s + (i.out ? -i.amount : i.amount), 0);
  const dayKey = (d) => new Date(new Date(d).getTime() + 6 * 3600 * 1000).toISOString().slice(0, 10);
  const today = dhaka().toISOString().slice(0, 10);
  const yest = new Date(dhaka().getTime() - 864e5).toISOString().slice(0, 10);
  const groups = [];
  list.forEach((i) => {
    const k = dayKey(i.at);
    const name = k === today ? 'Today' : k === yest ? 'Yesterday' : new Date(i.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    let gr = groups[groups.length - 1];
    if (!gr || gr.name !== name) groups.push((gr = { name, items: [] }));
    gr.items.push(i);
  });
  return (
    <>
      <FilterBar q={text} setQ={(v) => { setText(v); if (!v) setQ(''); }} from={from} setFrom={setFrom} to={to} setTo={setTo} placeholder="Search a restaurant, rider or note" />
      <Chips items={GROUPS} value={g} onChange={setG} />
      {query && list.length ? <Text style={{ color: colors.muted, marginBottom: 8 }}>{list.length} entries · net {net < 0 ? '−' : ''}{taka(Math.abs(net))}</Text> : null}
      {q && !text ? (
        <Pressable onPress={() => setQ('')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', backgroundColor: colors.primarySoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, marginBottom: 12 }}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>Filter: {q}</Text>
          <Ionicons name="close" size={16} color={colors.primary} />
        </Pressable>
      ) : null}
      <ErrorText>{rec.error}</ErrorText>
      {!all && !rec.error && <Empty icon="⏳" text="Loading…" />}
      {all && !list.length && <Empty icon="📒" text={'No entries yet.\nPayments and expenses you record show up here.'} />}
      {groups.map((gr) => (
        <View key={gr.name} style={{ marginBottom: 4 }}>
          <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, marginBottom: 8 }}>{gr.name}</Text>
          <Card style={{ paddingVertical: 4 }}>
            {gr.items.map((i) => (
              <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
                <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: i.out ? '#FCEBEB' : '#DDF3E6', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={i.out ? 'arrow-up' : 'arrow-down'} size={20} color={i.out ? RED : GREEN} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: colors.text }}>{i.title}</Text>
                  <Text style={{ fontSize: 12, color: colors.muted }}>{[i.method, new Date(i.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dhaka' }), i.by ? `by ${i.by}` : null].filter(Boolean).join(' · ')}</Text>
                </View>
                <Text style={{ fontSize: 16, fontWeight: '800', color: i.out ? RED : GREEN }}>{i.out ? '−' : '+'}{taka(Math.abs(i.amount))}</Text>
              </View>
            ))}
          </Card>
        </View>
      ))}
    </>
  );
}

export default function Money() {
  const router = useRouter();
  const [tab, setTab] = useState('overview');
  const [q, setQ] = useState('');
  const month = dhaka().toISOString().slice(0, 7);
  const sum = useLoad('/admin/accounts/summary', 30000);
  const rest = useLoad('/admin/accounts/restaurants', 30000);
  const rid = useLoad(`/admin/accounts/riders?month=${month}`, 30000);
  const refresh = async () => { await Promise.all([sum.refresh(), rest.refresh(), rid.refresh()]); };
  const go = (params) => router.push({ pathname: '/entry-form', params });
  const addOk = lvl(usePerms(), 'acc_entry', 'add');
  return (
    <View style={{ flex: 1, backgroundColor: colors.page }}>
      <Screen title="Money" sub="Accounts" refreshing={sum.refreshing} onRefresh={refresh}>
        <Pressable onPress={() => router.push('/accounts')} style={{ backgroundColor: colors.primary, borderRadius: 18, padding: 16, marginBottom: 14, flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>Open full Accounts</Text><Text style={{ color: '#FBE3CF', fontSize: 12 }}>Money accounts, cash points, ledgers, journal, financial reports</Text></View>
          <Ionicons name="chevron-forward" size={22} color="#fff" />
        </Pressable>
        <Chips items={TABS} value={tab} onChange={setTab} />
        <ErrorText>{sum.error}</ErrorText>
        {tab === 'overview' && <Overview sum={sum} rest={rest} />}
        {tab === 'restaurants' && <Restaurants rest={rest} go={go} />}
        {tab === 'riders' && <Riders rid={rid} month={month} go={go} />}
        {tab === 'expenses' && <Expenses />}
        {tab === 'ledger' && <Ledger q={q} setQ={setQ} />}
        <View style={{ height: 96 }} />
      </Screen>
      {addOk ? (
      <Pressable
        onPress={() => router.push('/entry')}
        accessibilityLabel="New entry"
        style={{ position: 'absolute', right: 16, bottom: 16, height: 56, paddingHorizontal: 20, borderRadius: 28, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', gap: 8, shadowColor: '#BF5600', shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}
      >
        <Ionicons name="add" size={24} color="#fff" />
        <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>New entry</Text>
      </Pressable>
      ) : null}
    </View>
  );
}
