import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Card, Empty, ErrorText, Segment } from '../src/ui';
import { colors, taka } from '../src/theme';

// The web panel's "Ledger" menu: pick a shop or a rider, then open its full statement.
export default function LedgerHome() {
  const router = useRouter();
  const [who, setWho] = useState('restaurant');
  const [q, setQ] = useState('');
  const [note, setNote] = useState('');
  const shops = useLoad(who === 'restaurant' ? '/admin/accounts/restaurants' : '/admin/accounts/riders');
  const all = (who === 'restaurant' ? shops.data?.restaurants : shops.data?.riders) || [];
  const list = all.filter((x) => !q.trim() || String(x.name || '').toLowerCase().includes(q.trim().toLowerCase()));
  const backfill = () =>
    Alert.alert('Import past orders', 'Add already-delivered orders to the books? Safe to run more than once.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Import', onPress: async () => { try { const d = await api.post('/admin/accounts/backfill'); setNote(`Added ${d.booked} past orders (${d.checked} delivered orders checked).`); shops.refresh && shops.refresh(); } catch (e) { setNote(e.message); } } },
    ]);
  return (
    <SubScreen title="Ledger">
      <Segment items={[{ key: 'restaurant', label: 'Shops' }, { key: 'rider', label: 'Riders' }]} value={who} onChange={setWho} />
      <TextInput value={q} onChangeText={setQ} placeholder="Search by name" placeholderTextColor={colors.muted} style={{ height: 48, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', paddingHorizontal: 14, marginVertical: 12, color: colors.text }} />
      <ErrorText>{shops.error}</ErrorText>
      {!shops.data && !shops.error && <Empty icon="⏳" text="Loading…" />}
      {shops.data && !list.length && <Empty icon="📒" text="Nobody found" />}
      {list.map((x) => (
        <Pressable key={x._id} onPress={() => router.push({ pathname: '/ledger', params: { party: who, id: x._id, name: x.name } })}>
          <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: colors.text }}>{x.name}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{who === 'restaurant' ? `We owe ${taka(x.balance ?? 0)}` : `Cash held ${taka(x.cashOwed ?? 0)} · Earnings ${taka(x.earningsOwed ?? 0)}`}</Text>
            </View>
            <Text style={{ color: colors.primary, fontWeight: '800' }}>Open ›</Text>
          </Card>
        </Pressable>
      ))}
      {note ? <Text style={{ color: colors.muted, marginTop: 8 }}>{note}</Text> : null}
      <Pressable onPress={backfill} style={{ alignSelf: 'center', marginTop: 16, padding: 12 }}>
        <Text style={{ color: colors.primary, fontWeight: '800' }}>Import past orders</Text>
      </Pressable>
    </SubScreen>
  );
}
