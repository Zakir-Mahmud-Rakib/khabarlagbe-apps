import { Text, View } from 'react-native';
import Screen from '../../src/Screen';
import useLoad from '../../src/useLoad';
import { Card, Empty, ErrorText } from '../../src/ui';
import { colors, taka } from '../../src/theme';

const month = new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 7);

function Line({ label, value, strong }) {
  return (
    <View style={{ flexDirection: 'row', paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
      <Text style={{ flex: 1, color: colors.text }}>{label}</Text>
      <Text style={{ fontWeight: strong ? '800' : '600', color: colors.text }}>{value}</Text>
    </View>
  );
}

export default function Money() {
  const sum = useLoad('/admin/accounts/summary', 30000);
  const rest = useLoad('/admin/accounts/restaurants', 30000);
  const rid = useLoad(`/admin/accounts/riders?month=${month}`, 30000);
  const s = sum.data;
  const refresh = async () => { await Promise.all([sum.refresh(), rest.refresh(), rid.refresh()]); };
  return (
    <Screen title="Money" sub="Accounts" refreshing={sum.refreshing} onRefresh={refresh}>
      <ErrorText>{sum.error}</ErrorText>
      {!s && !sum.error && <Empty icon="⏳" text="Loading…" />}
      {s && (
        <>
          <View style={{ backgroundColor: colors.primary, borderRadius: 24, padding: 18, marginBottom: 12 }}>
            <Text style={{ color: '#fff', opacity: 0.85 }}>Commission earned</Text>
            <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800', marginVertical: 4 }}>{taka(s.commissionEarned)}</Text>
            <Text style={{ color: '#fff', opacity: 0.85 }}>Platform fees {taka(s.platformFees)} · Food sales {taka(s.salesTotal)}</Text>
          </View>
          <Card>
            <Text style={{ fontWeight: '800', marginBottom: 4, color: colors.text }}>Who owes whom</Text>
            <Line label="We owe restaurants" value={taka(s.payableToRestaurants)} strong />
            <Line label="Cash held by riders" value={taka(s.riderCashDue)} strong />
            <Line label="We owe riders (monthly)" value={taka(s.payableToRiders)} strong />
          </Card>
        </>
      )}
      <Card>
        <Text style={{ fontWeight: '800', marginBottom: 4, color: colors.text }}>Restaurants</Text>
        {!rest.data && <Text style={{ color: colors.muted }}>Loading…</Text>}
        {rest.data?.restaurants?.map((r) => <Line key={r._id} label={r.name} value={taka(r.balance)} />)}
      </Card>
      <Card>
        <Text style={{ fontWeight: '800', marginBottom: 4, color: colors.text }}>Riders ({month})</Text>
        {!rid.data && <Text style={{ color: colors.muted }}>Loading…</Text>}
        {rid.data?.riders?.map((r) => <Line key={r._id} label={`${r.name}  (cash ${taka(r.cashOwed)})`} value={taka(r.monthDue || 0)} />)}
      </Card>
      <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>Paying and collecting is done from the web panel for now.</Text>
    </Screen>
  );
}
