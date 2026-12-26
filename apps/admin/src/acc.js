import { useMemo, useState } from 'react';
import { Pressable, Share, Text, TextInput, View } from 'react-native';
import { api } from './api';
import { colors, taka } from './theme';
import { Card, Chips } from './ui';
import DatePick from './DatePick';

export const today = () => new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);
export const addDays = (ymd, n) => new Date(new Date(`${ymd}T12:00:00+06:00`).getTime() + n * 864e5).toISOString().slice(0, 10);
export const dmy = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Dhaka' }) : '');
export const dmhm = (d) => (d ? new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dhaka' }) : '');
export const T = (n) => (n || n === 0 ? taka(n) : '—');
export const monthStart = () => today().slice(0, 8) + '01';
export const KIND_LABEL = { cash: 'Cash', bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket', bank: 'Bank' };

export function Stat({ label, value, sub, tone }) {
  return (
    <View style={{ width: '48.5%', backgroundColor: tone === 'bad' ? '#FDECEC' : tone === 'hero' ? colors.primarySoft : '#fff', borderRadius: 16, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: colors.border }}>
      <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700' }}>{label}</Text>
      <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 2 }}>{value}</Text>
      {sub ? <Text style={{ color: colors.muted, fontSize: 11, marginTop: 1 }}>{sub}</Text> : null}
    </View>
  );
}
export const Stats = ({ children }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>{children}</View>;

export function KV({ label, sub, value, strong, tone }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <View style={{ flex: 1, paddingRight: 8 }}>
        <Text style={{ color: colors.text, fontWeight: strong ? '800' : '600' }}>{label}</Text>
        {sub ? <Text style={{ color: colors.muted, fontSize: 11 }}>{sub}</Text> : null}
      </View>
      <Text style={{ color: tone === 'neg' ? colors.danger : colors.text, fontWeight: strong ? '800' : '700' }}>{value}</Text>
    </View>
  );
}

export const Label = ({ children }) => <Text style={{ fontSize: 13, color: colors.muted, fontWeight: '600', marginBottom: 6 }}>{children}</Text>;
export const H = ({ children, sub }) => (
  <View style={{ marginTop: 6, marginBottom: 8 }}>
    <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text }}>{children}</Text>
    {sub ? <Text style={{ color: colors.muted, fontSize: 12 }}>{sub}</Text> : null}
  </View>
);

export function Search({ value, onChange, placeholder = 'Search' }) {
  return <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.muted} style={{ height: 48, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', paddingHorizontal: 14, marginBottom: 12, color: colors.text }} />;
}

export function Range({ from, to, setFrom, setTo }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
      <View style={{ flex: 1 }}><Label>From</Label><DatePick value={from} onChange={setFrom} placeholder="Start" /></View>
      <View style={{ flex: 1 }}><Label>To</Label><DatePick value={to} onChange={setTo} placeholder="Today" /></View>
    </View>
  );
}

// "Which money account?": pick from the accounts, each with its balance
export function AccountPick({ accounts, value, onChange }) {
  if (!accounts.length) return <Text style={{ color: colors.muted }}>No money account yet. Add one in Money accounts.</Text>;
  return (
    <View style={{ gap: 8, marginBottom: 14 }}>
      {accounts.map((a) => {
        const on = value === a._id;
        return (
          <Pressable key={a._id} onPress={() => onChange(a._id)} style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 14, borderWidth: on ? 2 : 1, borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primarySoft : '#fff' }}>
            <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: colors.field, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}><Text style={{ fontWeight: '800', color: colors.primary, fontSize: 12 }}>{(KIND_LABEL[a.kind] || a.kind).slice(0, 2).toUpperCase()}</Text></View>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: colors.text }}>{a.name}</Text><Text style={{ color: colors.muted, fontSize: 12 }}>{KIND_LABEL[a.kind]}{a.place ? ` · ${a.place}` : ''}{a.number ? ` · ${a.number}` : ''}</Text></View>
            {a.balance != null ? <Text style={{ fontWeight: '800', color: colors.text }}>{taka(a.balance)}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

// type a name or phone, tap the person
export function PartyPick({ label, list, value, onChange, hint }) {
  const [q, setQ] = useState('');
  const cur = list.find((x) => x._id === value);
  const shown = useMemo(() => (q.trim() ? list.filter((x) => `${x.name} ${x.phone || ''} ${x.plate || ''}`.toLowerCase().includes(q.trim().toLowerCase())) : list).slice(0, 6), [list, q]);
  return (
    <View style={{ marginBottom: 14 }}>
      <Label>{label}</Label>
      {cur ? (
        <Pressable onPress={() => onChange('')} style={{ padding: 12, borderRadius: 14, backgroundColor: colors.primarySoft, borderWidth: 2, borderColor: colors.primary }}>
          <Text style={{ fontWeight: '800', color: colors.text }}>{cur.name}{cur.phone ? ` · ${cur.phone}` : ''}</Text>
          {hint ? <Text style={{ color: colors.muted, fontSize: 12 }}>{hint(cur)}</Text> : null}
          <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700', marginTop: 2 }}>Tap to change</Text>
        </Pressable>
      ) : (
        <>
          <Search value={q} onChange={setQ} placeholder="Type a name or phone" />
          {shown.map((x) => (
            <Pressable key={x._id} onPress={() => onChange(x._id)} style={{ padding: 12, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, marginBottom: 6 }}>
              <Text style={{ fontWeight: '700', color: colors.text }}>{x.name}{x.kind && x.kind !== 'restaurant' ? ` (${x.kind})` : ''}</Text>
              {x.phone ? <Text style={{ color: colors.muted, fontSize: 12 }}>{x.phone}</Text> : null}
            </Pressable>
          ))}
        </>
      )}
    </View>
  );
}

export const shareText = (title, lines) => Share.share({ title, message: `${title}\n\n${lines.join('\n')}` }).catch(() => {});
export const Pillrow = ({ items, value, onChange }) => <Chips items={items} value={value} onChange={onChange} />;
