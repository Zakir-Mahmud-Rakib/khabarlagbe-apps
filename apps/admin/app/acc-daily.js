import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { Card, Chips, Empty, ErrorText } from '../src/ui';
import { colors, taka } from '../src/theme';
import { H, KV, Range, Stat, Stats, addDays, dmy, shareText, today } from '../src/acc';
import { canPrint, usePerms } from '../src/perms';

export function DailyBlock({ embedded }) {
  const ps = usePerms();
  const [mode, setMode] = useState('7');
  const [r, setR] = useState({ from: addDays(today(), -6), to: today() });
  const rg = mode === 'today' ? { from: today(), to: today() } : mode === '7' ? { from: addDays(today(), -6), to: today() } : mode === 'month' ? { from: today().slice(0, 8) + '01', to: today() } : r;
  const q = useLoad(`/admin/books/daily?from=${rg.from}&to=${rg.to}`);
  const [open, setOpen] = useState('');
  const d = q.data;
  const day = d?.days.find((x) => x.date === (open || d.days[0]?.date));
  return (
    <View>
      <Chips items={[['today', 'Today'], ['7', 'Last 7 days'], ['month', 'This month'], ['custom', 'Custom']]} value={mode} onChange={setMode} />
      {mode === 'custom' && <Range from={r.from} to={r.to} setFrom={(v) => setR((p) => ({ ...p, from: v }))} setTo={(v) => setR((p) => ({ ...p, to: v }))} />}
      <ErrorText>{q.error}</ErrorText>
      {!d && !q.error && <Empty icon="⏳" text="Loading…" />}
      {d && (
        <>
          <Stats><Stat label="Received" value={taka(d.totals.received)} /><Stat label="Paid out" value={taka(d.totals.paid)} /><Stat label="Net" value={taka(d.totals.net)} tone={d.totals.net < 0 ? 'bad' : undefined} /></Stats>
          <Card>
            {d.days.map((x) => (
              <Pressable key={x.date} onPress={() => setOpen(x.date)}>
                <View style={{ flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: day?.date === x.date ? colors.primarySoft : 'transparent' }}>
                  <Text style={{ flex: 1.2, fontWeight: '700', color: colors.text }}>{dmy(x.date)}</Text>
                  <Text style={{ flex: 1, textAlign: 'right', color: colors.text }}>{taka(x.received)}</Text>
                  <Text style={{ flex: 1, textAlign: 'right', color: colors.text }}>{taka(x.paid)}</Text>
                  <Text style={{ flex: 1, textAlign: 'right', fontWeight: '800', color: colors.text }}>{taka(x.closing)}</Text>
                </View>
              </Pressable>
            ))}
            <Text style={{ color: colors.muted, fontSize: 11, marginTop: 6 }}>Columns: date, received, paid out, closing cash</Text>
          </Card>
          {day && (
            <Card>
              <H>Received {taka(day.received)} on {dmy(day.date)}</H>
              {day.in.length ? day.in.map((x) => <KV key={x.name} label={x.name} value={taka(x.amount)} />) : <Text style={{ color: colors.muted }}>Nothing came in</Text>}
              <H>Paid out {taka(day.paid)}</H>
              {day.out.length ? day.out.map((x) => <KV key={x.name} label={x.name} value={taka(x.amount)} />) : <Text style={{ color: colors.muted }}>Nothing went out</Text>}
            </Card>
          )}
          {!embedded && canPrint(ps) ? (
            <Pressable onPress={() => shareText('Daily receive and payment', [`${dmy(d.from)} to ${dmy(d.to)}`, ...d.days.map((x) => `${dmy(x.date)}  in ${taka(x.received)}  out ${taka(x.paid)}  net ${taka(x.net)}  closing ${taka(x.closing)}`), `Total in ${taka(d.totals.received)}, out ${taka(d.totals.paid)}, net ${taka(d.totals.net)}`])} style={{ alignSelf: 'center', padding: 12 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Share or print this report</Text></Pressable>
          ) : null}
          <Text style={{ color: colors.muted, fontSize: 12 }}>Moves between our own accounts are not counted as received or paid.</Text>
        </>
      )}
    </View>
  );
}

export default function AccDaily() {
  return <SubScreen title="Daily receive and pay"><DailyBlock /></SubScreen>;
}
