import { useState } from 'react';
import { Text, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import FilterBar from '../src/FilterBar';
import useLoad from '../src/useLoad';
import { Card, Empty, ErrorText } from '../src/ui';
import { colors, taka } from '../src/theme';

const ymd = (d) => new Date(d.getTime() + 6 * 3600 * 1000).toISOString().slice(0, 10); // Dhaka date

function Row({ label, value, bold, color }) {
  return (
    <View style={{ flexDirection: 'row', paddingVertical: 7 }}>
      <Text style={{ flex: 1, color: colors.text, fontWeight: bold ? '800' : '400' }}>{label}</Text>
      <Text style={{ color: color || colors.text, fontWeight: bold ? '800' : '600' }}>{value}</Text>
    </View>
  );
}

export default function Pnl() {
  const now = new Date();
  const [from, setFrom] = useState(ymd(new Date(now.getFullYear(), now.getMonth(), 2)).slice(0, 8) + '01');
  const [to, setTo] = useState('');
  const [q, setQ] = useState('');
  const ok = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v);
  const qs = [ok(from) && `from=${from}`, ok(to) && `to=${to}`].filter(Boolean).join('&');
  const { data: r, error, refreshing, refresh } = useLoad('/admin/accounts/report' + (qs ? `?${qs}` : ''));
  return (
    <SubScreen title="Profit and loss" refreshing={refreshing} onRefresh={refresh}>
      <FilterBar q={q} setQ={setQ} from={from} setFrom={setFrom} to={to} setTo={setTo} hideSearch />
      <ErrorText>{error}</ErrorText>
      {!r && !error && <Empty icon="⏳" text="Loading…" />}
      {r && (
        <>
          <Card>
            <Text style={{ color: colors.muted, fontSize: 12 }}>Net profit</Text>
            <Text style={{ fontSize: 30, fontWeight: '800', color: r.netProfit >= 0 ? colors.success : colors.danger }}>{taka(r.netProfit)}</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>{r.sales?.orders || 0} orders · food sales {taka(r.sales?.food)}</Text>
          </Card>
          <Card>
            <Text style={{ fontWeight: '800', color: colors.text, marginBottom: 4 }}>Income</Text>
            <Row label="Commission" value={taka(r.income.commission)} />
            <Row label="Platform fee" value={taka(r.income.platformFee)} />
            <Row label="Ads" value={taka(r.income.adIncome)} />
            {r.income.other?.map((x) => <Row key={x.category} label={x.category} value={taka(x.total)} />)}
            <Row label="Total income" value={taka(r.income.total)} bold color={colors.success} />
          </Card>
          <Card>
            <Text style={{ fontWeight: '800', color: colors.text, marginBottom: 4 }}>Expenses</Text>
            {!r.expenses.byCategory.length && <Text style={{ color: colors.muted }}>None in this period</Text>}
            {r.expenses.byCategory.map((x) => <Row key={x.category} label={`${x.category} (${x.count})`} value={taka(x.total)} />)}
            <Row label="Total expenses" value={taka(r.expenses.total)} bold color={colors.danger} />
          </Card>
          <Card>
            <Text style={{ fontWeight: '800', color: colors.text, marginBottom: 4 }}>We owe / are owed (right now)</Text>
            <Row label="We owe restaurants" value={taka(r.owing.toRestaurants)} />
            <Row label="Riders hold our cash" value={taka(r.owing.riderCashHeld)} />
            <Row label="We owe riders" value={taka(r.owing.toRiders)} />
          </Card>
        </>
      )}
    </SubScreen>
  );
}
