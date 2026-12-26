import { lvl, usePerms } from '../src/perms';
import { useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import SubScreen from '../src/SubScreen';
import useLoad from '../src/useLoad';
import { api } from '../src/api';
import { Button, Card, Chips, Empty, ErrorText, Input, Pill, when } from '../src/ui';
import { colors } from '../src/theme';

const KINDS = [['', 'All'], ['restaurant', 'Restaurant'], ['grocery', 'Grocery'], ['pharmacy', 'Pharmacy'], ['rider', 'Rider']];
const STATUS = { new: 'New', contacted: 'Contacted', approved: 'Approved', cancelled: 'Cancelled' };

function Detail({ r, done }) {
  const canAct = lvl(usePerms(), 'requests', 'full');
  const [note, setNote] = useState(r.note || '');
  const [commission, setCommission] = useState(r.commission != null ? String(r.commission) : '');
  const [email, setEmail] = useState(r.email || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [acc, setAcc] = useState(null);
  const shop = r.kind !== 'rider';
  const save = async (status) => {
    setBusy(true); setErr('');
    try { const d = await api.patch(`/admin/requests/${r._id}`, { note, commission, email, ...(status ? { status } : {}) }); if (d.account) setAcc(d.account); done(); } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const again = async () => { setBusy(true); try { const d = await api.post(`/admin/requests/${r._id}/credentials`, {}); setAcc(d.account); } catch (e) { setErr(e.message); } setBusy(false); };
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={{ color: colors.text }}>Owner: {r.ownerName}</Text>
      <Pressable onPress={() => Linking.openURL(`tel:${r.phone}`)}><Text style={{ color: colors.primary, fontWeight: '800' }}>Call {r.phone}</Text></Pressable>
      {r.area ? <Text style={{ color: colors.text }}>Area: {r.area}</Text> : null}
      {r.address ? <Text style={{ color: colors.text }}>Address: {r.address}</Text> : null}
      {r.vehicle ? <Text style={{ color: colors.text }}>Vehicle: {r.vehicle}</Text> : null}
      <View style={{ height: 10 }} />
      <Input label="Email (login details are sent here when you approve)" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Input label="Admin note" value={note} onChangeText={setNote} />
      {shop ? <Input label="Commission %" value={commission} onChangeText={(v) => setCommission(v.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" /> : null}
      <ErrorText>{err}</ErrorText>
      {canAct ? <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <Button small title={r.userId ? 'Approved' : 'Approve and create account'} onPress={() => save('approved')} loading={busy} />
        <Button small variant="outline" title="Contacted" onPress={() => save('contacted')} disabled={busy} />
        <Button small variant="outline" title="Cancel" onPress={() => save('cancelled')} disabled={busy} />
        <Button small variant="outline" title="Save note" onPress={() => save()} disabled={busy} />
      </View> : null}
      {r.userId ? <Pressable onPress={again} style={{ marginTop: 10 }}><Text style={{ color: colors.primary, fontWeight: '800' }}>New password and email</Text></Pressable> : null}
      {acc ? (
        <View style={{ backgroundColor: '#DDF5E8', borderRadius: 14, padding: 12, marginTop: 12 }}>
          <Text style={{ color: '#0E5A33', fontWeight: '800' }}>Account ready</Text>
          <Text style={{ color: colors.text }}>Login phone: {acc.phone}</Text>
          <Text style={{ color: colors.text, fontWeight: '800' }}>Temporary password: {acc.password}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{acc.emailSent ? `Email sent to ${acc.email}.` : `Email not sent: ${acc.emailNote || 'no email'}`} Shown once. The owner should change it after the first login.</Text>
        </View>
      ) : null}
    </View>
  );
}

// Applications from the website "Add your shop" and "Become a rider" forms
export default function Requests() {
  const [kind, setKind] = useState('');
  const { data, error, refreshing, refresh, reload } = useLoad('/admin/requests' + (kind ? `?kind=${kind}` : ''));
  const [open, setOpen] = useState('');
  return (
    <SubScreen title="Requests" refreshing={refreshing} onRefresh={refresh}>
      <Text style={{ color: colors.muted, marginBottom: 10 }}>People who applied from the website. Call them, then approve.</Text>
      <Chips items={KINDS} value={kind} onChange={setKind} />
      <ErrorText>{error}</ErrorText>
      {!data && !error && <Empty icon="⏳" text="Loading…" />}
      {data && !data.requests.length && <Empty icon="📨" text="No requests yet" />}
      {data?.requests.map((r) => (
        <Card key={r._id}>
          <Pressable onPress={() => setOpen(open === r._id ? '' : r._id)}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: colors.text }}>{r.name || r.ownerName}</Text><Text style={{ color: colors.muted, fontSize: 12 }}>{r.kind} · {r.phone} · {when(r.createdAt)}</Text></View>
              <Pill text={STATUS[r.status] || r.status} />
            </View>
          </Pressable>
          {open === r._id ? <Detail key={r._id} r={r} done={reload} /> : null}
        </Card>
      ))}
    </SubScreen>
  );
}
