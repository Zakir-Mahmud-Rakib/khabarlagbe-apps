import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { api } from './api';
import { colors, taka } from './theme';
import { Card, Empty, ErrorText, when } from './ui';

const LABEL = { order: 'Order', settlement: 'Settlement', adjustment: 'Adjustment' };

// role 'restaurant': + balance = the platform owes you.  role 'rider': + balance = cash you hold for the platform.
export default function Earnings({ role }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      setD(await api.get('/accounts/my'));
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const bal = d?.balance || 0;
  const label =
    role === 'restaurant'
      ? bal >= 0 ? 'Khabar Lagbe owes you' : 'You owe Khabar Lagbe'
      : bal > 0 ? 'Cash you hold for Khabar Lagbe' : 'Khabar Lagbe owes you';
  const names = { today: 'Today', week: 'This week', month: 'This month' };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56 }} refreshControl={<RefreshControl refreshing={busy} onRefresh={load} />}>
      <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text, marginBottom: 14 }}>Earnings</Text>
      <ErrorText>{error}</ErrorText>
      {d && (
        <>
          <Card style={{ backgroundColor: colors.brand }}>
            <Text style={{ color: '#fff', opacity: 0.85 }}>{label}</Text>
            <Text style={{ color: '#fff', fontSize: 34, fontWeight: '800', marginTop: 4 }}>{taka(Math.abs(bal))}</Text>
          </Card>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {d.periods.map((p) => (
              <Card key={p.period} style={{ flex: 1, padding: 12 }}>
                <Text style={{ color: colors.muted, fontSize: 12 }}>{names[p.period]}</Text>
                <Text style={{ fontWeight: '800', fontSize: 18, color: colors.text, marginTop: 4 }}>{taka(p.net)}</Text>
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{p.orders} orders</Text>
                {role === 'rider' && <Text style={{ color: colors.success, fontSize: 12, marginTop: 2, fontWeight: '700' }}>Earned {taka((p.fees || 0) + (p.tips || 0))}</Text>}
              </Card>
            ))}
          </View>
          <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, marginVertical: 10 }}>Recent</Text>
          {d.entries.length === 0 && <Empty icon="🧾" text="Nothing yet. Delivered orders show up here." />}
          {[...d.entries].reverse().slice(0, 40).map((e) => (
            <Card key={e._id} style={{ padding: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: '700', color: colors.text }}>
                  {LABEL[e.type]}
                  {e.order?.orderNo ? ` #${e.order.orderNo}` : ''}
                </Text>
                <Text style={{ fontWeight: '800', color: e.amount >= 0 ? colors.success : colors.danger }}>
                  {e.amount >= 0 ? '+' : '-'}
                  {taka(Math.abs(e.amount))}
                </Text>
              </View>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>
                {when(e.createdAt)}
                {e.note ? ` · ${e.note}` : ''}
                {role === 'rider' && e.type === 'order' ? ` · Delivery ${taka(e.deliveryFee || 0)}${e.tip ? ` + Tip ${taka(e.tip)}` : ''}` : ''}
              </Text>
            </Card>
          ))}
        </>
      )}
    </ScrollView>
  );
}
