import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Button, Card, Chips, Empty, ErrorText, Input } from '../src/ui';
import DatePick from '../src/DatePick';
import { colors, taka } from '../src/theme';
import { H, KV, Label, Search, dmhm, dmy, today } from '../src/acc';
import { lvl, usePerms } from '../src/perms';

function Manual({ chart, onClose, onSaved }) {
  const [date, setDate] = useState(today());
  const [memo, setMemo] = useState('');
  const [lines, setLines] = useState([{ code: '', dr: '', cr: '' }, { code: '', dr: '', cr: '' }]);
  const [pick, setPick] = useState(-1);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (i, k, v) => setLines((l) => l.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const dr = lines.reduce((t, l) => t + (Number(l.dr) || 0), 0);
  const cr = lines.reduce((t, l) => t + (Number(l.cr) || 0), 0);
  const ok = Math.round(dr * 100) === Math.round(cr * 100) && dr > 0 && lines.every((l) => l.code);
  const save = async () => {
    setBusy(true); setErr('');
    try { await api.post('/admin/books/journal', { date, memo, lines: lines.map((l) => ({ code: l.code, dr: Number(l.dr) || 0, cr: Number(l.cr) || 0 })) }); onSaved(); } catch (e) { setErr(e.message); setBusy(false); }
  };
  const name = (c) => { const a = chart.find((x) => x.code === c); return a ? `${a.code} ${a.name}` : 'Choose an account'; };
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: colors.page, paddingTop: 48 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 }}><Text style={{ flex: 1, fontSize: 20, fontWeight: '800', color: colors.text }}>Manual journal entry</Text><Pressable onPress={onClose} style={{ padding: 10 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>Close</Text></Pressable></View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
          <Text style={{ color: colors.muted, marginBottom: 10 }}>Debit must equal credit. Once posted, an entry is locked: a mistake is fixed with a reversing entry.</Text>
          <Label>Date</Label><DatePick value={date} onChange={(v) => setDate(v || today())} clearable={false} /><View style={{ height: 14 }} />
          <Input label="What is it for" value={memo} onChangeText={setMemo} placeholder="Server hosting bill, December" />
          {lines.map((l, i) => (
            <Card key={i} style={{ padding: 12 }}>
              <Pressable onPress={() => setPick(pick === i ? -1 : i)}><Text style={{ fontWeight: '800', color: l.code ? colors.text : colors.muted }}>{name(l.code)} ▾</Text></Pressable>
              {pick === i ? <View style={{ maxHeight: 220, marginTop: 6 }}><ScrollView nestedScrollEnabled>{chart.map((a) => <Pressable key={a.code} onPress={() => { set(i, 'code', a.code); setPick(-1); }} style={{ paddingVertical: 8 }}><Text style={{ color: colors.text }}>{a.code} {a.name}</Text></Pressable>)}</ScrollView></View> : null}
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                <View style={{ flex: 1 }}><Input label="Debit" value={l.dr} onChangeText={(v) => set(i, 'dr', v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" /></View>
                <View style={{ flex: 1 }}><Input label="Credit" value={l.cr} onChangeText={(v) => set(i, 'cr', v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" /></View>
              </View>
              {lines.length > 2 ? <Pressable onPress={() => setLines((x) => x.filter((_, j) => j !== i))}><Text style={{ color: colors.danger, fontWeight: '700' }}>Remove line</Text></Pressable> : null}
            </Card>
          ))}
          <Pressable onPress={() => setLines((x) => [...x, { code: '', dr: '', cr: '' }])} style={{ marginBottom: 10 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>+ Add line</Text></Pressable>
          <Text style={{ color: ok ? colors.success : colors.muted, marginBottom: 10 }}>Debit {taka(dr)} · Credit {taka(cr)} · {ok ? 'Balanced' : `Difference ${taka(Math.abs(dr - cr))}`}</Text>
          <ErrorText>{err}</ErrorText>
          <Button title="Post entry" onPress={save} loading={busy} disabled={!ok || !memo.trim()} />
        </ScrollView>
      </View>
    </Modal>
  );
}

export default function AccJournal() {
  const ps = usePerms();
  const [tab, setTab] = useState('journal');
  const [kind, setKind] = useState('');
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(false);
  const [tick, setTick] = useState(0);
  const chart = useLoad(`/admin/books/chart?t=${tick}`);
  const [j, setJ] = useState(null);
  const [log, setLog] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (tab !== 'journal') return;
    const p = new URLSearchParams();
    if (kind) p.set('kind', kind);
    if (q.trim()) p.set('q', q.trim());
    const t = setTimeout(() => api.get(`/admin/books/journal?${p}`).then((r) => setJ(r.entries)).catch((e) => setErr(e.message)), q ? 250 : 0);
    return () => clearTimeout(t);
  }, [tab, kind, q, tick]);
  useEffect(() => { if (tab === 'log') api.get('/admin/books/log').then((r) => setLog(r.log)).catch((e) => setErr(e.message)); }, [tab, tick]);
  const reverse = (e) => Alert.alert(`Reverse ${e.no}?`, 'A new entry with debit and credit swapped is added. The original stays.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Reverse', style: 'destructive', onPress: async () => { try { await api.post(`/admin/books/journal/${e._id}/reverse`); setTick((x) => x + 1); } catch (x) { Alert.alert('Could not reverse', x.message); } } },
  ]);
  const accounts = chart.data?.accounts || [];
  return (
    <SubScreen title="Journal and accounts">
      <Chips items={[['journal', 'Journal'], ['chart', 'Chart of accounts'], ['log', 'Activity log']]} value={tab} onChange={setTab} />
      <ErrorText>{err}</ErrorText>
      {tab === 'journal' && (
        <>
          {lvl(ps, 'acc_journal', 'add') ? <Button small title="+ Manual entry" onPress={() => setModal(true)} style={{ marginBottom: 12 }} /> : null}
          <Chips items={[['', 'All entries'], ['auto', 'Auto-posted'], ['manual', 'Manual']]} value={kind} onChange={setKind} />
          <Search value={q} onChange={setQ} placeholder="Search note, number, party" />
          {!j ? <Empty icon="⏳" text="Loading…" /> : !j.length ? <Empty icon="📒" text="No journal entries" /> : j.map((e) => (
            <Card key={e._id} style={{ padding: 12 }}>
              <Text style={{ fontWeight: '800', color: colors.text }}>{dmy(e.date)} · {e.memo}</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 6 }}>{e.no} · {e.auto ? `Auto${e.entryNo ? `: entry ${e.entryNo}` : ''}` : `Manual by ${e.by || ''}`}{e.reversed ? ' · reversed' : ''}{e.reversal ? ' · reversing' : ''}</Text>
              {e.lines.map((l, i) => <View key={i} style={{ flexDirection: 'row', paddingVertical: 2 }}><Text style={{ flex: 2, color: colors.text, paddingLeft: l.cr ? 14 : 0, fontSize: 13 }}>{l.code} {l.name}</Text><Text style={{ flex: 1, textAlign: 'right', fontSize: 13, color: colors.text }}>{l.dr ? taka(l.dr) : ''}</Text><Text style={{ flex: 1, textAlign: 'right', fontSize: 13, color: colors.text }}>{l.cr ? taka(l.cr) : ''}</Text></View>)}
              {!e.auto && !e.reversed && !e.reversal && lvl(ps, 'acc_journal', 'full') ? <Pressable onPress={() => reverse(e)}><Text style={{ color: colors.danger, fontWeight: '700', marginTop: 6 }}>Reverse</Text></Pressable> : null}
            </Card>
          ))}
        </>
      )}
      {tab === 'chart' && (!accounts.length ? <Empty icon="⏳" text="Loading…" /> : <Card>{accounts.map((a) => <KV key={a.code} label={`${a.code} ${a.name}`} sub={a.type} value={taka(a.balance)} />)}</Card>)}
      {tab === 'log' && (!log ? <Empty icon="⏳" text="Loading…" /> : log.map((l) => <Card key={l._id} style={{ padding: 12 }}><Text style={{ fontWeight: '800', color: colors.text }}>{l.action}</Text><Text style={{ color: colors.muted, fontSize: 12 }}>{dmhm(l.at)} · {l.by?.name} · {l.target}</Text></Card>))}
      {modal && accounts.length ? <Manual chart={accounts} onClose={() => setModal(false)} onSaved={() => { setModal(false); setTick((x) => x + 1); }} /> : null}
    </SubScreen>
  );
}
