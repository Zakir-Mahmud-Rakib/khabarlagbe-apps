import { useState } from 'react';
import { Alert, Pressable, Text } from 'react-native';
import { useRouter } from 'expo-router';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Button, Card, Empty, ErrorText } from '../src/ui';
import { colors, taka } from '../src/theme';
import { H, KV, Stat, Stats } from '../src/acc';
import { lvl, usePerms } from '../src/perms';
import { DailyBlock } from './acc-daily';

export default function AccOverview() {
  const router = useRouter();
  const ps = usePerms();
  const q = useLoad('/admin/books/overview');
  const [msg, setMsg] = useState('');
  const d = q.data;
  const L = d?.liabilities;
  const repair = () => Alert.alert('Import past orders', 'Check every delivered order and completed ride and add any missing shop, rider or driver lines to the ledgers? Safe to run again.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Import', onPress: async () => { try { const r = await api.post('/admin/books/repair'); setMsg(`Added ${r.shopLinesAdded} shop lines, ${r.riderLinesAdded} rider lines and ${r.rideLinesAdded} driver lines that were missing.`); q.reload(); } catch (e) { setMsg(e.message); } } },
  ]);
  return (
    <SubScreen title="Accounts overview" refreshing={q.refreshing} onRefresh={q.refresh}>
      <ErrorText>{q.error}</ErrorText>
      {msg ? <Text style={{ color: colors.success, marginBottom: 10 }}>{msg}</Text> : null}
      {!d && !q.error && <Empty icon="⏳" text="Loading…" />}
      {d && (
        <>
          {lvl(ps, 'acc_entry', 'add') ? <Button title="+ New entry" onPress={() => router.push('/acc-new')} style={{ marginBottom: 12 }} /> : null}
          <Stats>
            <Stat label="Total we owe" value={taka(L.totalWeOwe)} sub="shops, riders, bills" />
            <Stat label="Owed to us" value={taka(L.owedToUs)} sub="rider cash, driver commission" />
            <Stat label="Income this month" value={taka(d.month.income)} />
            <Stat label="Food sales" value={taka(d.month.foodSales)} sub={`${d.month.orders} orders this month`} />
          </Stats>
          {lvl(ps, 'acc_daily', 'view') ? <><H sub="Last 7 days">Daily receive and payment</H><DailyBlock embedded /></> : null}
          <Card>
            <H sub="What we owe, and what others owe us">Liabilities and balances</H>
            <KV label="We owe restaurants and shops" sub={`${L.shopsCount} shops`} value={taka(L.weOweShops)} />
            <KV label="We owe riders" sub="Fees and incentives not yet paid" value={taka(L.weOweRiders)} />
            <KV label="Cash held by riders" sub="Collected, not handed in" value={taka(L.riderCash)} />
            <KV label="Commission due from drivers" sub={`${L.driversCount} drivers`} value={taka(L.driverDue)} />
            <KV label="Shops that owe us" value={taka(L.shopsOweUs)} />
            <KV label="Other payables" sub="Bills not paid yet" value={taka(L.otherPayables)} />
            <KV label="Total we owe" value={taka(L.totalWeOwe)} strong />
            <KV label="Total owed to us" value={taka(L.owedToUs)} strong />
            <KV label="Net position" value={`${L.net >= 0 ? '+ ' : '− '}${taka(Math.abs(L.net))}`} strong tone={L.net < 0 ? 'neg' : undefined} />
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>Money in all our accounts: {taka(d.money.total)}</Text>
          </Card>
          {lvl(ps, 'acc_overview', 'full') ? <Pressable onPress={repair} style={{ alignSelf: 'center', padding: 12 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Import past orders</Text></Pressable> : null}
        </>
      )}
    </SubScreen>
  );
}
