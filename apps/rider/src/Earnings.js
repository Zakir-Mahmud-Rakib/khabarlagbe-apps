import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from './api';
import { colors, taka } from './theme';
import { Empty, ErrorText, when } from './ui';

// role 'restaurant': + balance = the platform owes you. role 'rider': + balance = cash you hold for the platform.
export default function Earnings({ role }) {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [paying, setPaying] = useState(false);
  const payOnline = async () => {
    setPaying(true);
    try {
      const r = await api.post('/payments/due/eps/init', {});
      await WebBrowser.openAuthSessionAsync(r.redirectUrl, 'klrider://payment-result');
      const st = await api.get('/payments/due/status/' + r.merchantTransactionId);
      Alert.alert(st.status === 'success' ? 'Payment received' : st.status === 'initiated' ? 'Payment pending' : 'Payment not completed', st.status === 'success' ? `${taka(st.amount)} paid. Your cash due is now ${taka(st.due)}.` : st.status === 'initiated' ? 'We could not confirm it yet. Pull down to refresh in a minute.' : 'No money was taken. You can try again.');
    } catch (e) { Alert.alert('Could not start payment', e.message); }
    setPaying(false);
    load();
  };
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

  const rider = role === 'rider';
  const bal = d?.balance || 0;
  const label = rider
    ? bal > 0 ? 'Cash you hold for Khabar Lagbe' : 'Khabar Lagbe owes you'
    : bal >= 0 ? 'Khabar Lagbe owes you' : 'You owe Khabar Lagbe';
  const hint = rider ? (bal > 0 ? 'Hand it over at your next settlement' : 'Paid out to you at settlement') : bal >= 0 ? 'Paid out at your next settlement' : 'Pay this at your next settlement';
  const names = { today: 'Today', week: 'This week', month: 'This month' };
  const settle = rider ? 'Cash handed in' : 'Payout settled';
  const title = (e) => (e.type === 'settlement' && rider && e.amount > 0 ? 'Monthly payout' : e.type === 'order' ? `Order${e.order?.orderNo ? ` #${e.order.orderNo}` : ''}` : e.type === 'settlement' ? settle : 'Adjustment');
  const last = d ? [...d.entries].reverse().find((e) => e.type === 'settlement') : null;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.page }} contentContainerStyle={{ padding: 16, paddingTop: 56, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={busy} onRefresh={load} />}>
      <Text style={{ fontSize: 26, fontWeight: '800', color: colors.text, marginBottom: 14 }}>Earnings</Text>
      <ErrorText>{error}</ErrorText>
      {d && (
        <>
          {rider && d.cashOwed != null ? (
            <>
              <View style={{ backgroundColor: colors.brand, borderRadius: 24, padding: 20, marginBottom: 12, overflow: 'hidden', shadowColor: '#A05010', shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 5 }}>
                <View style={{ position: 'absolute', right: -30, top: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.12)' }} />
                <Text style={{ color: '#fff', opacity: 0.9 }}>Cash to hand in today</Text>
                <Text style={{ color: '#fff', fontSize: 36, fontWeight: '800', marginTop: 4 }}>{taka(Math.max(0, d.cashOwed))}</Text>
                <Text style={{ color: '#fff', opacity: 0.85, fontSize: 12, marginTop: 6 }}>Hand it to the office every day. Your tips stay with you.</Text>
                {d.cashOwed >= 10 ? <Pressable disabled={paying} onPress={payOnline} style={{ marginTop: 14, backgroundColor: '#fff', borderRadius: 14, height: 48, alignItems: 'center', justifyContent: 'center', opacity: paying ? 0.6 : 1 }}><Text style={{ color: colors.brand, fontWeight: '800', fontSize: 15 }}>{paying ? 'Opening payment…' : `Pay ${taka(d.cashOwed)} online (EPS)`}</Text></Pressable> : null}
              </View>
              <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 16, marginBottom: 12, borderWidth: 1.5, borderColor: '#BFE5CF' }}>
                <Text style={{ color: colors.muted }}>Your earnings, paid once a month</Text>
                <Text style={{ color: '#1E7A48', fontSize: 28, fontWeight: '800', marginTop: 2 }}>{taka(Math.max(0, d.earningsOwed))}</Text>
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>
                  {(() => { const m = d.periods.find((p) => p.period === 'month') || {}; return `This month: fees ${taka(m.fees || 0)} + tips ${taka(m.tips || 0)}`; })()}
                </Text>
              </View>
            </>
          ) : (
          <View style={{ backgroundColor: colors.brand, borderRadius: 24, padding: 20, marginBottom: 12, overflow: 'hidden', shadowColor: '#A05010', shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 5 }}>
            <View style={{ position: 'absolute', right: -30, top: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,255,255,0.12)' }} />
            <Text style={{ color: '#fff', opacity: 0.9 }}>{label}</Text>
            <Text style={{ color: '#fff', fontSize: 36, fontWeight: '800', marginTop: 4 }}>{taka(Math.abs(bal))}</Text>
            <Text style={{ color: '#fff', opacity: 0.85, fontSize: 12, marginTop: 6 }}>{last ? `Last ${rider ? 'handover' : 'payout'} ${taka(Math.abs(last.amount))} on ${when(last.createdAt)}` : hint}</Text>
          </View>
          )}
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
            {d.periods.map((p) => (
              <View key={p.period} style={{ flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 12, shadowColor: '#A05010', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 }}>
                <Text style={{ color: colors.muted, fontSize: 12 }}>{names[p.period]}</Text>
                <Text style={{ fontWeight: '800', fontSize: 17, color: colors.text, marginTop: 2 }}>{taka(p.net)}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>{p.orders} orders</Text>
                {rider ? <Text style={{ color: colors.success, fontSize: 12, marginTop: 2, fontWeight: '700' }}>Earned {taka((p.fees || 0) + (p.tips || 0))}</Text> : null}
              </View>
            ))}
          </View>
          <Text style={{ fontWeight: '800', fontSize: 16, color: colors.text, marginBottom: 8 }}>Recent</Text>
          {d.entries.length === 0 && <Empty icon="🧾" text="Nothing yet. Delivered orders show up here." />}
          <View style={{ backgroundColor: '#fff', borderRadius: 20, paddingHorizontal: 14, shadowColor: '#A05010', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 }}>
            {[...d.entries].reverse().slice(0, 40).map((e, i) => {
              const inn = e.amount >= 0;
              return (
                <View key={e._id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: inn ? '#E6F7EE' : '#FDECEC', alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name={inn ? 'arrow-down' : 'arrow-up'} size={18} color={inn ? '#1E7A48' : colors.danger} />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={{ fontWeight: '700', color: colors.text }}>{title(e)}</Text>
                    <Text style={{ color: colors.muted, fontSize: 12, marginTop: 1 }}>
                      {when(e.createdAt)}
                      {e.note ? ` · ${e.note}` : ''}
                      {rider && e.type === 'order' ? ` · Delivery ${taka(e.deliveryFee || 0)}${e.tip ? ` + Tip ${taka(e.tip)}` : ''}` : ''}
                    </Text>
                  </View>
                  <Text style={{ fontWeight: '800', color: inn ? '#1E7A48' : colors.danger }}>
                    {inn ? '+' : '-'}
                    {taka(Math.abs(e.amount))}
                  </Text>
                </View>
              );
            })}
          </View>
        </>
      )}
    </ScrollView>
  );
}
