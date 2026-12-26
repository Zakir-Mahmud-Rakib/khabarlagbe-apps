import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Card, Empty, ErrorText } from '../src/ui';
import { colors, taka } from '../src/theme';
import { Range, Stat, Stats, dmhm, dmy, monthStart, shareText, today } from '../src/acc';
import { canPrint, lvl, usePerms } from '../src/perms';

// One money account (cash point, wallet or bank): every line with who entered it
export default function AccAccount() {
  const { id, name } = useLocalSearchParams();
  const router = useRouter();
  const ps = usePerms();
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(today());
  const p = new URLSearchParams();
  if (from) p.set('from', from);
  if (to) p.set('to', to);
  const q = useLoad(`/admin/books/accounts/${id}/ledger?${p}`);
  const d = q.data;
  const inSum = d ? d.lines.reduce((t, l) => t + l.in, 0) : 0;
  const outSum = d ? d.lines.reduce((t, l) => t + l.out, 0) : 0;
  const reverse = (l) => Alert.alert(`Reverse entry ${l.entryNo}?`, 'A reversing entry is added. The original stays.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Reverse', style: 'destructive', onPress: async () => { try { await api.post('/admin/books/entries/reverse', { model: l.src.model, id: l.src.id, reason: 'Reversed from the admin app' }); q.reload(); } catch (e) { Alert.alert('Could not reverse', e.message); } } },
  ]);
  return (
    <SubScreen title={d?.account?.name || name || 'Account'} refreshing={q.refreshing} onRefresh={q.refresh}>
      <Range from={from} to={to} setFrom={setFrom} setTo={setTo} />
      <ErrorText>{q.error}</ErrorText>
      {!d && !q.error && <Empty icon="⏳" text="Loading…" />}
      {d && (
        <>
          <Stats>
            <Stat tone="hero" label="Balance" value={d.account.balance == null ? '—' : taka(d.account.balance)} sub={d.account.personName ? `In charge: ${d.account.personName}` : undefined} />
            <Stat label="In, this period" value={taka(inSum)} />
            <Stat label="Out, this period" value={taka(outSum)} />
            <Stat label="Opening" value={d.closing != null ? taka(d.opening) : '—'} />
          </Stats>
          {lvl(ps, 'acc_entry', 'add') ? <Pressable onPress={() => router.push('/acc-new')} style={{ marginBottom: 10 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>+ New entry</Text></Pressable> : null}
          {[...d.lines].reverse().map((l, i) => (
            <Card key={l.entryNo + i} style={{ padding: 12 }}>
              <View style={{ flexDirection: 'row' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: colors.text }}>{l.type}{l.party ? ` · ${l.party}` : ''}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12 }}>{dmhm(l.date)} · {l.entryNo} · by {l.by}{l.byRole ? ` (${l.byRole})` : ''}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontWeight: '800', color: l.in ? colors.success : colors.danger }}>{l.in ? `+${taka(l.in)}` : `−${taka(l.out)}`}</Text>
                  {l.balance != null ? <Text style={{ color: colors.muted, fontSize: 12 }}>{taka(l.balance)}</Text> : null}
                </View>
              </View>
              {l.src && lvl(ps, 'acc_entry', 'full') ? <Pressable onPress={() => reverse(l)}><Text style={{ color: colors.danger, fontWeight: '700', marginTop: 6, fontSize: 12 }}>Reverse</Text></Pressable> : null}
            </Card>
          ))}
          {!d.lines.length && <Empty icon="📒" text="No entries in this period" />}
          {canPrint(ps) ? <Pressable onPress={() => shareText(`${d.account.name} statement`, [`${dmy(from)} to ${dmy(to)}`, ...d.lines.map((l) => `${dmhm(l.date)} ${l.entryNo} ${l.type} ${l.party || ''} in ${l.in} out ${l.out} bal ${l.balance ?? ''} by ${l.by}`), `In ${taka(inSum)}, out ${taka(outSum)}`])} style={{ alignSelf: 'center', padding: 12 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Share or print statement</Text></Pressable> : null}
        </>
      )}
    </SubScreen>
  );
}
