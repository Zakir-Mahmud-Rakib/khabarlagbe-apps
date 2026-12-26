import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { Card, Chips, Empty, ErrorText } from '../src/ui';
import { colors, taka } from '../src/theme';
import { Range, Stat, Stats, dmy, shareText, today } from '../src/acc';
import { build, DRAFT } from '../src/statements';
import { canPrint, usePerms } from '../src/perms';

const REPORTS = [
  ['trial', 'Trial Balance', 'Every account with its debit or credit balance'],
  ['pl', 'Statement of Profit or Loss', 'Revenue, expenses and net profit'],
  ['position', 'Statement of Financial Position', 'Assets, liabilities and equity'],
  ['cash', 'Statement of Cash Flows', 'Where cash came from and went'],
  ['equity', 'Statement of Changes in Equity', 'Capital, profit and drawings'],
];
const fyList = () => {
  const y = Number(today().slice(0, 4)); const m = Number(today().slice(5, 7)); const cur = m >= 7 ? y : y - 1;
  return [cur, cur - 1, cur - 2].map((s) => ({ key: String(s), label: `FY ${s}-${String(s + 1).slice(2)}`, from: `${s}-07-01`, to: `${s + 1}-06-30` }));
};

function Statement({ which, pack }) {
  const s = build(which, pack);
  const cols = s.columns;
  return (
    <Card>
      <Text style={{ fontWeight: '800', color: colors.text, fontSize: 15 }}>{s.title.charAt(0) + s.title.slice(1).toLowerCase()}</Text>
      <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>{s.heading}</Text>
      {s.rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: r._sub ? colors.field : 'transparent' }}>
          {cols.map(([k, , right], j) => <Text key={k} style={{ flex: right ? 1 : (cols.length > 2 && j === 0 ? 0.6 : 2), textAlign: right ? 'right' : 'left', fontWeight: r._strong || r._sub ? '800' : '500', color: colors.text, fontSize: 13 }}>{r[k] ?? ''}</Text>)}
        </View>
      ))}
      {s.total ? <View style={{ flexDirection: 'row', paddingVertical: 8 }}>{cols.map(([k, , right], j) => <Text key={k} style={{ flex: right ? 1 : (cols.length > 2 && j === 0 ? 0.6 : 2), textAlign: right ? 'right' : 'left', fontWeight: '800', color: colors.text }}>{s.total[k] ?? ''}</Text>)}</View> : null}
      {s.check ? <Text style={{ marginTop: 8, fontWeight: '700', color: s.check.startsWith('NOT') ? colors.danger : colors.success }}>{s.check}</Text> : null}
    </Card>
  );
}
const lines = (which, pack) => { const s = build(which, pack); return [s.title, s.heading, DRAFT, '', ...[...s.rows, ...(s.total ? [s.total] : [])].map((r) => s.columns.map(([k]) => r[k] ?? '').join('  '))]; };

export default function AccReports() {
  const ps = usePerms();
  const fys = fyList();
  const [fy, setFy] = useState(fys[0].key);
  const [mode, setMode] = useState('ytd');
  const [custom, setCustom] = useState({ from: fys[0].from, to: today() });
  const [view, setView] = useState('');
  const f = fys.find((x) => x.key === fy);
  const t = today();
  const cap = (d) => (d > f.to ? f.to : d);
  let r = { from: f.from, to: cap(t) };
  if (mode === 'month') r = { from: cap(t).slice(0, 8) + '01', to: cap(t) };
  if (mode === 'quarter') { const m = Number(cap(t).slice(5, 7)); const sm = m >= 7 ? (m >= 10 ? 10 : 7) : m >= 4 ? 4 : 1; r = { from: `${cap(t).slice(0, 4)}-${String(sm).padStart(2, '0')}-01`, to: cap(t) }; }
  if (mode === 'custom') r = custom;
  const q = useLoad(`/admin/books/reports/pack?from=${r.from}&to=${r.to}`);
  const pack = q.data;
  const share = (which) => shareText(build(which, pack).title, lines(which, pack));
  const sharePack = () => shareText(`Bank loan pack ${pack.fy.label}`, REPORTS.flatMap(([k]) => [...lines(k, pack), '', '----', '']));
  return (
    <SubScreen title="Financial reports" refreshing={q.refreshing} onRefresh={q.refresh}>
      <Chips items={fys.map((x) => [x.key, x.label])} value={fy} onChange={(v) => { setFy(v); setCustom({ from: fys.find((x) => x.key === v).from, to: today() }); }} />
      <Chips items={[['ytd', 'Year to date'], ['quarter', 'This quarter'], ['month', 'This month'], ['custom', 'Custom']]} value={mode} onChange={setMode} />
      {mode === 'custom' && <Range from={custom.from} to={custom.to} setFrom={(v) => setCustom((p) => ({ ...p, from: v }))} setTo={(v) => setCustom((p) => ({ ...p, to: v }))} />}
      <ErrorText>{q.error}</ErrorText>
      {!pack && !q.error && <Empty icon="⏳" text="Loading…" />}
      {pack && (
        <>
          <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>{DRAFT}</Text>
          <Stats>
            <Stat label="Total revenue" value={taka(pack.kpi.revenue)} sub={`${dmy(pack.from)} to ${dmy(pack.to)}`} />
            <Stat label="Net profit" value={taka(pack.kpi.profit)} sub={`${pack.kpi.margin}% of revenue`} />
            <Stat label="Total assets" value={taka(pack.kpi.assets)} />
            <Stat label="Total liabilities" value={taka(pack.kpi.liabilities)} />
            <Stat tone={pack.kpi.balanced ? 'hero' : 'bad'} label="Books check" value={pack.kpi.balanced ? 'Balanced' : 'Does not balance'} />
          </Stats>
          {view ? (
            <>
              <Pressable onPress={() => setView('')} style={{ marginBottom: 8 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>‹ All reports</Text></Pressable>
              <Statement which={view} pack={pack} />
              {canPrint(ps) ? <Pressable onPress={() => share(view)} style={{ alignSelf: 'center', padding: 12 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Share or print this report</Text></Pressable> : null}
            </>
          ) : (
            <>
              {REPORTS.map(([k, l, s]) => (
                <Pressable key={k} onPress={() => setView(k)}><Card style={{ padding: 14 }}><Text style={{ fontWeight: '800', color: colors.text }}>{l}</Text><Text style={{ color: colors.muted, fontSize: 12 }}>{s}</Text></Card></Pressable>
              ))}
              {canPrint(ps) ? <Pressable onPress={sharePack} style={{ alignSelf: 'center', padding: 12 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Share bank loan pack (all statements)</Text></Pressable> : null}
            </>
          )}
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>Taka (৳), accrual basis, BFRS. Financial year runs 1 July to 30 June. Banks usually want statements signed by a chartered accountant.</Text>
        </>
      )}
    </SubScreen>
  );
}
