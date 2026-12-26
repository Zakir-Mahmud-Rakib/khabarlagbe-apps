import { useEffect, useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { usePerms } from '../src/perms';
import { Button, Card, Chips, Empty, ErrorText, Input } from '../src/ui';
import { colors } from '../src/theme';
import { dmhm } from '../src/acc';

const LEVELS = [['', 'None'], ['view', 'View'], ['add', 'Add'], ['full', 'Full']];
const GROUPS = [
  ['OPERATIONS', [['dashboard', 'Dashboard'], ['orders', 'Orders'], ['restaurants', 'Shops'], ['rides', 'Rides'], ['riders', 'Rider map'], ['kyc', 'KYC review'], ['requests', 'Requests']]],
  ['MONEY: ACCOUNTS (sub menus)', [['acc_overview', 'Overview'], ['acc_entry', 'New entry'], ['acc_money', 'Money accounts'], ['acc_cash', 'Cash points'], ['acc_shop', 'Shop ledger'], ['acc_rider', 'Rider ledger'], ['acc_driver', 'Ride driver ledger'], ['acc_customer', 'Customer ledger'], ['acc_daily', 'Daily receive and pay'], ['acc_journal', 'Journal and accounts'], ['acc_reports', 'Financial reports']]],
  ['MONEY: OTHER', [['ads', 'Ads'], ['offers', 'Offers'], ['payments', 'Payments']]],
  ['MANAGE', [['users', 'Users'], ['messages', 'Messages'], ['website', 'Website'], ['modes', 'App sections']]],
];
const ACTION = { 'perm.change': 'Permissions changed', 'staff.add': 'Staff added', 'entry.add': 'Entry added', 'entry.reverse': 'Entry reversed', 'account.add': 'Money account added', 'account.edit': 'Money account edited', 'journal.manual': 'Manual journal entry', 'journal.reverse': 'Journal entry reversed', 'chart.add': 'Account added to the chart', 'ledger.repair': 'Past orders imported', 'staff.edit': 'Staff changed' };

function Seg({ value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.field, borderRadius: 999, padding: 3 }}>
      {LEVELS.map(([v, l]) => {
        const on = (value || '') === v;
        return <Pressable key={v} onPress={() => onChange(v)} style={{ paddingHorizontal: 9, paddingVertical: 7, borderRadius: 999, backgroundColor: on ? (v ? colors.primary : '#fff') : 'transparent' }}><Text style={{ fontWeight: '700', fontSize: 11, color: on ? (v ? '#fff' : colors.text) : colors.muted }}>{l}</Text></Pressable>;
      })}
    </View>
  );
}

function Check({ on, label, onPress }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 7 }}>
      <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primary : '#fff', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>{on ? <Text style={{ color: '#fff', fontWeight: '800', fontSize: 12 }}>✓</Text> : null}</View>
      <Text style={{ flex: 1, color: colors.text }}>{label}</Text>
    </Pressable>
  );
}

