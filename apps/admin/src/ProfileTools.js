import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import useLoad from './useLoad';
import { api } from './api';
import { Button, ErrorText, Input } from './ui';
import { colors } from './theme';

const Chips = ({ items, value, onPick }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
    {items.map(([k, l]) => (
      <Pressable key={k} onPress={() => onPick(k)} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: value === k ? colors.primary : colors.field }}>
        <Text style={{ fontWeight: '700', fontSize: 13, color: value === k ? '#fff' : colors.text }}>{l}</Text>
      </Pressable>
    ))}
  </View>
);

function DriverTypes({ value, onPick }) {
  const { data } = useLoad('/admin/rides/types');
  if (!data?.types) return null;
  return (<><Text style={{ fontWeight: '700', color: colors.muted, fontSize: 12, marginBottom: 6 }}>Vehicle type</Text><Chips items={data.types.map((t) => [t._id, t.name])} value={value} onPick={onPick} /></>);
}

// base: '/admin/users/<id>' or '/admin/rides/drivers/<id>'. Both have /profile and /password.
export function EditProfile({ u, base, onDone, onCancel }) {
  const d = u.driver || {};
  const r = u.rider || {};
  const isDriver = u.role === 'driver';
  const isRider = u.role === 'rider';
  const [f, setF] = useState({
    name: u.name || '', phone: u.phone || '', email: u.email || '',
    plate: (isDriver ? d.plate : r.plate) || '', homeAddress: (isDriver ? d.homeAddress : r.homeAddress) || '', emergencyPhone: (isDriver ? d.emergencyPhone : r.emergencyPhone) || '',
    vehicleModel: d.vehicleModel || '', vehicleType: isDriver ? String(d.vehicleType?._id || d.vehicleType || '') : r.vehicleType || '',
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));
  const save = async () => {
    setBusy(true); setErr('');
    try { await api.patch(`${base}/profile`, f); onDone(); } catch (e) { setErr(e.message); setBusy(false); }
  };
  return (
    <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
      <Input label="Name" value={f.name} onChangeText={set('name')} />
      <Input label="Phone" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
      <Input label="Email (optional)" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
      {isDriver ? <DriverTypes value={f.vehicleType} onPick={set('vehicleType')} /> : null}
      {isRider ? (<><Text style={{ fontWeight: '700', color: colors.muted, fontSize: 12, marginBottom: 6 }}>Vehicle type</Text><Chips items={[['motorbike', 'Motorbike'], ['bicycle', 'Bicycle'], ['scooter', 'Scooter']]} value={f.vehicleType} onPick={set('vehicleType')} /></>) : null}
      {isDriver || isRider ? (
        <>
          <Input label="Plate number" value={f.plate} onChangeText={set('plate')} />
          {isDriver ? <Input label="Vehicle model" value={f.vehicleModel} onChangeText={set('vehicleModel')} /> : null}
          <Input label="Home address" value={f.homeAddress} onChangeText={set('homeAddress')} />
          <Input label="Emergency phone" value={f.emergencyPhone} onChangeText={set('emergencyPhone')} keyboardType="phone-pad" />
        </>
      ) : null}
      <ErrorText>{err}</ErrorText>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button title="Cancel" onPress={onCancel} variant="outline" small /></View>
        <View style={{ flex: 1 }}><Button title="Save changes" onPress={save} loading={busy} disabled={!f.name.trim() || !f.phone.trim()} small /></View>
      </View>
    </View>
  );
}

export function ResetPw({ base, onCancel }) {
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const ok = msg === 'Password changed';
  const save = async () => {
    setBusy(true); setMsg('');
    try { await api.patch(`${base}/password`, { password: pw }); setMsg('Password changed'); setPw(''); } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  };
  return (
    <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border }}>
      <Input label="New password (6+ characters)" value={pw} onChangeText={setPw} autoCapitalize="none" />
      {msg ? <Text style={{ color: ok ? colors.success : colors.danger, marginBottom: 8, fontWeight: '700' }}>{msg}</Text> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><Button title="Close" onPress={onCancel} variant="outline" small /></View>
        <View style={{ flex: 1 }}><Button title="Change password" onPress={save} loading={busy} disabled={pw.length < 6} small /></View>
      </View>
      <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>He will use this password next time. Tell it to him yourself.</Text>
    </View>
  );
}

export function ProfileActions({ u, base, onDone, children }) {
  const [mode, setMode] = useState(null);
  return (
    <>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        <View style={{ flex: 1 }}><Button title="Edit profile" small variant="outline" onPress={() => setMode(mode === 'edit' ? null : 'edit')} /></View>
        <View style={{ flex: 1 }}><Button title="Reset password" small variant="outline" onPress={() => setMode(mode === 'pw' ? null : 'pw')} /></View>
      </View>
      {mode === 'edit' ? <EditProfile u={u} base={base} onDone={() => { setMode(null); onDone && onDone(); }} onCancel={() => setMode(null)} /> : null}
      {mode === 'pw' ? <ResetPw base={base} onCancel={() => setMode(null)} /> : null}
    </>
  );
}