function Form({ item, presets, accounts, defaults, onDone }) {
  const [f, setF] = useState({ name: item?.name || '', phone: item?.phone || '', password: '', roleName: item?.staff?.roleName || '' });
  const [perms, setPerms] = useState(item?.staff?.perms || {});
  const [rules, setRules] = useState({ accounts: [], scope: 'own', editHours: 24, noDelete: true, canPrint: false, seeOtherBalances: false, ...defaults, ...(item?.staff?.rules || {}) });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const setLevel = (m, v) => { setPerms((p) => { const n = { ...p }; if (v) n[m] = v; else delete n[m]; return n; }); setF((x) => ({ ...x, roleName: 'Custom' })); };
  const preset = (name) => { if (name === 'Custom') return setF((x) => ({ ...x, roleName: 'Custom' })); setPerms({ ...presets[name] }); setF((x) => ({ ...x, roleName: name })); };
  const toggleAcc = (id) => setRules((r) => ({ ...r, accounts: r.accounts.includes(id) ? r.accounts.filter((x) => x !== id) : [...r.accounts, id] }));
  const save = async () => {
    setBusy(true); setErr('');
    try {
      const body = { name: f.name, roleName: f.roleName || 'Custom', perms, rules };
      if (item) await api.patch(`/admin/staff/${item._id}`, { ...body, ...(f.password ? { password: f.password } : {}) });
      else await api.post('/admin/staff', { ...body, phone: f.phone, password: f.password });
      onDone(true);
    } catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <>
      <Card>
        <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, marginBottom: 10 }}>{item ? `Edit ${item.name}` : 'New staff member'}</Text>
        <Input label="Name" value={f.name} onChangeText={(v) => setF({ ...f, name: v })} />
        {!item && <Input label="Phone (login)" value={f.phone} onChangeText={(v) => setF({ ...f, phone: v })} keyboardType="phone-pad" />}
        <Input label={item ? 'New password (leave empty to keep)' : 'Password (6+ characters)'} value={f.password} onChangeText={(v) => setF({ ...f, password: v })} />
        <Text style={{ fontSize: 13, color: colors.muted, fontWeight: '600', marginBottom: 4 }}>Start from</Text>
        <Chips items={[...Object.keys(presets), 'Custom'].map((r) => [r, r])} value={f.roleName} onChange={preset} />
        <Text style={{ color: colors.muted, fontSize: 12 }}>None hides the menu. View: can look. Add: can look and add new. Full: look, add, edit, reverse. The server checks this on every call.</Text>
      </Card>
      {GROUPS.map(([g, items]) => (
        <Card key={g}>
          <Text style={{ fontWeight: '800', color: colors.muted, fontSize: 12, marginBottom: 6 }}>{g}</Text>
          {items.map(([m, l]) => (
            <View key={m} style={{ paddingVertical: 7, borderTopWidth: 1, borderTopColor: colors.border }}>
              <Text style={{ color: colors.text, fontWeight: '600', marginBottom: 5 }}>{l}</Text>
              <Seg value={perms[m]} onChange={(v) => setLevel(m, v)} />
            </View>
          ))}
        </Card>
      ))}
      <Card>
        <Text style={{ fontWeight: '800', color: colors.muted, fontSize: 12, marginBottom: 6 }}>MONEY ACCOUNTS THEY MAY USE</Text>
        <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 4 }}>Only these can be chosen in New entry and opened in the ledger (unless they have Money accounts).</Text>
        {accounts.map((a) => <Check key={a._id} on={rules.accounts.includes(a._id)} label={`${a.name} · ${a.kind}`} onPress={() => toggleAcc(a._id)} />)}
        {!accounts.length && <Text style={{ color: colors.muted }}>No money accounts yet.</Text>}
        <Text style={{ fontWeight: '800', color: colors.muted, fontSize: 12, marginVertical: 8 }}>WHAT ENTRIES THEY CAN SEE</Text>
        <Chips items={[['own', 'Only their own'], ['point', 'Their cash point'], ['all', 'Everything']]} value={rules.scope} onChange={(v) => setRules({ ...rules, scope: v })} />
        <Text style={{ fontWeight: '800', color: colors.muted, fontSize: 12, marginBottom: 4 }}>SAFETY RULES</Text>
        <Check on={rules.editHours > 0} label={rules.editHours > 0 ? `Can reverse their own entry for ${rules.editHours} hours` : 'Cannot reverse their own entries'} onPress={() => setRules({ ...rules, editHours: rules.editHours > 0 ? 0 : 24 })} />
        <Check on={!!rules.noDelete} label="Can never delete entries" onPress={() => setRules({ ...rules, noDelete: !rules.noDelete })} />
        <Check on={!!rules.canPrint} label="Can print and export" onPress={() => setRules({ ...rules, canPrint: !rules.canPrint })} />
        <Check on={!!rules.seeOtherBalances} label="Can see balances of other accounts" onPress={() => setRules({ ...rules, seeOtherBalances: !rules.seeOtherBalances })} />
      </Card>
      <ErrorText>{err}</ErrorText>
      <Button title="Save" onPress={save} loading={busy} />
      <Button title="Cancel" variant="outline" onPress={() => onDone(false)} style={{ marginTop: 8 }} />
    </>
  );
}

export default function Staff() {
  const { data, error, refreshing, refresh, reload } = useLoad('/admin/staff');
  const [q, setQ] = useState('');
  const [qq, setQq] = useState('');
  useEffect(() => { const t = setTimeout(() => setQq(q.trim()), 400); return () => clearTimeout(t); }, [q]);
  const logq = useLoad('/admin/staff/log?limit=60' + (qq ? '&q=' + encodeURIComponent(qq) : ''));
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const toggle = async (u) => { try { await api.patch(`/admin/staff/${u._id}`, { isActive: !u.isActive }); reload(); logq.reload(); } catch (e) { setErr(e.message); } };
  const done = (saved) => { setEdit(null); if (saved) { reload(); logq.reload(); usePerms.getState().load(); } };
  return (
    <SubScreen title="Staff and permissions" refreshing={refreshing} onRefresh={refresh}>
      <Text style={{ color: colors.muted, marginBottom: 12 }}>Decide who can open which menu, across the whole admin. Only the owner can open this.</Text>
      <ErrorText>{error || err}</ErrorText>
      {edit ? (
        <Form item={edit.item} presets={data.presets} accounts={data.accounts || []} defaults={data.defaultRules || {}} onDone={done} />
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
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{u.phone}{u.isActive === false ? ' · off' : ''}</Text>
                </View>
                <Switch value={u.isActive !== false} onValueChange={() => toggle(u)} trackColor={{ true: colors.primary }} />
              </View>
              <Text onPress={() => setEdit({ item: u })} style={{ color: colors.primary, fontWeight: '800', marginTop: 10 }}>Edit permissions</Text>
            </Card>
          ))}
          <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, marginVertical: 8 }}>Activity log</Text>
          <Input placeholder="Search entry number (E-2000), name, shop, rider…" value={q} onChangeText={setQ} autoCapitalize="characters" />
          {(logq.data?.log || []).map((l) => (
            <Card key={l._id} style={{ padding: 12 }}>
              <Text style={{ fontWeight: '700', color: colors.text }}>{ACTION[l.action] || l.action}{l.target ? `  ·  ${l.target}` : ''}</Text>
              {l.summary ? <Text style={{ color: colors.text, fontSize: 13, marginTop: 2 }}>{l.summary}</Text> : null}
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{dmhm(l.at)} · by {l.by?.name}{l.by?.role ? ` (${l.by.role})` : ''}</Text>
            </Card>
          ))}
          {logq.data && !(logq.data.log || []).length ? <Empty icon="🔎" text={qq ? 'No entry matches this search' : 'Nothing yet'} /> : null}
        </>
      )}
    </SubScreen>
  );
}
